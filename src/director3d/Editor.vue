<template>
  <div ref="root" class="d3-editor d3-scope" tabindex="-1" @keydown="onKey" @keyup="onKeyUp" @paste.stop @copy.stop @cut.stop @focusout="blur">
    <div class="d3-main">
      <aside :class="['d3-left', { 'is-collapsed': !state.navOpen }]">
        <header class="d3-left-head">
          <button class="d3-icon-btn" :title="t('d3.close')" @click="close"><IconClose :size="18" /></button>
          <b v-if="state.navOpen" :title="name">{{ t('d3.title') }}</b>
          <button class="d3-icon-btn d3-collapse" :title="t('d3.collapse')" @click="useDirector.setState({ navOpen: !state.navOpen })"><IconPanel :size="18" /></button>
        </header>
        <div class="d3-left-body">
          <nav class="d3-nav">
            <div v-for="(n, i) in NAV" :key="n.id" :class="{ 'd3-nav-first': i === 0 }">
              <button :class="['d3-nav-btn', { 'is-on': state.nav === n.id && state.navOpen }]" :title="t(`d3.nav.${n.id}`)" @click="useDirector.setState({ nav: n.id, navOpen: true })">
                <component :is="n.icon" :size="20" />
              </button>
            </div>
            <ImportButton />
            <span class="d3-nav-fill" />
            <HelpMenu />
          </nav>
          <section v-if="state.navOpen" class="d3-panel">
            <div class="d3-panel-title">{{ t(`d3.nav.${state.nav}`) }}</div>
            <component :is="PANELS[state.nav]" />
          </section>
        </div>
      </aside>
      <Viewport />
      <Properties />
    </div>
    <TimelineDock v-if="timeline" />
    <Player />
    <div class="d3-portal" />
  </div>
</template>

<script setup lang="ts">
import { useTimeoutFn } from '@vueuse/core'
import { computed, onBeforeUnmount, onMounted, ref, watch, type Component } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconAspect, IconClose, IconLayers, IconPanel, type Icon } from '@/director3d/host/icons'
import { nodeById } from '@/director3d/host/reel'
import { attempt } from '@/director3d/host/toast'
import { coverShot, saveComposition, saveCover } from '@/director3d/canvas'
import { onKey, onKeyUp } from '@/director3d/editorKeys'
import HelpMenu from '@/director3d/HelpMenu.vue'
import { IconCameraNav, IconCharacterNav, IconCodeNav, IconPanoramaNav } from '@/director3d/icons'
import ImportButton from '@/director3d/import/ImportButton.vue'
import type { Composition } from '@/director3d/model'
import AddCameraPanel from '@/director3d/panels/AddCameraPanel.vue'
import AddCharacterPanel from '@/director3d/panels/AddCharacterPanel.vue'
import AspectPanel from '@/director3d/panels/AspectPanel.vue'
import CodePanel from '@/director3d/panels/CodePanel.vue'
import PanoramaPanel from '@/director3d/panels/PanoramaPanel.vue'
import Properties from '@/director3d/panels/Properties.vue'
import ScenePanel from '@/director3d/panels/ScenePanel.vue'
import Player from '@/director3d/Player.vue'
import { closePlugin, syncPlugin } from '@/director3d/plugin'
import { useDirector, type NavPanel } from '@/director3d/store'
import TimelineDock from '@/director3d/TimelineDock.vue'
import { useTimeline } from '@/director3d/timelineState'
import Viewport from '@/director3d/Viewport.vue'
import { walkUp } from '@/director3d/walk'
import '@/director3d/styles/host.css'
import '@/director3d/styles/director3d.css'
import '@/director3d/styles/d3timeline.css'
import '@/director3d/styles/d3timelinePanels.css'
import '@/director3d/styles/d3import.css'

const props = defineProps<{ onClose: () => void }>()

const NAV: { id: NavPanel; icon: Icon }[] = [
  { id: 'scene', icon: IconLayers },
  { id: 'character', icon: IconCharacterNav },
  { id: 'camera', icon: IconCameraNav },
  { id: 'panorama', icon: IconPanoramaNav },
  { id: 'aspect', icon: IconAspect },
  { id: 'code', icon: IconCodeNav },
]

const PANELS: Record<NavPanel, Component> = {
  scene: ScenePanel,
  character: AddCharacterPanel,
  camera: AddCameraPanel,
  panorama: PanoramaPanel,
  aspect: AspectPanel,
  code: CodePanel,
}

const SAVE_MS = 400

const root = ref<HTMLDivElement | null>(null)
const state = useDirector()
const timeline = useTimeline((s) => s.open)
const name = computed(() => (state.value.nodeId ? nodeById(state.value.nodeId)?.data.name : ''))

let pending: { id: string; composition: Composition } | null = null
const save = useTimeoutFn(() => {
  if (pending) saveComposition(pending.id, pending.composition)
}, SAVE_MS, { immediate: false })

const stop = useDirector.subscribe((s, prev) => {
  if (s.composition === prev.composition || s.dragging || !s.composition || !s.nodeId) return
  pending = { id: s.nodeId, composition: s.composition }
  save.start()
})

watch([() => state.value.engine, () => state.value.composition?.plugin] as const, ([engine]) => syncPlugin(engine, useDirector.getState().composition), { immediate: true })

watch(state, () => {
  if (document.activeElement === document.body) root.value?.focus()
}, { flush: 'post' })

onMounted(() => root.value?.focus())

onBeforeUnmount(() => {
  stop()
  save.stop()
  closePlugin()
})

function blur(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) walkUp(null)
}

let closing = false

async function close() {
  const { engine, composition, nodeId: id, uploading, notify } = useDirector.getState()
  if (uploading) return notify(t('d3.shotUploading'))
  if (closing) return
  closing = true
  if (engine && composition && id) {
    saveComposition(id, composition)
    const shot = coverShot(engine, id, composition, { ...engine.viewCamera(), fov: engine.editorCamera.fov })
    if (shot) {
      attempt(shot.then((blob) => saveCover(id, composition, blob)))
      await shot.catch(() => undefined)
    }
  }
  props.onClose()
}
</script>
