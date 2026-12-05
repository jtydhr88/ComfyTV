<template>
  <svg :height="size" :width="size" :viewBox="`0 0 ${modules.length} ${modules.length}`" role="img">
    <path fill="#FFFFFF" :d="`M0,0 h${modules.length}v${modules.length}H0z`" shape-rendering="crispEdges" />
    <path fill="#000000" :d="qrPath(modules)" shape-rendering="crispEdges" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { qrMatrix, qrPath } from '@/director3d/vcam/qr'

const props = defineProps<{ value: string; size: number }>()

const modules = computed(() => qrMatrix(props.value))
</script>
