<template>
  <div v-if="state.text" :class="['cr-canvas-toast d3-scope', { 'is-error': state.error }]" role="status">
    {{ state.text }}
    <button v-if="state.action" class="cr-toast-action" @click="run">{{ state.action.label }}</button>
  </div>
</template>

<script setup lang="ts">
import { useToast } from '@/director3d/host/toast'
import '@/director3d/styles/host.css'

const state = useToast()

function run() {
  const action = state.value.action
  useToast.setState({ text: '', action: undefined })
  action?.run()
}
</script>
