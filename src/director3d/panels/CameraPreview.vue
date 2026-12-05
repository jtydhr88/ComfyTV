<template>
  <div class="d3-cam-preview">
    <canvas ref="canvas" :style="{ aspectRatio: PREVIEW_ASPECT }" />
    <span class="d3-fov-badge">FOV {{ camera.fov.toFixed(0) }}°</span>
    <button :title="t('d3.switchToCamera')" @click="useDirector.setState({ view: 'camera', activeCamera: camera.id })"><IconFullscreen /></button>
  </div>
</template>

<script setup lang="ts">
import { useIntervalFn } from '@vueuse/core'
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconFullscreen } from '@/director3d/icons'
import type { Camera } from '@/director3d/model'
import { useDirector } from '@/director3d/store'

const props = defineProps<{ camera: Camera }>()

const PREVIEW_MS = 200
const PREVIEW_ASPECT = 16 / 9

const canvas = ref<HTMLCanvasElement | null>(null)
const engine = useDirector((s) => s.engine)

useIntervalFn(() => {
  const el = canvas.value
  const g = el?.getContext('2d')
  if (!engine.value || !el || !g || !el.clientWidth) return
  const w = el.clientWidth * 2
  const h = Math.round(w / PREVIEW_ASPECT)
  if (el.width !== w || el.height !== h) Object.assign(el, { width: w, height: h })
  g.drawImage(engine.value.shots.render(props.camera.id, w, h), 0, 0, w, h)
}, PREVIEW_MS)
</script>
