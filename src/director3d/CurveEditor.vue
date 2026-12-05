<template>
  <div class="d3t-curve" @pointerdown.stop>
    <Select :value="curve.preset" :options="options" @change="preset" />
    <svg ref="svg" class="d3t-curve-graph" :width="SIZE" :height="SIZE" :aria-label="t('d3t.curveGraph')">
      <line :x1="PAD" :x2="SIZE - PAD" :y1="py(1)" :y2="py(1)" class="d3t-curve-rule" />
      <line :x1="PAD" :x2="SIZE - PAD" :y1="py(0)" :y2="py(0)" class="d3t-curve-rule" />
      <g v-for="([end, x, y], i) in handles" :key="`arm-${end}`">
        <line :x1="px(end)" :y1="py(end)" :x2="px(x)" :y2="py(y)" class="d3t-curve-arm" />
        <line :x1="px(end)" :y1="py(end)" :x2="px(x)" :y2="py(y)" class="d3t-curve-hit" @pointerdown="drag(i ? 2 : 1, $event)" />
      </g>
      <path :d="path" class="d3t-curve-line" />
      <g v-for="([end, x, y], i) in handles" :key="`handle-${end}`" class="d3t-curve-handle" @pointerdown="drag(i ? 2 : 1, $event)">
        <circle :cx="px(x)" :cy="py(y)" r="8" />
        <rect :x="px(x) - 3" :y="py(y) - 3" width="6" height="6" />
      </g>
    </svg>
    <label class="d3t-curve-values">
      <CurveGlyph :curve="curve" />
      <input :value="draft ?? text(curve)" :aria-label="t('d3t.curveValues')" :title="t('d3t.curveValues')" @input="draft = ($event.target as HTMLInputElement).value" @blur="submit" @keydown="key">
    </label>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { clamp01, LINEAR, parseCurve } from '@/director3d/curveEdit'
import CurveGlyph from '@/director3d/CurveGlyph.vue'
import type { SpeedCurve } from '@/director3d/model'
import { Select } from '@/director3d/panels/fields'
import { SPEED_PRESETS, curveOf, ease } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'

const props = withDefaults(defineProps<{ curve?: SpeedCurve; onChange: (c: SpeedCurve, transient?: boolean) => void }>(), { curve: () => LINEAR })

const SIZE = 249
const PAD = 20
const BOX = SIZE - PAD * 2
const PRESETS = Object.keys(SPEED_PRESETS) as SpeedCurve['preset'][]

const px = (v: number) => PAD + v * BOX
const py = (v: number) => PAD + (1 - v) * BOX
const r2 = (n: number) => Math.round(n * 100) / 100
const text = (c: SpeedCurve) => [c.x1, c.y1, c.x2, c.y2].map(r2).join(', ')

const svg = ref<SVGSVGElement | null>(null)
const draft = ref<string | null>(null)
let cancelled = false

const options = computed(() => ['custom' as const, ...PRESETS].map((p) => ({ value: p, label: t(`d3t.curve.${p}`) })))
const path = computed(() => Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${px(i / 60)},${py(ease(props.curve, i / 60))}`).join(''))
const handles = computed(() => [[0, props.curve.x1, props.curve.y1], [1, props.curve.x2, props.curve.y2]] as const)

function preset(p: SpeedCurve['preset']) {
  if (p !== 'custom') props.onChange(curveOf(p))
}

function drag(handle: 1 | 2, e: PointerEvent) {
  const el = e.currentTarget as SVGElement
  el.setPointerCapture(e.pointerId)
  let latest = props.curve
  let moved = false
  const move = (ev: PointerEvent) => {
    const r = svg.value!.getBoundingClientRect()
    const x = r2(clamp01((ev.clientX - r.left - PAD) / BOX))
    const y = r2(1 - (ev.clientY - r.top - PAD) / BOX)
    moved = true
    latest = { ...latest, preset: 'custom', ...(handle === 1 ? { x1: x, y1: y } : { x2: x, y2: y }) }
    props.onChange(latest, true)
  }
  const up = () => {
    el.removeEventListener('pointermove', move)
    el.removeEventListener('pointerup', up)
    if (moved) props.onChange(latest)
  }
  el.addEventListener('pointermove', move)
  el.addEventListener('pointerup', up)
}

function submit() {
  const next = draft.value === null || cancelled ? null : parseCurve(draft.value)
  if (next) props.onChange(next)
  draft.value = null
}

function key(e: KeyboardEvent) {
  if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur()
  if (e.key === 'Escape') {
    cancelled = true
    useTimeline.getState().set({ curve: null })
  }
}
</script>
