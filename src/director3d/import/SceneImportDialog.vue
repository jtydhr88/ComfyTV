<template>
  <Teleport :to="portalTarget()">
    <div class="cr-dialog-mask cr-d3i-mask d3-scope" @pointerdown="down" @keydown="key">
      <div ref="dialog" class="cr-d3i" role="dialog" :aria-label="t('d3i.title')" tabindex="-1">
        <header>
          <b>{{ t('d3i.title') }}</b>
          <button class="cr-d3i-close" :title="t('d3i.close')" @click="onClose"><IconClose :size="14" /></button>
        </header>
        <div class="cr-d3i-body">
          <nav class="cr-d3i-tabs">
            <button v-for="id in TABS" :key="id" :class="{ 'is-active': tab === id }" :disabled="busy" @click="pickTab(id)">{{ t(`d3i.tab.${id}`) }}</button>
          </nav>
          <button
            v-if="tab === 'local'"
            :class="['cr-d3i-drop', { 'has-image': local, 'is-over': over }]"
            :disabled="busy || uploading"
            @click="chooseImage"
            @dragover.prevent="over = true"
            @dragleave="over = false"
            @drop.prevent="drop"
          >
            <span v-if="uploading" class="cr-spinner cr-spinner-sm" />
            <template v-else-if="local">
              <img :src="mediaSrc(local)" alt="" draggable="false">
              <span v-if="!busy" class="cr-d3i-reupload">{{ t('d3i.reupload') }}</span>
            </template>
            <template v-else>
              <span class="cr-d3i-drop-title"><u>{{ t('d3i.clickUpload') }}</u> {{ t('d3i.or') }} {{ t('d3i.dragUpload') }}</span>
              <span class="cr-d3i-drop-hint">{{ t('d3i.uploadHint') }}</span>
            </template>
          </button>
          <div v-if="tab === 'history'" class="cr-d3i-box"><HistoryGrid :picked="history" @pick="(url: string) => (history = url)" /></div>
          <div v-if="tab === 'json'" class="cr-d3i-box cr-d3i-json">
            <div class="cr-d3i-json-head">
              <span>{{ t('d3i.jsonHint') }}</span>
              <button class="cr-d3i-small" :disabled="busy" @click="chooseJson">{{ t('d3i.chooseFile') }}</button>
            </div>
            <textarea v-model="json" :disabled="busy" spellcheck="false" :placeholder="t('d3i.jsonPlaceholder')" />
          </div>
          <div class="cr-d3i-modes">
            <span>{{ t('d3i.modeLabel') }}</span>
            <div>
              <button v-for="m in MODES" :key="m" :class="{ 'is-on': mode === m }" @click="mode = m">
                <span :class="['cr-d3i-radio', { 'is-on': mode === m }]"><i v-if="mode === m" /></span>
                <span><b>{{ t(`d3i.${m}.title`) }}</b><small :title="t(`d3i.${m}.desc`)">{{ t(`d3i.${m}.desc`) }}</small></span>
              </button>
            </div>
            <button v-if="tab !== 'json'" :class="['cr-d3i-people', { 'is-on': charactersOnly }]" :disabled="busy" @click="charactersOnly = !charactersOnly">
              <span :class="['cr-d3i-radio', { 'is-on': charactersOnly }]"><i v-if="charactersOnly" /></span>
              <b>{{ t('d3i.charactersOnly') }}</b>
              <small>{{ t('d3i.charactersOnlyDesc') }}</small>
            </button>
          </div>
          <div v-if="shownError" class="cr-d3i-error">{{ shownError }}</div>
        </div>
        <footer>
          <span>{{ t(tab === 'json' ? 'd3i.jsonCloseHint' : people ? 'd3i.peopleCloseHint' : 'd3i.sceneCloseHint') }}</span>
          <button class="cr-d3i-go" :disabled="!ready" @click="submit">
            <template v-if="busy"><span class="cr-spinner cr-spinner-sm" />{{ t('d3i.analyzing') }}</template>
            <template v-else>{{ t(tab === 'json' ? 'd3i.importJson' : people ? 'd3i.makeMeshes' : 'd3i.makeLayout') }}</template>
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

import { uploadFile } from '@/director3d/host/api'
import { chooseFile } from '@/director3d/host/files'
import { t } from '@/director3d/host/i18n'
import { IconClose } from '@/director3d/host/icons'
import { portalTarget } from '@/director3d/host/popover'
import HistoryGrid from '@/director3d/import/HistoryGrid.vue'
import type { ImportMode } from '@/director3d/import/parse'
import { importScene, useSceneImport } from '@/director3d/import/run'
import '@/director3d/styles/d3import.css'
import { mediaSrc } from '@/utils/mediaSrc'

type Tab = 'local' | 'history' | 'json'

const props = defineProps<{ nodeId: string; onClose: () => void }>()

const TABS: Tab[] = ['local', 'history', 'json']
const MODES: ImportMode[] = ['insert', 'replace']

const state = useSceneImport((s) => s[props.nodeId])
const tab = ref<Tab>('local')
const local = ref('')
const history = ref('')
const json = ref('')
const mode = ref<ImportMode>('insert')
const charactersOnly = ref(false)
const uploading = ref(false)
const error = ref('')
const over = ref(false)
const dialog = ref<HTMLDivElement | null>(null)

const busy = computed(() => !!state.value?.busy)
const image = computed(() => (tab.value === 'local' ? local.value : tab.value === 'history' ? history.value : ''))
const people = computed(() => tab.value !== 'json' && charactersOnly.value)
const ready = computed(() => !busy.value && !uploading.value && (tab.value === 'json' ? !!json.value.trim() : !!image.value))
const shownError = computed(() => error.value || state.value?.error || state.value?.warning)

onMounted(() => dialog.value?.focus())

function pickTab(id: Tab) {
  tab.value = id
  error.value = ''
}

async function upload(file: File | null | undefined) {
  if (!file || !file.type.startsWith('image/')) return
  uploading.value = true
  error.value = ''
  try {
    local.value = await uploadFile(file, file.name)
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    uploading.value = false
  }
}

const chooseImage = async () => upload(await chooseFile('image/*'))

function drop(e: DragEvent) {
  over.value = false
  void upload(e.dataTransfer?.files?.[0])
}

async function chooseJson() {
  const file = await chooseFile('.json,application/json,text/json,text/plain')
  if (!file) return
  try {
    json.value = await file.text()
  } catch {
    error.value = t('d3i.jsonReadFailed')
  }
}

function submit() {
  if (!ready.value) return
  error.value = ''
  const source = tab.value === 'json' ? { kind: 'json' as const, text: json.value } : { kind: 'image' as const, url: image.value, charactersOnly: charactersOnly.value }
  void importScene(props.nodeId, source, mode.value).then((ok) => { if (ok) props.onClose() })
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
