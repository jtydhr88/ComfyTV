<template>
  <button
    :class="['d3t-draw', { 'is-bound': pathBound(composition, targetId) }]"
    :title="following ? t('d3t.pathFollowBlocked') : undefined"
    :data-draw-owner="owner"
    :data-draw-target="targetId"
    @click="open"
  >
    <IconPath /> {{ t('d3t.drawPath') }}
  </button>
  <Teleport v-if="at" :to="portalTarget()">
    <div class="d3t-menu-mask d3-scope" @pointerdown="close" @click.stop>
      <div class="d3t-menu is-up" :style="{ left: `${at.x}px`, top: `${at.y}px` }" @pointerdown.stop>
        <button v-for="[tool, icon] in TOOLS" :key="tool" :data-guide="tool === 'ring' ? 'ring' : undefined" @click="pickTool(composition, targetId, tool, commit)">
          <component :is="icon" :size="16" />{{ t(`d3t.draw.${tool}`) }}
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconCircle, type Icon } from '@/director3d/host/icons'
import { portalTarget } from '@/director3d/host/popover'
import { openDrawMenu, pathBound, pickTool } from '@/director3d/drawTools'
import type { Composition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { IconLine, IconPath, IconPen, IconPencil, IconRect } from '@/director3d/timelineIcons'
import { useTimeline, type DrawTool } from '@/director3d/timelineState'

const props = defineProps<{ targetId: string; composition: Composition; commit: (next: Composition) => void }>()

const TOOLS: [DrawTool, Icon][] = [
  ['ring', IconCircle],
  ['line', IconLine],
  ['rectangle', IconRect],
  ['pencil', IconPencil],
  ['pen', IconPen],
]

const owner = useId()
const menu = useTimeline((s) => s.drawMenu)
const at = computed(() => (menu.value?.owner === owner ? menu.value : null))
const following = computed(() => !!props.composition.cameras.find((e) => e.id === props.targetId)?.followTargetId)

const close = () => useTimeline.getState().set({ drawMenu: null })

function open(e: MouseEvent) {
  e.stopPropagation()
  if (following.value) return useDirector.getState().notify(t('d3t.pathFollowBlocked'))
  openDrawMenu(e.currentTarget as HTMLElement)
}
</script>
