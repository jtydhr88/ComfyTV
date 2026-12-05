<template>
  <div class="d3-viewport" @pointermove="Object.assign(pointer, { x: $event.clientX, y: $event.clientY, inside: true })" @pointerleave="pointer.inside = false">
    <div ref="host" class="d3-canvas-host" />
    <FrameGuide />
    <div class="d3-viewswitch">
      <button :class="{ 'is-on': state.view === 'director' }" @click="switchView('director')">{{ t('d3.directorView') }}</button>
      <button :class="{ 'is-on': state.view === 'camera' }" :disabled="!state.composition?.cameras.length" @click="switchView('camera')">{{ t('d3.cameraView') }}</button>
    </div>
    <OrientationBall v-if="state.engine" :engine="state.engine" />
    <div v-if="missing" class="d3-missing">{{ t('d3.assetsMissing') }}</div>
    <div class="d3-bottom">
      <button v-if="expanded" class="d3-tools-folded" :title="t('d3t.collapseComposer')" :aria-label="t('d3t.collapseComposer')" @click="expanded = false"><IconChevronRight :size="16" /></button>
      <ViewToolbar v-else />
      <AgentComposer :expanded="expanded" :on-expand="() => (expanded = true)" />
    </div>
    <div v-if="state.rendering !== null" class="d3-toast is-busy"><span class="cr-spinner cr-spinner-xs" />{{ t('d3g.rendering', Math.round(state.rendering * 100)) }}</div>
    <div v-if="state.rendering === null && state.toast" :class="['d3-toast', { 'has-action': state.toastAction }]">
      {{ state.toast }}
      <button v-if="state.toastAction" @click="state.toastAction.run">{{ state.toastAction.label }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconChevronRight } from '@/director3d/host/icons'
import { useReel } from '@/director3d/host/reel'
import AgentComposer from '@/director3d/AgentComposer.vue'
import { connectedPanorama } from '@/director3d/canvas'
import { applyTransform } from '@/director3d/edit'
import { pointer } from '@/director3d/editorKeys'
import { DirectorEngine } from '@/director3d/engine'
import FrameGuide from '@/director3d/FrameGuide.vue'
import type { Composition } from '@/director3d/model'
import OrientationBall from '@/director3d/OrientationBall.vue'
import { shownView, useLookThrough, watchPreview } from '@/director3d/playback'
import { assets } from '@/director3d/rig'
import { expandGroups, pickSelection } from '@/director3d/selection'
import { switchView, useDirector } from '@/director3d/store'
import ViewToolbar from '@/director3d/ViewToolbar.vue'

function withPanorama(c: Composition, nodeId: string): Composition {
  if (c.environment.panoramaUrl) return c
  const pano = connectedPanorama(nodeId)
  return pano ? { ...c, environment: { ...c.environment, panoramaUrl: pano.url } } : c
}

const host = ref<HTMLDivElement | null>(null)
const state = useDirector()
const missing = ref(false)
const expanded = ref(false)
let dispose = () => {}

onMounted(() => {
  const e = new DirectorEngine(host.value!, {
    pick: (id, additive) => {
      const { selected, select, composition: c } = useDirector.getState()
      if (c) select(pickSelection(c, selected, id, additive))
    },
    pickMember: (id) => useDirector.getState().select([id]),
    transform: applyTransform,
    view: () => { missing.value = assets.missing },
    modelFailed: () => useDirector.getState().notify(t('d3.modelFailed')),
  })
  useDirector.setState({ engine: e })
  const sync = (s = useDirector.getState()) => {
    if (!s.composition || !s.nodeId) return
    e.setAspect(s.composition.aspectRatio)
    e.applyComposition(withPanorama(s.composition, s.nodeId))
    e.setSelection(expandGroups(s.composition, s.selected))
    const character = s.selected.length === 1 && s.composition.characters.some((c) => c.id === s.selected[0])
    e.showJoints(character && s.tab === 'pose' ? s.selected[0] : null)
    e.setTransformMode(s.mode)
    e.setLabels(s.labels)
    e.setSnap(s.snap)
    e.setView(shownView(s))
  }
  sync()
  const stops = [
    useDirector.subscribe((s, prev) => {
      const changed = s.composition !== prev.composition || s.selected !== prev.selected || s.tab !== prev.tab || s.mode !== prev.mode
        || s.labels !== prev.labels || s.snap !== prev.snap || s.view !== prev.view || s.activeCamera !== prev.activeCamera
      if (changed) sync(s)
    }),
    useReel.subscribe(() => sync()),
    useLookThrough.subscribe(() => e.setView(shownView())),
    watchPreview(),
    () => e.dispose(),
  ]
  dispose = () => stops.forEach((stop) => stop())
})

onBeforeUnmount(() => dispose())
</script>
