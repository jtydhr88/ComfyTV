<template>
  <button @pointerdown="down" @pointerup="onUp" @pointercancel="onUp">{{ label }}</button>
</template>

<script setup lang="ts">
const props = defineProps<{ label: string; onDown: () => void; onUp: () => void }>()

function down(e: PointerEvent) {
  const el = e.currentTarget as HTMLButtonElement
  el.setPointerCapture(e.pointerId)
  props.onDown()
}
</script>
