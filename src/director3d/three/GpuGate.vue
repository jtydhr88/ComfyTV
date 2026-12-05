<template>
  <div v-if="state && state !== 'available'" class="cr-gpu-fallback d3-scope" role="status" :data-gpu-feature="feature">
    <b>{{ t('gpu.title') }}</b>
    <p>{{ t('gpu.desc') }}</p>
  </div>
  <slot v-else-if="state && !lost" />
</template>

<script setup lang="ts">
import { onErrorCaptured, onMounted, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { GpuUnavailableError, probeGpu, type GpuFeature, type GpuState } from '@/director3d/three/gpu'
import '@/director3d/styles/host.css'
import '@/director3d/styles/director3d.css'

const props = defineProps<{ feature: GpuFeature; onUnavailable?: () => void }>()

const state = ref<GpuState | null>(null)
const lost = ref(false)

onMounted(() => {
  const s = probeGpu()
  state.value = s
  if (s !== 'available') props.onUnavailable?.()
})

onErrorCaptured((e) => {
  if (!(e instanceof GpuUnavailableError)) return true
  lost.value = true
  state.value = 'unavailable'
  props.onUnavailable?.()
  return false
})
</script>
