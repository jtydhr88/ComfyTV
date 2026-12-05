<template>
  <div class="ctv:relative ctv:size-full ctv:min-h-[320px] ctv:overflow-hidden ctv:rounded-lg" @pointerdown.stop @mousedown.stop>
    <Director3dNode :key="nodeId" :node-id="nodeId" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'

import type { LGraphNode } from '@/lib/comfyApp'
import Director3dNode from '@/director3d/Director3dNode.vue'
import { syncDirectorOutputs } from '@/director3d/host/outputs'

const props = defineProps<{ node: LGraphNode }>()

const nodeId = computed(() => String(props.node.id))

onMounted(() => syncDirectorOutputs(props.node))
</script>
