<template>
  <div v-if="feature" class="cr-gpu-mask d3-scope" @pointerdown="down">
    <div class="cr-gpu-dialog" role="alertdialog" :data-gpu-feature="feature">
      <b>{{ t('gpu.title') }}</b>
      <p>{{ t('gpu.desc') }}</p>
      <button ref="ok" class="cr-gpu-ok" @click="close">{{ t('gpu.ok') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { useGpuNotice } from '@/director3d/three/gpu'
import '@/director3d/styles/host.css'
import '@/director3d/styles/director3d.css'

const feature = useGpuNotice((s) => s.feature)
const ok = ref<HTMLButtonElement | null>(null)

watch(ok, (el) => el?.focus())

const close = () => useGpuNotice.setState({ feature: null })

function down(e: PointerEvent) {
  if (e.target === e.currentTarget) close()
}
</script>
