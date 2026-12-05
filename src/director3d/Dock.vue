<template>
  <div :class="['d3t-dock', { 'is-collapsed': state.collapsed }]" :style="{ height: state.collapsed ? undefined : `${dockHeight(state.height, viewport)}px` }">
    <div class="d3t-resize" :title="t(state.collapsed ? 'd3t.expandDock' : 'd3t.resize')" @pointerdown="resize" />
    <div ref="body" class="d3t-scroll">
      <div class="d3t-row d3t-head">
        <div class="d3t-label d3t-controls" :style="{ width: `${LABEL_W}px` }">
          <button class="d3t-icon-btn" data-guide="play" :aria-label="t(state.playing ? 'd3t.pause' : 'd3t.play')" @click="togglePlay">
            <IconPause v-if="state.playing" /><IconPlay v-else />
          </button>
          <button :class="['d3t-icon-btn', { 'is-on': state.autoKey }]" :aria-pressed="state.autoKey" :aria-label="t('d3t.autoKey')" :title="t('d3t.autoKey')" @click="set({ autoKey: !state.autoKey })">
            <IconDiamond :filled="state.autoKey" />
          </button>
          <button :class="['d3t-icon-btn', { 'is-on': state.loop }]" :aria-label="t('d3t.loop')" @click="set({ loop: !state.loop })"><IconLoop /></button>
          <span class="d3t-time">
            <NumberBox :value="shown(still)" :digits="state.ms ? 0 : 2" fixed @change="(v: number) => seek(parse(v))" />
            <NumberBox :value="shown(duration)" :digits="state.ms ? 0 : 2" fixed @change="setDuration" />
            <button :title="t('d3t.switchUnit', t(state.ms ? 'd3t.unitSeconds' : 'd3t.unitMs'))" @click="set({ ms: !state.ms })">
              {{ t(state.ms ? 'd3t.unitMs' : 'd3t.unitSeconds') }}
            </button>
          </span>
          <button v-if="kind !== 'camera'" class="d3t-add" data-guide="add-track" :disabled="!kind" :title="t(own ? 'd3t.removeTrackTip' : 'd3t.newTrackTip')" @click="trackButton">
            <template v-if="own">{{ t('d3t.removeTrack') }}</template>
            <template v-else><IconPlus :size="12" />{{ t('d3t.newTrack') }}</template>
          </button>
        </div>
        <div class="d3t-ruler" :style="{ width: `${duration * pps}px` }" @pointerdown="fromRuler">
          <span v-for="v in ticks" :key="v" :class="['d3t-tick', { 'is-major': major(v) }]" :style="{ left: `${v * pps}px` }">
            <em v-if="major(v)">{{ `${Math.round(v)}s` }}</em>
          </span>
          <span class="d3t-playhead-grip" :style="{ left: `${state.time * pps}px` }" @pointerdown="fromGrip" />
        </div>
        <div ref="tools" class="d3t-tools">
          <input type="range" min="0" max="100" :value="((pps - range[0]) / (range[1] - range[0])) * 100" :aria-label="t('d3t.zoom')" @input="zoom">
          <label class="d3t-fps">
            <select :value="state.fps" @change="set({ fps: Number(($event.target as HTMLSelectElement).value) as 30 | 60 })">
              <option v-for="f in [30, 60]" :key="f" :value="f">{{ t('d3t.fps', f) }}</option>
            </select>
            <IconChevron :size="10" />
          </label>
          <ExportSettings :duration="duration" />
          <PreciseToggle />
          <button class="d3t-export is-ghost" :disabled="state.exporting !== null || rendering !== null" :title="t('d3g.motionHint')" @click="exportMotion">
            {{ rendering === null ? t('d3g.motion') : t('d3g.rendering', Math.round(rendering * 100)) }}
          </button>
          <button class="d3t-export" data-guide="export" :disabled="state.exporting !== null" @click="exportClick">
            {{ state.exporting === null ? t('d3t.export') : t('d3t.exporting', Math.round(state.exporting * 100)) }}
          </button>
          <button
            :class="['d3t-icon-btn', 'd3t-collapse', { 'is-on': state.collapsed }]"
            :aria-label="t(state.collapsed ? 'd3t.expandDock' : 'd3t.collapseDock')"
            :title="t(state.collapsed ? 'd3t.expandDock' : 'd3t.collapseDock')"
            @click="set({ collapsed: !state.collapsed })"
          >
            <IconChevron :size="12" />
          </button>
        </div>
      </div>
      <div class="d3t-rows">
        <TrackRows :composition="composition" :pps="pps" :selected="selected" :commit="commit" :select="select" :seek="seek" />
        <div v-if="!composition.characters.length && !composition.props.length && !composition.animation.characterTracks.length" class="d3t-empty">{{ t('d3t.emptyHint') }}</div>
        <div class="d3t-playhead" :style="{ left: `${LABEL_W + state.time * pps}px` }" />
      </div>
    </div>
    <PathDrawer :engine="engine" :composition="composition" :commit="commit" />
    <TimelineGuide />
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver, useWindowSize } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconChevron, IconPlus } from '@/director3d/host/icons'
import { exportMotionReference } from '@/director3d/commands'
import { togglePlay } from '@/director3d/editorKeys'
import type { DirectorEngine } from '@/director3d/engine'
import ExportSettings from '@/director3d/ExportSettings.vue'
import { ExportError, exportSize, recordAnimation, videoToCanvas } from '@/director3d/exportVideo'
import { endGuide } from '@/director3d/guideSteps'
import { MAX_DURATION, type Composition } from '@/director3d/model'
import { NumberBox } from '@/director3d/panels/fields'
import PathDrawer from '@/director3d/PathDrawer.vue'
import { Playback } from '@/director3d/playback'
import PreciseToggle from '@/director3d/PreciseToggle.vue'
import { useDirector } from '@/director3d/store'
import TimelineGuide from '@/director3d/TimelineGuide.vue'
import { IconDiamond, IconLoop, IconPause, IconPlay } from '@/director3d/timelineIcons'
import { clampScale, scaleRange, useWheel } from '@/director3d/timelineInput'
import { LABEL_W } from '@/director3d/timelineRows'
import { dockHeight, useTimeline } from '@/director3d/timelineState'
import { newTrack, removeTrack, trackFor, trackKind } from '@/director3d/trackEdit'
import TrackRows from '@/director3d/TrackRows.vue'
import '@/director3d/styles/d3timeline.css'

