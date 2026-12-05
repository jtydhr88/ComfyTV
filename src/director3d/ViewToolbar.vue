<template>
  <div class="d3-toolbar">
    <button ref="anchor" :class="['d3-tool', { 'is-on': open }]" :title="t(`d3.mode.${state.mode}`)" @click="open = !open">
      <IconSelect v-if="state.mode === 'translate'" /><IconRotate v-else-if="state.mode === 'rotate'" :size="20" /><IconScale v-else :size="20" />
    </button>
    <Popover :anchor="anchor" :open="open" placement="top" class="d3-menu" @close="open = false">
      <button v-for="m in MODES" :key="m.id" :class="['cr-menu-item', { 'is-on': state.mode === m.id }]" @click="pick(m.id)">
        <component :is="m.icon" /><span>{{ t(`d3.mode.${m.id}`) }}</span><kbd>{{ m.key }}</kbd>
      </button>
    </Popover>
    <button class="d3-tool" :disabled="state.uploading || !state.composition?.cameras.length" :title="t('d3.screenshot')" @click="shoot">
      <span v-if="state.uploading" class="cr-spinner cr-spinner-sm" /><IconShot v-else :size="20" />
    </button>
    <button :class="['d3-tool', { 'is-on': timeline }]" :title="t('d3t.timeline')" @click="useTimeline.getState().set({ open: !timeline, picked: null })"><IconTimeline /></button>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconRotate, IconShot, type Icon } from '@/director3d/host/icons'
import Popover from '@/director3d/host/Popover.vue'
import type { TransformMode } from '@/director3d/engine'
import { IconMove, IconScale, IconSelect } from '@/director3d/icons'
import { captureShot } from '@/director3d/shots'
import { useDirector } from '@/director3d/store'
import { IconTimeline } from '@/director3d/timelineIcons'
import { useTimeline } from '@/director3d/timelineState'

const MODES: { id: TransformMode; icon: Icon; key: string }[] = [
  { id: 'translate', icon: IconMove, key: 'V' },
  { id: 'rotate', icon: IconRotate, key: 'R' },
  { id: 'scale', icon: IconScale, key: 'F' },
]

const state = useDirector()
const timeline = useTimeline((s) => s.open)
const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)

const shoot = () => captureShot(state.value.view === 'camera' ? useDirector.getState().activeCamera : null)

function pick(mode: TransformMode) {
  useDirector.getState().setMode(mode)
  open.value = false
}
</script>
