<template>
  <Teleport :to="portalTarget()">
    <div ref="mask" class="d3-ctx-mask d3-scope" tabindex="-1" @pointerdown="down" @contextmenu.prevent="onClose()" @keydown="key">
      <div class="cr-popover d3-menu d3-ctx" role="menu" :style="{ left: `${Math.min(menu.x, innerWidth - WIDTH - 8)}px`, top: `${Math.min(menu.y, innerHeight - HEIGHT - 8)}px` }">
        <button v-for="(item, i) in items" :key="i" class="cr-menu-item" :disabled="item.disabled" @click="run(item)">
          <component :is="item.icon" :size="item.size" /><span>{{ item.label }}</span>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconCopy, IconEye, IconEyeOff, IconTrash, IconUngroup, type Icon } from '@/director3d/host/icons'
import { portalTarget } from '@/director3d/host/popover'
import { deleteSelection, duplicateSelection, groupSelection, ungroupSelection } from '@/director3d/edit'
import { IconLock, IconUnlock } from '@/director3d/icons'
import { setAll, type TreeMenuState } from '@/director3d/panels/treeRows'

interface Item { icon: Icon; size?: number; label: string; run: () => void; disabled?: boolean }

const props = defineProps<{ menu: TreeMenuState; onClose: () => void }>()

const WIDTH = 144
const HEIGHT = 184
const { innerWidth, innerHeight } = window

const mask = ref<HTMLDivElement | null>(null)
onMounted(() => mask.value?.focus())

const items = computed<Item[]>(() => {
  const { menu } = props
  const own = menu.rows.filter((r) => r.kind !== 'emptyObject')
  const ids = menu.rows.map((r) => r.id)
  const shown = own.length > 0 && own.every((r) => r.visible)
  const locked = own.length > 0 && own.every((r) => r.locked)
  const first: Item = menu.ungroupId
    ? { icon: IconUngroup, size: 14, label: t('d3.ungroup'), run: () => ungroupSelection([menu.ungroupId!]) }
    : { icon: IconUngroup, size: 14, label: t('d3.group'), run: () => groupSelection(menu.rows), disabled: !menu.canGroup }
  const mine: Item[] = own.length > 0 ? [
    { icon: shown ? IconEye : IconEyeOff, size: 14, label: t('d3.toggleVisible'), run: () => setAll(own, 'visible', !shown) },
    { icon: locked ? IconLock : IconUnlock, label: t('d3.toggleLock'), run: () => setAll(own, 'locked', !locked) },
    { icon: IconCopy, size: 14, label: t('d3.duplicate'), run: () => duplicateSelection(own.map((r) => r.id)) },
  ] : []
  return [first, ...mine, { icon: IconTrash, size: 14, label: t('d3.delete'), run: () => deleteSelection(ids) }]
})

function run(item: Item) {
  item.run()
  props.onClose()
}

function down(e: PointerEvent) {
  if (e.target === e.currentTarget) props.onClose()
}

function key(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  e.stopPropagation()
  props.onClose()
}
</script>