const props = defineProps<{ nodeId: string; engine: DirectorEngine; composition: Composition; selected: string[] }>()

const r2 = (n: number) => Math.round(n * 100) / 100
const major = (v: number) => Math.abs(v - Math.round(v)) < 1e-6

const { commit, select, notify } = useDirector.getState()
const rendering = useDirector((s) => s.rendering)
const state = useTimeline()
const set = useTimeline.getState().set
const { height: viewport } = useWindowSize()
const body = ref<HTMLDivElement | null>(null)
const tools = ref<HTMLDivElement | null>(null)
const laneW = ref(800)
const still = ref(state.value.time)

const duration = computed(() => props.composition.animation.duration)
const range = computed(() => scaleRange(laneW.value / duration.value))
const pps = computed(() => clampScale(state.value.scale, range.value))
const ticks = computed(() => Array.from({ length: Math.floor(duration.value * 10) + 1 }, (_, i) => i / 10))
const kind = computed(() => (props.selected[0] ? trackKind(props.composition, props.selected[0]) : null))
const own = computed(() => (props.selected[0] ? trackFor(props.composition.animation, props.selected[0]) : undefined))

const shown = (v: number) => (state.value.ms ? Math.round(v * 1000) : v)
const parse = (v: number) => (state.value.ms ? v / 1000 : v)
const seek = (v: number) => set({ time: r2(Math.min(duration.value, Math.max(0, v))) })

watch([() => state.value.time, () => state.value.playing] as const, ([time, playing]) => {
  if (!playing) still.value = time
}, { immediate: true })

onMounted(() => set({ collapsed: false }))
onBeforeUnmount(() => set({ curve: null, drawMenu: null, guide: null }))

useResizeObserver(body, () => {
  laneW.value = Math.max(200, body.value!.clientWidth - LABEL_W - tools.value!.offsetWidth - 24)
})

useWheel(body, () => laneW.value / duration.value)

function resize(e: PointerEvent) {
  if (state.value.collapsed) return set({ collapsed: false })
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  const y0 = e.clientY
  const h0 = state.value.height
  const move = (ev: PointerEvent) => set({ height: dockHeight(h0 + y0 - ev.clientY, innerHeight) })
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
}

function scrub(e: PointerEvent, at: (x: number) => number) {
  const el = e.currentTarget as HTMLElement
  el.setPointerCapture(e.pointerId)
  seek(at(e.clientX))
  const move = (ev: PointerEvent) => seek(at(ev.clientX))
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
}

function fromRuler(e: PointerEvent) {
  const left = (e.currentTarget as HTMLElement).getBoundingClientRect().left
  const scale = pps.value
  scrub(e, (x) => (x - left) / scale)
}

function fromGrip(e: PointerEvent) {
  e.stopPropagation()
  const [x0, t0, scale] = [e.clientX, state.value.time, pps.value]
  scrub(e, (x) => t0 + (x - x0) / scale)
}

function trackButton() {
  const c = props.composition
  const target = props.selected[0]
  if (own.value) {
    commit(removeTrack(c, own.value))
    return set({ picked: null })
  }
  const made = target && newTrack(c, target, t('d3t.mainCamera'))
  if (made) commit(made[0])
}

async function exportVideo() {
  const { exportAspect, exportDuration, exportSide, fps } = useTimeline.getState()
  const c = props.composition
  const size = exportSize(exportAspect ?? c.aspectRatio, exportSide)
  set({ playing: false, exporting: 0 })
  notify(t('d3t.exportStarted'))
  try {
    const rec = await recordAnimation(props.engine, c, size, fps, (k) => set({ exporting: k }), exportDuration ?? c.animation.duration)
    await videoToCanvas(props.nodeId, rec)
    notify(t('d3t.exportDone'))
  } catch (e) {
    notify(e instanceof ExportError ? e.message : t('d3t.exportFailed'))
  } finally {
    set({ exporting: null })
    Playback.of(props.engine).seek(useTimeline.getState().time)
  }
}

function exportClick() {
  if (useTimeline.getState().guide !== null) endGuide()
  void exportVideo()
}

async function exportMotion() {
  set({ playing: false })
  try {
    await exportMotionReference(useTimeline.getState().fps)
  } catch {
    notify(t('d3t.exportFailed'))
  } finally {
    Playback.of(props.engine).seek(useTimeline.getState().time)
  }
}

function setDuration(v: number) {
  const c = props.composition
  commit({ ...c, animation: { ...c.animation, duration: r2(Math.min(MAX_DURATION, Math.max(1, parse(v)))) } })
}

function zoom(e: Event) {
  const [lo, hi] = range.value
  set({ scale: lo + (Number((e.target as HTMLInputElement).value) / 100) * (hi - lo) })
}
</script>
