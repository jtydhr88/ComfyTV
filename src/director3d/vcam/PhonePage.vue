<template>
  <div class="vc-page d3-scope">
    <video ref="video" class="vc-video" autoplay muted playsinline :style="{ visibility: preview ? 'visible' : 'hidden' }" />
    <header class="vc-head">
      <b>{{ t('d3v.title') }}</b>
      <span :class="{ 'is-on': connected }">{{ status === 'rejected' ? t('d3v.startFailed') : connected ? t('d3v.paired') : t('d3v.starting') }}</span>
      <i v-if="recording" class="vc-rec">{{ t('d3v.recording') }}</i>
    </header>
    <div v-if="gyroNote" class="vc-note">{{ gyroNote }}</div>
    <div v-if="settings" class="vc-settings">
      <b>{{ t('d3v.settings') }}</b>
      <label>{{ t('d3v.stabilityValue', stability.toFixed(2)) }}<input v-model.number="stability" type="range" min="0" max="1" step="0.05"></label>
      <label>
        FOV {{ Math.round(fov) }}°
        <input type="range" min="15" max="90" step="1" :value="fov" @input="pickFov(Number(($event.target as HTMLInputElement).value))">
      </label>
      <button @click="settings = false">{{ t('d3v.done') }}</button>
    </div>
    <div class="vc-controls">
      <div class="vc-row">
        <button :class="{ 'is-on': gyro }" @click="enableGyro">{{ t(gyro ? 'd3v.gyroReady' : 'd3v.enableGyro') }}</button>
        <button :class="{ 'is-on': keepLevel }" @click="keepLevel = !keepLevel">{{ t('d3v.keepLevel') }}</button>
        <button :class="{ 'is-on': held }" @click="hold(!held)">{{ t(held ? 'd3v.unlock' : 'd3v.hold') }}</button>
        <button :class="{ 'is-on': settings }" @click="settings = !settings">{{ t('d3v.settings') }}</button>
      </div>
      <div class="vc-row is-pads">
        <Stick label="move" :on-change="(v: [number, number]) => { input.joy = v }" />
        <div class="vc-mid">
          <button :class="['vc-record', { 'is-on': recording }]" :disabled="!connected" @click="send({ type: 'record', action: recording ? 'stop' : 'start' })">
            {{ t(recording ? 'd3v.stopRecord' : 'd3v.startRecord') }}
          </button>
          <HoldButton :label="t('d3v.releaseToCalibrate')" :on-down="() => hold(true)" :on-up="calibrate" />
          <div class="vc-elev">
            <HoldButton :label="t('d3v.up')" :on-down="() => { input.elev = 1 }" :on-up="() => { input.elev = 0 }" />
            <HoldButton :label="t('d3v.down')" :on-down="() => { input.elev = -1 }" :on-up="() => { input.elev = 0 }" />
          </div>
        </div>
        <div v-if="gyro" class="vc-stick is-off" />
        <Stick v-else label="look" :on-change="(v: [number, number]) => { input.look = v }" />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useEventListener, useIntervalFn } from '@vueuse/core'
import * as THREE from 'three'
import { computed, onBeforeUnmount, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import HoldButton from '@/director3d/vcam/HoldButton.vue'
import type { PhonePose, Quat } from '@/director3d/vcam/rig'
import { VcamSubscriber, type Signal } from '@/director3d/vcam/rtc'
import { VcamSocket, type SocketStatus, type VcamMessage } from '@/director3d/vcam/socket'
import Stick from '@/director3d/vcam/Stick.vue'
import '@/director3d/styles/host.css'
import '@/director3d/styles/vcam.css'

const SEND_MS = 1000 / 30
const D2R = Math.PI / 180
const SCREEN_FIX = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5))
const Z = new THREE.Vector3(0, 0, 1)

type OrientationCtor = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> }

function orientationQuat(e: DeviceOrientationEvent): Quat | null {
  if (e.alpha === null || e.beta === null || e.gamma === null) return null
  const angle = screen.orientation?.angle ?? 0
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.beta * D2R, e.alpha * D2R, -e.gamma * D2R, 'YXZ'))
  q.multiply(SCREEN_FIX).multiply(new THREE.Quaternion().setFromAxisAngle(Z, -angle * D2R))
  return q.toArray() as Quat
}

const params = new URLSearchParams(location.hash.slice(1))
const video = ref<HTMLVideoElement | null>(null)
const input = { q: [0, 0, 0, 1] as Quat, joy: [0, 0] as [number, number], look: [0, 0] as [number, number], elev: 0 }
const status = ref<SocketStatus>('connecting')
const paired = ref(false)
const gyro = ref(false)
const gyroNote = ref('')
const keepLevel = ref(false)
const held = ref(false)
const stability = ref(0.5)
const settings = ref(false)
const fov = ref(50)
const recording = ref(false)
const preview = ref(false)

const connected = computed(() => status.value === 'open' && paired.value)

const send = (m: VcamMessage) => socket.send(m)

const rtc = new VcamSubscriber((s: Signal) => send({ type: 'rtc', payload: s }), (stream) => {
  if (!video.value) return
  video.value.srcObject = stream
  preview.value = true
})

function message(m: VcamMessage) {
  if (m.type === 'paired') paired.value = true
  else if (m.type === 'peer-left') {
    paired.value = false
    preview.value = false
    rtc.close()
  } else if (m.type === 'state') {
    recording.value = !!m.recording
    fov.value = Number(m.fov) || 50
  } else if (m.type === 'rtc') void rtc.signal(m.payload)
}

const socket = new VcamSocket('phone', params.get('s') ?? '', params.get('t') ?? '', { message, status: (s) => { status.value = s } })
socket.connect()

useIntervalFn(() => {
  const pose: PhonePose = { type: 'pose', t: performance.now(), ...input, gyro: gyro.value, keepLevel: keepLevel.value, stability: stability.value }
  send(pose)
}, SEND_MS)

useEventListener('deviceorientation', (e: DeviceOrientationEvent) => {
  const q = gyro.value ? orientationQuat(e) : null
  if (q) input.q = q
})

onBeforeUnmount(() => {
  rtc.close()
  socket.close()
})

async function enableGyro() {
  if (gyro.value) return (gyro.value = false)
  const Ctor = window.DeviceOrientationEvent as OrientationCtor | undefined
  if (!window.isSecureContext || !Ctor) return (gyroNote.value = t('d3v.gyroNeedsHttps'))
  if (Ctor.requestPermission && (await Ctor.requestPermission().catch(() => 'denied')) !== 'granted') return (gyroNote.value = t('d3v.gyroPermission'))
  gyroNote.value = ''
  gyro.value = true
}

function hold(active: boolean) {
  held.value = active
  send({ type: 'hold', active })
}

function calibrate() {
  send({ type: 'recenter' })
  hold(false)
}

function pickFov(value: number) {
  fov.value = value
  send({ type: 'fov', value })
}
</script>
