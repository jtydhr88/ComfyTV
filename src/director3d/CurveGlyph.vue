<template>
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
    <rect x="1.5" y="1.5" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="0.9" />
    <path :d="`M2.6 9.4C${at(clamp01(curve.x1))} ${12 - at(curve.y1)} ${at(clamp01(curve.x2))} ${12 - at(curve.y2)} 9.4 2.6`" stroke="currentColor" stroke-width="0.95" stroke-linecap="round" />
  </svg>
</template>

<script setup lang="ts">
import { clamp01, LINEAR } from '@/director3d/curveEdit'
import type { SpeedCurve } from '@/director3d/model'

withDefaults(defineProps<{ curve?: SpeedCurve }>(), { curve: () => LINEAR })

const at = (v: number) => 2.6 + v * 6.8
</script>
