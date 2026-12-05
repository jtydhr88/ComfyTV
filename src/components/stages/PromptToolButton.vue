<template>
  <button type="button" class="ctv-ptool" :data-on="active ? '1' : undefined" :title="title">
    <i :class="['pi', icon]" />
    <span>{{ label }}</span>
  </button>
</template>

<script setup lang="ts">
defineProps<{
  icon: string
  label: string
  title: string
  active?: boolean
}>()
</script>

<style>
.ctv-ptool {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 26px;
  padding: 0 9px;
  border: 1px solid var(--v2-chip-border, var(--border-default));
  border-radius: 8px;
  background: transparent;
  color: var(--v2-text-mid, var(--muted-foreground));
  font-family: inherit;
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color .12s, border-color .12s, color .12s;
}
.ctv-ptool .pi { font-size: 12px; }
.ctv-ptool:hover {
  background: var(--v2-hover-bg, var(--secondary-background-hover));
  color: var(--v2-text-strong, var(--base-foreground));
}
.ctv-ptool[data-on="1"] {
  background: var(--v2-accent-soft, color-mix(in srgb, var(--primary-background) 20%, transparent));
  border-color: var(--v2-accent-border, var(--primary-background));
  color: var(--v2-accent, var(--primary-background));
}
</style>
