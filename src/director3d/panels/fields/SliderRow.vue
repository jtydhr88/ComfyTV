<template>
  <div :class="['d3-slider', { 'is-wide': wide }]">
    <span v-if="label" class="d3-slider-label">{{ label }}</span>
    <input
      type="range"
      :min="min"
      :max="max"
      :step="step"
      :value="value"
      :style="{ '--pct': `${((value - min) / (max - min)) * 100}%` }"
      @input="onChange(read($event), true)"
      @pointerup="onChange(read($event), false)"
      @keyup="onChange(read($event), false)"
    >
    <NumberBox :value="value" :digits="digits" :suffix="suffix" @change="(n: number) => onChange(Math.min(max, Math.max(min, n)), false)">
      <template #keyButton><slot name="keyButton" /></template>
    </NumberBox>
  </div>
</template>

<script setup lang="ts">
import NumberBox from '@/director3d/panels/fields/NumberBox.vue'

withDefaults(defineProps<{
  label?: string
  value: number
  min: number
  max: number
  step?: number
  digits?: number
  suffix?: string
  wide?: boolean
  onChange: (v: number, transient: boolean) => void
}>(), { step: 1, digits: 0 })

const read = (e: Event) => Number((e.target as HTMLInputElement).value)
</script>
