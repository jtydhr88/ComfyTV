<template>
  <button ref="anchor" class="d3t-icon-btn" :aria-label="t('d3m.export.settings')" :title="t('d3m.export.settings')" @click="open = !open">
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M3 5.5h8M15 5.5h2M3 14.5h2M9 14.5h8" />
      <circle cx="13" cy="5.5" r="2" />
      <circle cx="7" cy="14.5" r="2" />
    </svg>
  </button>
  <Popover :anchor="anchor" :open="open" placement="top" class="d3-menu d3m-export" @close="open = false">
    <div class="d3t-menu-title">{{ t('d3m.export.settings') }}</div>
    <Field :label="t('d3m.export.duration')">
      <SliderRow :value="length" :min="0.5" :max="duration" :step="0.1" :digits="1" suffix="s" wide @change="(v: number) => state.set({ exportDuration: Math.round(v * 10) / 10 })" />
    </Field>
    <div class="d3m-hint">{{ t('d3m.export.durationHelp') }}</div>
    <Field :label="t('d3m.export.aspect')">
      <div class="d3t-chips">
        <button :class="{ 'is-on': state.exportAspect === null }" @click="state.set({ exportAspect: null })">{{ t('d3m.export.sceneAspect') }}</button>
        <button v-for="r in RATIOS" :key="r" :class="{ 'is-on': state.exportAspect === ASPECT_RATIOS[r] }" @click="state.set({ exportAspect: ASPECT_RATIOS[r] })">{{ r }}</button>
      </div>
    </Field>
    <Field :label="t('d3m.export.size')">
      <div class="d3t-chips">
        <button :class="{ 'is-on': state.exportSide === null }" @click="state.set({ exportSide: null })">{{ t('d3m.export.defaultSize') }}</button>
        <button v-for="s in EXPORT_SIDES" :key="s" :class="{ 'is-on': state.exportSide === s }" @click="state.set({ exportSide: s })">{{ s }}p</button>
      </div>
    </Field>
    <div class="d3m-hint">{{ t('d3m.export.sizeHelp') }}</div>
    <Field :label="t('d3m.export.fps')">
      <div class="d3t-chips">
        <button v-for="f in FPS" :key="f" :class="{ 'is-on': state.fps === f }" @click="state.set({ fps: f })">{{ t('d3t.fps', f) }}</button>
      </div>
    </Field>
  </Popover>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import Popover from '@/director3d/host/Popover.vue'
import { ASPECT_RATIOS, EXPORT_SIDES } from '@/director3d/exportVideo'
import { Field, SliderRow } from '@/director3d/panels/fields'
import { useTimeline } from '@/director3d/timelineState'
import '@/director3d/styles/director3d.css'

const props = defineProps<{ duration: number }>()

const RATIOS = ['16:9', '9:16', '1:1', '4:3', '3:4', '21:9']
const FPS = [30, 60] as const

const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)
const state = useTimeline()
const length = computed(() => Math.min(state.value.exportDuration ?? props.duration, props.duration))
</script>
