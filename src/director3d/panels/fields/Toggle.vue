<template>
  <button type="button" role="switch" :aria-checked="on" :aria-label="label" :class="['d3-toggle', { 'is-on': on }]" @click="onChange(!on)"><i /></button>
</template>

<script setup lang="ts">
defineProps<{ on: boolean; onChange: (on: boolean) => void; label?: string }>()
</script>
