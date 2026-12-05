<template>
  <div ref="el" class="d3t-menu-mask" tabindex="-1" @pointerdown="onClose" @keydown="key">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps<{ onClose: () => void }>()

const el = ref<HTMLDivElement | null>(null)
let before: HTMLElement | null = null

onMounted(() => {
  before = document.activeElement as HTMLElement | null
  el.value?.focus()
})

onUnmounted(() => before?.focus())

function key(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  props.onClose()
}
</script>
