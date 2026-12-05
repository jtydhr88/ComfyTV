<template>
  <span v-if="draft === null" class="d3-tree-label" @dblclick.stop="edit">{{ text }}</span>
  <input
    v-else
    ref="input"
    v-model="draft"
    class="d3-tree-rename"
    @focus="($event.target as HTMLInputElement).select()"
    @blur="close(true)"
    @click.stop
    @dblclick.stop
    @keydown="key"
  >
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'

const props = defineProps<{ text: string; onRename: (label: string) => void }>()

const draft = ref<string | null>(null)
const input = ref<HTMLInputElement | null>(null)
let closed = false

async function edit() {
  closed = false
  draft.value = props.text
  await nextTick()
  input.value?.focus()
}

function close(keep: boolean) {
  if (closed || draft.value === null) return
  closed = true
  const label = draft.value.trim()
  if (keep && label && label !== props.text) props.onRename(label)
  draft.value = null
}

function key(e: KeyboardEvent) {
  if (e.key === 'Enter') close(true)
  else if (e.key === 'Escape') close(false)
}
</script>
