<template>
  <input v-model="text" class="d3-text" @focus="focused = true" @blur="blur" @keydown="key">
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'

const props = defineProps<{ value: string; onChange: (v: string) => void }>()

const text = ref(props.value)
let focused = false
let cancelled = false

watch(() => props.value, (value) => {
  if (!focused) text.value = value
})

function blur() {
  focused = false
  if (!cancelled && text.value.trim() && text.value !== props.value) props.onChange(text.value.trim())
  else text.value = props.value
  cancelled = false
}

function key(e: KeyboardEvent) {
  cancelled = e.key === 'Escape'
  if (e.key === 'Enter' || e.key === 'Escape') (e.currentTarget as HTMLInputElement).blur()
}
</script>
