<template>
  <div class="d3-cam-grid">
    <button class="d3-cam-tile" @click="addCameraFrom(cameraFromView())"><CameraGlyph /><span>{{ t('d3.camFromView') }}</span></button>
    <button v-for="p in CAMERA_PRESETS" :key="p.id" class="d3-cam-tile" @click="addCameraFrom({ position: p.position, lookAt: p.lookAt, fov: p.fov })">
      <CameraGlyph />
      <span>{{ t(`d3.cam.${p.id}`) }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { h } from 'vue'

import { t } from '@/director3d/host/i18n'
import { addCameraFrom, cameraFromView } from '@/director3d/edit'
import { CAMERA_PRESETS } from '@/director3d/presets'

const CameraGlyph = () => h('svg', { width: 28, height: 20, viewBox: '0 0 28 20', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.4, 'aria-hidden': 'true' }, [
  h('rect', { x: 3, y: 5, width: 14, height: 10, rx: 2 }),
  h('path', { d: 'M17 8.5l6-3v9l-6-3' }),
])
</script>
