<template>
  <label class="d3-num">
    <span
      v-if="prefix"
      :class="onDrag ? 'd3-num-axis is-drag' : 'd3-num-axis'"
      :aria-label="onDrag ? t('d3.axisDrag', prefix) : undefined"
      @pointerdown="down"
      @pointermove="move"
      @pointerup="up"
      @pointercancel="up"
      @lostpointercapture="up"
      @click="onDrag && $event.preventDefault()"
    >{{ prefix }}</span>
    <input :value="text ?? display + (suffix ?? '')" @focus="focus" @input="text = ($event.target as HTMLInputElement).value" @blur="commit" @keydown="key">
    <slot name="keyButton" />
  </label>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { dragValue } from '@/director3d/panels/fields/dragValue'

const props = withDefaults(defineProps<{
  value: number
  onChange: (v: number) => void
  step?: number
  digits?: number
  fixed?: boolean
  prefix?: string
  suffix?: string
  onDrag?: (v: number, transient: boolean) => void
}>(), { step: 0.1, digits: 2 })

const round = (n: number, digits: number) => String(Math.round(n * 10 ** digits) / 10 ** digits)

const display = computed(() => (props.fixed ? props.value.toFixed(props.digits) : round(props.value, props.digits)))
const text = ref<string | null>(null)
let shown = ''
let cancelled = false
let dragging: { id: number; x: number; start: number; last: number } | null = null

function commit() {
  const n = Number(text.value)
  if (!cancelled && text.value !== null && text.value !== shown && text.value.trim() !== '' && Number.isFinite(n)) props.onChange(n)
  cancelled = false
  text.value = null
}

function focus(e: FocusEvent) {
  const input = e.target as HTMLInputElement
  shown = display.value
  text.value = shown
  requestAnimationFrame(() => input.select())
}

function key(e: KeyboardEvent) {
  const input = e.currentTarget as HTMLInputElement
  if (e.key === 'Enter') input.blur()
  if (e.key === 'Escape') {
    cancelled = true
    input.blur()
  }
}

function down(e: PointerEvent) {
  if (!props.onDrag || e.button !== 0) return
  e.preventDefault()
  const el = e.currentTarget as HTMLElement
  const home = el.parentElement?.closest<HTMLElement>('[tabindex]')
  if (home) home.focus()
  else (document.activeElement as HTMLElement | null)?.blur()
  el.setPointerCapture(e.pointerId)
  dragging = { id: e.pointerId, x: e.clientX, start: props.value, last: props.value }
}

function move(e: PointerEvent) {
  const d = dragging
  if (!d || d.id !== e.pointerId) return
  const v = dragValue(d.start, e.clientX - d.x, props.step, e.shiftKey, e.altKey)
  if (v === d.last) return
  d.last = v
  props.onDrag?.(v, true)
}

function up(e: PointerEvent) {
  const d = dragging
  if (!d || d.id !== e.pointerId) return
  dragging = null
  if (d.last !== d.start) props.onDrag?.(d.last, false)
}
</script>
