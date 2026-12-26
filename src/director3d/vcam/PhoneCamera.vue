<template>
  <section class="d3v">
    <b>{{ t('d3v.title') }}</b>
    <p>{{ status }}</p>
    <div v-if="!paired && !disabled" class="d3v-qr">
      <Qr v-if="phase === 'ready' && link" :value="link" :size="168" />
      <span v-else>{{ status }}</span>
    </div>
    <template v-if="!paired && phase === 'ready' && info">
      <div v-if="!info.phone_port && !info.lan" class="d3v-note">{{ t('d3v.listenHint', info.port) }}</div>
      <div v-if="!info.phone_port && info.lan && !info.tls && !!info.phone_busy?.length" class="d3v-note">{{ t('d3v.portBusy', `${info.phone_busy[0]}–${info.phone_busy.at(-1)}`) }}</div>
      <div v-if="!info.phone_port && info.lan && !info.tls && !info.phone_busy?.length" class="d3v-note">{{ t('d3v.httpsHint') }}</div>
      <div v-if="info.phone_port || info.tls" class="d3v-note">{{ t('d3v.selfSigned') }}</div>
      <a class="d3v-link" :href="link" target="_blank" rel="noreferrer">{{ link }}</a>
    </template>
    <div v-if="recording" class="d3v-rec">{{ t('d3v.recording') }}</div>
    <div class="d3v-actions">
      <button :class="{ 'is-recording': recording }" :disabled="disabled || !paired" @click="recording ? stopRecording() : startRecording()">
        {{ t(recording ? 'd3v.stopRecord' : 'd3v.startRecord') }}
      </button>
      <button @click="attempt++">{{ t('d3v.retry') }}</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import { api } from '@/director3d/host/api'
