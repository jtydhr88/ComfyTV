<template>
  <div class="d3-field">
    <div class="d3-label"><slot name="label">{{ label }}</slot><slot name="extra" /></div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ label?: string }>()
</script>
