<template>
  <Teleport v-if="step !== null && spot" :to="portalTarget()">
    <div class="d3g d3-scope">
      <div ref="bubble" class="d3g-bubble" :style="{ left: `${spot.left}px`, top: `${spot.top}px`, width: `${spot.width}px` }" @pointerdown.stop>
        <p>{{ t(`d3t.guide.${step + 1}`) }}</p>
        <div class="d3g-foot">
          <span>{{ step + 1 }}/{{ STEPS.length }}</span>
          <button type="button" @click="endGuide">{{ t('d3t.guide.skip') }}</button>
          <button type="button" class="is-primary" @click="next(step)">{{ t(step === STEPS.length - 1 ? 'd3t.guide.done' : 'd3t.guide.next') }}</button>
        </div>
      </div>
      <span class="d3g-ring" :style="{ left: `${spot.x - RING / 2}px`, top: `${spot.y - RING / 2}px` }"><i /></span>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { useResizeObserver } from '@vueuse/core'
import { computed, onMounted, ref, watch, watchEffect } from 'vue'

import { t } from '@/director3d/host/i18n'
import { portalTarget } from '@/director3d/host/popover'
import { openDrawMenu, pathBound, pickTool } from '@/director3d/drawTools'
import { endGuide, followGuide, guideSeen, guideTarget, ownsTrack } from '@/director3d/guideSteps'
import { scene, useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { newTrack, trackFor } from '@/director3d/trackEdit'
import '@/director3d/styles/d3guide.css'

type Spot = { left: number; top: number; width: number; x: number; y: number }

const STEPS = [
  { anchor: 'add-track', width: 260, dx: -80 },
  { anchor: 'draw', width: 300, dx: -64 },
  { anchor: 'ring', width: 360, dx: -48 },
  { anchor: 'play', width: 300, dx: 12 },
  { anchor: 'export', width: 360, dx: -268 },
]
const EDGE = 12
const RING = 60

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const drawButton = (id: string | null) => (id ? document.querySelector<HTMLElement>(`.d3t-dock [data-draw-target="${id}"]`) : null)
const byGuide = (name: string) => document.querySelector<HTMLElement>(`[data-guide="${name}"]`)

function anchorOf(at: number, target: string | null): HTMLElement | null {
  const name = STEPS[at].anchor
  if (name === 'export') return byGuide(name)
  return (name === 'draw' ? drawButton(target) : byGuide(name)) ?? (name === 'ring' ? drawButton(target) : null) ?? byGuide('add-track')
}

function next(at: number) {
  const { selected, select, commit } = useDirector.getState()
  const { drawMenu, set } = useTimeline.getState()
  const c = scene()
  const id = guideTarget(c, selected)
  if (at === 0) {
    if (!id) return endGuide()
    select([id])
    const made = trackFor(c.animation, id) ? null : newTrack(c, id, t('d3t.mainCamera'))
    if (made) commit(made[0])
    return set({ guide: 1 })
  }
  if (at === 1) {
    const button = id && trackFor(c.animation, id) ? drawButton(id) : null
    if (!button) return endGuide()
    openDrawMenu(button)
    return set({ guide: 2 })
  }
  if (at === 2) {
    if (!drawMenu) return endGuide()
    pickTool(c, drawMenu.targetId, 'ring', commit)
    return set({ guide: 3 })
  }
  if (at === 3) return set({ playing: true, guide: 4 })
  const button = byGuide('export') as HTMLButtonElement | null
  if (button && !button.disabled) button.click()
  endGuide()
}

const c = useDirector((s) => s.composition!)
const selected = useDirector((s) => s.selected)
const state = useTimeline()
const bubble = ref<HTMLDivElement | null>(null)
const spot = ref<Spot | null>(null)
const tick = ref(0)

const step = computed(() => state.value.guide)
const target = computed(() => guideTarget(c.value, selected.value))

watch([step, target], () => {
  if (step.value === null && target.value && !guideSeen()) state.value.set({ guide: 0 })
}, { immediate: true })

watchEffect(() => {
  const at = step.value
  if (at === null) return
  const { drawMenu, playing, set } = state.value
  const to = followGuide(at, { owned: ownsTrack(c.value, selected.value), menu: !!drawMenu, bound: !!target.value && pathBound(c.value, target.value), playing })
  if (to === null) endGuide()
  else if (to !== undefined) set({ guide: to })
})

useResizeObserver(() => document.querySelector<HTMLElement>('.d3-editor'), () => { tick.value++ })

function place() {
  const at = step.value
  const el = at === null || state.value.collapsed ? null : anchorOf(at, target.value)
  if (!el) {
    spot.value = null
    return
  }
  const r = el.getBoundingClientRect()
  const icon = (el.querySelector('svg') ?? el).getBoundingClientRect()
  const { width, dx } = STEPS[at!]
  const w = Math.min(width, innerWidth - EDGE * 2)
  const x = icon.left + icon.width / 2
  const above = r.top - (bubble.value?.offsetHeight ?? 112) - 2
  const to = { left: clamp(x + dx, EDGE, innerWidth - w - EDGE), top: above >= EDGE ? above : clamp(r.bottom + 14, EDGE, innerHeight - 120), width: w, x, y: icon.top + icon.height / 2 }
  const p = spot.value
  if (!p || !(Object.keys(to) as (keyof Spot)[]).every((k) => Math.abs(p[k] - to[k]) < 0.5)) spot.value = to
}

onMounted(place)
watch([state, c, selected, tick, spot], place, { flush: 'post' })
</script>
