<template>
  <div class="d3-tabs">
    <button v-for="tab in tabs" :key="tab.id" :class="{ 'is-on': tab.id === value }" @click="onChange(tab.id)">{{ tab.label }}</button>
  </div>
</template>

<script setup lang="ts" generic="T extends string">
defineProps<{ value: T; tabs: { id: T; label: string }[]; onChange: (v: T) => void }>()
</script>
