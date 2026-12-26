<template>
  <div :class="['d3-node d3-scope', { 'has-cover': cover }]" @dblclick="open">
    <img v-if="cover" :src="mediaSrc(cover)" draggable="false">
    <div v-else class="d3-node-empty">
      <IconDirector3d :size="56" />
      <p>{{ t('d3.nodeHint') }}</p>
    </div>
    <button class="d3-node-open nodrag" @click="open">{{ t('d3.open') }}</button>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconDirector3d } from '@/director3d/host/icons'
import { nodeById, useReel } from '@/director3d/host/reel'
import { openDirector3d } from '@/director3d/open'
import '@/director3d/styles/host.css'
import '@/director3d/styles/director3d.css'
import { mediaSrc } from '@/utils/mediaSrc'

const props = defineProps<{ nodeId: string }>()

const read = () => nodeById(props.nodeId)?.data.cover
const cover = ref(read())

onBeforeUnmount(useReel.subscribe(() => { cover.value = read() }))

const open = () => openDirector3d(props.nodeId)
</script>
