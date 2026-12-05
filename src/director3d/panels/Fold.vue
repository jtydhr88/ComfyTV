<template>
  <button :class="['d3-list-item', { 'is-on': open === id }]" :aria-expanded="open === id" @click="onToggle(id)">
    <slot name="icon" /><span>{{ label }}</span><IconChevronRight />
  </button>
  <div v-if="open === id" class="d3-fold"><slot /></div>
</template>

<script setup lang="ts">
import { IconChevronRight } from '@/director3d/host/icons'

defineProps<{ id: string; open: string | null; onToggle: (id: string) => void; label: string }>()
</script>
