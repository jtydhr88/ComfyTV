<template>
  <button class="d3-list-item" @click="pick('history')"><IconHistory :size="16" /><span>{{ t('d3i.pano.history') }}</span></button>
  <button class="d3-list-item" @click="pick('ai')"><IconSpark /><span>{{ t('d3i.pano.ai') }}</span></button>
  <Teleport v-if="open" :to="portalTarget()">
    <div class="cr-dialog-mask cr-d3i-mask d3-scope" @pointerdown="down">
      <div class="cr-d3i cr-d3i-pano" role="dialog" :aria-label="t(ai ? 'd3i.pano.ai' : 'd3i.pano.history')">
        <header>
          <b>{{ t(ai ? 'd3i.pano.ai' : 'd3i.pano.history') }}</b>
          <button class="cr-d3i-close" :title="t('d3i.close')" @click="open = null"><IconClose :size="14" /></button>
        </header>
        <div class="cr-d3i-body">
          <p v-if="ai" class="cr-d3i-pano-hint">{{ t('d3i.pano.aiHint') }}</p>
          <button v-if="ai && !picked" class="cr-d3i-small" :disabled="uploading" @click="upload">{{ uploading ? t('d3i.analyzing') : t('d3i.clickUpload') }}</button>
          <div class="cr-d3i-box"><HistoryGrid :picked="picked" @pick="choose" /></div>
        </div>
        <footer v-if="ai">
          <span>{{ t('d3i.pano.closeHint') }}</span>
          <button class="cr-d3i-go" :disabled="!picked" @click="apply(picked)">{{ t('d3i.pano.generate') }}</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { uploadFile } from '@/director3d/host/api'
import { chooseFile } from '@/director3d/host/files'
import { t } from '@/director3d/host/i18n'
import { IconClose, IconHistory, IconSpark } from '@/director3d/host/icons'
import { portalTarget } from '@/director3d/host/popover'
import { nodeById, sizeFor, useReel, type NodePatch } from '@/director3d/host/reel'
import HistoryGrid from '@/director3d/import/HistoryGrid.vue'
import type { PanoramaSource } from '@/director3d/model'
import { generatePanorama } from '@/director3d/panoramaAi'
import { useDirector } from '@/director3d/store'
import '@/director3d/styles/d3import.css'
import { mediaSrc } from '@/utils/mediaSrc'

const GAP = 120

const open = ref<'history' | 'ai' | null>(null)
const picked = ref('')
const uploading = ref(false)
const ai = computed(() => open.value === 'ai')

function pick(kind: 'history' | 'ai') {
  picked.value = ''
  open.value = kind
}

function attach(nodeId: string, data: NodePatch, source: PanoramaSource): string | null {
  const director = nodeById(nodeId)
  if (!director) return null
  const [w] = sizeFor(2)
  const { addNode, link, setGraph } = useReel.getState()
  const id = addNode('image', { x: director.position.x - w - GAP, y: director.position.y }, { aspect: 2, ...data })
  const { nodes, edges } = useReel.getState()
  setGraph(nodes.map((n) => (n.id === id ? { ...n, selected: false } : n)), edges.filter((e) => e.target !== nodeId))
  link(id, nodeId)
  useReel.getState().patch(nodeId, { panorama: { url: data.outputs?.[0] ?? '', source, nodeId: id } })
  return id
}

async function toInput(url: string): Promise<string> {
  const name = new URL(url, location.origin).searchParams.get('filename') ?? 'panorama.png'
  return uploadFile(await (await fetch(mediaSrc(url))).blob(), name)
}

async function generate(nodeId: string, reference: string) {
  try {
    const input = await toInput(await generatePanorama(await toInput(reference)))
    attach(nodeId, { outputs: [input], name: t('d3i.pano.aiName') }, 'image_to_panorama')
  } catch (e) {
    useDirector.getState().notify(e instanceof Error ? e.message : String(e))
  }
}

async function upload() {
  const file = await chooseFile('image/*')
  if (!file) return
  uploading.value = true
  try {
    picked.value = await uploadFile(file, file.name)
  } finally {
    uploading.value = false
  }
}

async function apply(url: string) {
  const { nodeId, notify } = useDirector.getState()
  if (!nodeId) return
  const generating = ai.value
  open.value = null
  if (generating) {
    notify(t('d3i.pano.generating'))
    return generate(nodeId, url)
  }
  attach(nodeId, { outputs: [await toInput(url)], name: t('d3i.pano.historyName') }, 'generation_history')
  notify(t('d3.panoramaConnected'))
}

function choose(url: string) {
  if (ai.value) picked.value = url
  else if (url) void apply(url)
}

function down(e: PointerEvent) {
  if (e.target === e.currentTarget) open.value = null
}
</script>