import { t } from '@/director3d/host/i18n'
import { MAX_DURATION } from '@/director3d/model'
import { scene, useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import Qr from '@/director3d/vcam/Qr.vue'
import { VcamRig, type PhonePose } from '@/director3d/vcam/rig'
import { VcamPublisher } from '@/director3d/vcam/rtc'
import { randomId, VcamSocket, type VcamMessage } from '@/director3d/vcam/socket'
import { importTake, Take } from '@/director3d/vcam/take'
import '@/director3d/styles/director3d.css'

interface Info { ips: string[]; port: number; lan: boolean; tls: boolean; phone_port: number | null; phone_busy?: number[] }
type Phase = 'preparing' | 'starting' | 'ready' | 'unsupported' | 'error'

const props = defineProps<{ cameraId: string; disabled: boolean }>()

const STREAM_FPS = 30
const LOOPBACK = ['localhost', '127.0.0.1', '[::1]']

const phoneLink = (origin: string, session: string, token: string) => `${origin}/comfytv/director3d/vcam/#${new URLSearchParams({ s: session, t: token })}`

function lanOrigin(info: Info) {
  const host = LOOPBACK.includes(location.hostname) && info.ips[0] ? info.ips[0] : location.hostname
  return `${location.protocol}//${host}${location.port ? `:${location.port}` : ''}`
}

function phoneOrigin(info: Info) {
  if (info.phone_port) return `https://${info.ips[0]}:${info.phone_port}`
  return info.lan ? lanOrigin(info) : location.origin
}

const phase = ref<Phase>('preparing')
const info = ref<Info | null>(null)
const link = ref('')
const paired = ref(false)
const recording = ref(false)
const error = ref('')
const attempt = ref(0)
const room = ref(0)

const live: { rig: VcamRig | null; take: Take | null; socket: VcamSocket | null; takes: number; loop: boolean; send: (m: VcamMessage) => void } =
  { rig: null, take: null, socket: null, takes: 0, loop: true, send: () => {} }

const status = computed(() => (props.disabled ? t('d3v.disableFollow')
  : phase.value === 'unsupported' ? t('d3v.unsupported')
    : phase.value === 'preparing' ? t('d3v.preparing')
      : phase.value === 'starting' ? t('d3v.starting')
        : phase.value === 'error' ? error.value || t('d3v.startFailed')
          : paired.value ? t('d3v.paired') : t('d3v.waiting')))

const stopTimer = useTimeoutFn(() => stopRecording(), () => room.value * 1000, { immediate: false })

function stopRecording(cameraId = props.cameraId) {
  const take = live.take
  if (!take) return
  stopTimer.stop()
  if (live.rig) take.push(live.rig.pose(), true)
  live.take = null
  recording.value = false
  useTimeline.getState().set({ playing: false, loop: live.loop })
  const { commit, notify } = useDirector.getState()
  const next = importTake(scene(), take, cameraId, t('d3v.trackName', live.takes + 1))
  if (next) {
    live.takes++
    commit(next)
    useTimeline.getState().set({ open: true })
    useDirector.setState({ view: 'camera', activeCamera: cameraId })
  }
  notify(t(next ? 'd3v.imported' : 'd3v.takeEmpty'))
  live.send({ type: 'state', recording: false, fov: live.rig?.fovTarget ?? 50, takeCount: live.takes })
}

function startRecording() {
  const { time, loop, set } = useTimeline.getState()
  room.value = MAX_DURATION - time
  if (room.value <= 0.05) return useDirector.getState().notify(t('d3v.noRoom'))
  if (!live.rig || live.take) return
  live.take = new Take(time)
  live.take.push(live.rig.pose(), true)
  live.loop = loop
  set({ playing: true, loop: false })
  stopTimer.start()
  recording.value = true
  live.send({ type: 'state', recording: true, fov: live.rig.fovTarget, takeCount: live.takes })
}

watch([() => props.cameraId, () => props.disabled, attempt], ([cameraId, disabled], _, onCleanup) => {
  if (disabled) return
  const engine = useDirector.getState().engine
  let rtc: VcamPublisher | null = null
  let lanIp = ''
  let closed = false
  let since = 0
  const start = engine && { ...engine.viewCamera(), fov: engine.editorCamera.fov }
  const stream = document.createElement('canvas')
  const pen = stream.getContext('2d')
  const fail = (message: string) => {
    phase.value = 'error'
    error.value = message
  }
  const frame = (dt: number) => {
    if (!live.rig) return
    live.rig.advance(dt)
    engine!.drive(live.rig.pose())
    live.take?.push(live.rig.pose())
    since += dt
    if (!rtc || !pen || since < 1 / STREAM_FPS) return
    since = 0
    pen.drawImage(engine!.shots.render(live.rig.pose(), stream.width, stream.height), 0, 0)
  }
  const endDrive = () => {
    engine?.frameHooks.delete(frame)
    engine?.drive(null)
    rtc?.close()
    rtc = null
    live.rig = null
    paired.value = false
  }
  const message = (m: VcamMessage) => {
    const rig = live.rig
    if (m.type === 'paired') {
      if (!start || !engine) return
      live.rig = new VcamRig(start)
      engine.frameHooks.add(frame)
      paired.value = true
      rtc?.close()
      Object.assign(stream, { width: engine.canvas.width, height: engine.canvas.height })
      rtc = new VcamPublisher(stream, lanIp, (signal) => live.send({ type: 'rtc', payload: signal }))
      void rtc.start()
      live.send({ type: 'state', recording: !!live.take, fov: live.rig.fovTarget, takeCount: live.takes })
    } else if (m.type === 'peer-left') {
      stopRecording(cameraId)
      endDrive()
    } else if (m.type === 'rtc') void rtc?.signal(m.payload)
    else if (!rig) return
    else if (m.type === 'pose') rig.handle(m as unknown as PhonePose)
    else if (m.type === 'fov') rig.setFov(Number(m.value))
    else if (m.type === 'recenter') rig.recenter()
    else if (m.type === 'hold') rig.hold(!!m.active)
    else if (m.type === 'record') (m.action === 'start' ? startRecording : stopRecording)()
  }
  phase.value = 'preparing'
  paired.value = false
  error.value = ''
  void (async () => {
    if (typeof WebSocket === 'undefined') return (phase.value = 'unsupported')
    if (!engine) return fail(t('d3v.sceneNotReady'))
    const res = await api('/comfytv/director3d/vcam/info').catch(() => null)
    const next: Info | null = res?.ok ? await res.json() : null
    if (closed) return
    if (!next) return fail(t('d3v.startFailed'))
    info.value = next
    lanIp = next.ips[0] ?? ''
    phase.value = 'starting'
    const session = randomId(16)
    const token = randomId(24)
    link.value = phoneLink(phoneOrigin(next), session, token)
    const socket = new VcamSocket('desktop', session, token, { message, status: (s) => { if (s === 'open') phase.value = 'ready'; if (s === 'rejected') phase.value = 'error' } })
    live.socket = socket
    live.send = (m) => socket.send(m)
    socket.connect()
  })()
  onCleanup(() => {
    closed = true
    stopRecording(cameraId)
    endDrive()
    live.socket?.close()
    live.socket = null
    live.send = () => {}
  })
}, { immediate: true })
</script>
