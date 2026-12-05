<template>
  <div class="d3-field">
    <div class="d3-label">{{ label }}</div>
    <div class="d3-vec">
      <NumberBox
        v-for="k in AXES"
        :key="k"
        :prefix="k.toUpperCase()"
        :value="value[k]"
        :step="step"
        :digits="digits"
        @change="(n: number) => onChange({ ...value, [k]: n }, false)"
        @drag="(n: number, transient: boolean) => onChange({ ...value, [k]: n }, transient)"
      >
        <template #keyButton><slot name="keyButton" /></template>
      </NumberBox>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Vec3 } from '@/director3d/model'
import NumberBox from '@/director3d/panels/fields/NumberBox.vue'

withDefaults(defineProps<{
  label: string
  value: Vec3
  onChange: (v: Vec3, transient: boolean) => void
  step?: number
  digits?: number
}>(), { step: 0.1, digits: 2 })

const AXES = ['x', 'y', 'z'] as const
</script>
