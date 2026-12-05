<template>
  <div
    :class="['d3-tree-row', { 'is-on': selected, 'is-hidden': !row.visible }]"
    :style="{ paddingLeft: `${12 + depth * 16}px` }"
    @click="onPick($event, row.id)"
    @contextmenu="onMenu($event, row)"
  >
    <span class="d3-tree-icon"><component :is="row.icon" /></span>
    <TreeLabel :text="row.label" @rename="(label: string) => patchEntity({ kind: row.kind, id: row.id }, { label })" />
    <TreeSwitches v-if="row.kind !== 'emptyObject'" :list="[row]" pinned />
  </div>
</template>

<script setup lang="ts">
import { patchEntity } from '@/director3d/edit'
import TreeLabel from '@/director3d/panels/TreeLabel.vue'
import type { Row } from '@/director3d/panels/treeRows'
import TreeSwitches from '@/director3d/panels/TreeSwitches.vue'

withDefaults(defineProps<{
  row: Row
  selected: boolean
  depth?: number
  onPick: (e: MouseEvent, id: string) => void
  onMenu: (e: MouseEvent, row: Row) => void
}>(), { depth: 0 })
</script>
