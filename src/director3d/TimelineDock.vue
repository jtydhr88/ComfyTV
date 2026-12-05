<template>
  <Dock v-if="state.nodeId && state.engine && state.composition" :node-id="state.nodeId" :engine="state.engine" :composition="state.composition" :selected="state.selected" />
</template>

<script setup lang="ts">
import Dock from '@/director3d/Dock.vue'
import { useDirector } from '@/director3d/store'

const state = useDirector()
</script>
