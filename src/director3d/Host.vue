<template>
  <GpuGate v-if="nodeId" feature="director" @unavailable="close">
    <Editor :key="nodeId" @close="close" />
  </GpuGate>
  <GpuNotice />
  <Toast />
</template>

<script setup lang="ts">
import { defineAsyncComponent } from 'vue'

import Toast from '@/director3d/host/Toast.vue'
import { useDirector } from '@/director3d/store'
import GpuGate from '@/director3d/three/GpuGate.vue'
import GpuNotice from '@/director3d/three/GpuNotice.vue'

const Editor = defineAsyncComponent(() => import('@/director3d/Editor.vue'))

const nodeId = useDirector((s) => s.nodeId)
const close = () => useDirector.getState().close()
</script>
