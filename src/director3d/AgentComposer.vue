<template>
  <div :class="['d3t-composer-wrap', { 'is-open': expanded }]">
    <AgentHistory v-if="showHistory" :rows="rows" :on-close="() => (history = false)" />
    <button v-if="strip" class="d3t-strip" @click="history = rows.length > 0">
      <ComposerStatus :done="done" :running="running" :rows="rows" /><IconChevronRight :size="14" />
    </button>
    <div class="d3t-composer" @focusin="onExpand">
      <button v-if="!expanded && (running || done)" class="d3t-composer-busy" @click="openHistory">
        <ComposerStatus :done="done" :running="running" :rows="rows" />
      </button>
      <template v-else>
        <span v-for="r in refs" :key="r.src" class="d3t-composer-ref">
          <img :src="mediaSrc(r.src)" :alt="r.name">
          <button :aria-label="t('d3t.removeRef')" @click="refs = []"><IconClose :size="10" /></button>
        </span>
        <button v-if="!refs.length" class="d3t-composer-add" :disabled="running" :aria-label="t('d3t.addRef')" @click="attach"><IconPlus :size="16" /></button>
        <input v-model="text" :disabled="running" :placeholder="t(rows.length ? 'd3t.composerMore' : 'd3t.composerEmpty')" @keydown="key">
      </template>
      <button
        :class="['d3t-composer-send', { 'is-running': running }]"
        :disabled="running || !text.trim() || sending"
        :aria-label="t(running ? 'd3t.generating' : 'd3t.send')"
        :title="t(running ? 'd3t.generating' : 'd3t.send')"
        @click="submit"
      >
        <IconStop v-if="running" :size="10" />
        <span v-else-if="sending" class="cr-spinner cr-spinner-sm" />
        <IconArrowUp v-else :size="16" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useIntervalFn, useTimeoutFn } from '@vueuse/core'
import { computed, ref, watch } from 'vue'

import AgentHistory from '@/director3d/AgentHistory.vue'
import { coverShot, saveCover } from '@/director3d/canvas'
import { isRunning, refresh, sendMessage, useComposer, type Ref, type Row } from '@/director3d/composer'
import ComposerStatus from '@/director3d/ComposerStatus.vue'
import { pickFiles } from '@/director3d/host/files'
import { t } from '@/director3d/host/i18n'
import { IconArrowUp, IconChevronRight, IconClose, IconPlus, IconStop } from '@/director3d/host/icons'
import { attempt } from '@/director3d/host/toast'
import { useDirector } from '@/director3d/store'
import '@/director3d/styles/director3d.css'
import { mediaSrc } from '@/utils/mediaSrc'

const props = defineProps<{ expanded: boolean; onExpand: () => void }>()

const DONE_MS = 5000
const POLL_MS = 1500
const NONE: Row[] = []

const nodeId = useDirector((s) => s.nodeId)
const sessions = useComposer()
const rows = computed(() => (nodeId.value ? sessions.value[nodeId.value]?.rows ?? NONE : NONE))
const running = computed(() => isRunning(rows.value))
const text = ref('')
const refs = ref<Ref[]>([])
const sending = ref(false)
const history = ref(false)
const done = ref(false)

const showHistory = computed(() => props.expanded && history.value && rows.value.length > 0)
const strip = computed(() => props.expanded && !showHistory.value && (done.value || running.value || rows.value.length > 0))

const { start: hideDone } = useTimeoutFn(() => { done.value = false }, DONE_MS, { immediate: false })
const poll = useIntervalFn(() => { if (nodeId.value) void refresh(nodeId.value) }, POLL_MS, { immediate: false })

function saveShot() {
  const { engine, composition: c, nodeId: id, activeCamera } = useDirector.getState()
  if (!engine || !c?.cameras.length || !id) return
  const shot = coverShot(engine, id, c, (c.cameras.find((e) => e.id === activeCamera) ?? c.cameras[0]).id)
  if (shot) attempt(shot.then((blob) => saveCover(id, c, blob)))
}

watch(running, (now, before) => {
  if (now) return poll.resume()
  poll.pause()
  if (!before) return
  saveShot()
  done.value = true
  hideDone()
}, { immediate: true })

watch(() => props.expanded, (open) => { if (!open) history.value = false })

function openHistory() {
  props.onExpand()
  history.value = true
}

async function attach() {
  const picked = await pickFiles('image/*', false)
  refs.value = picked.map((p) => ({ src: p.url, name: p.name }))
}

async function submit() {
  const id = nodeId.value
  if (!id || !text.value.trim() || sending.value || running.value) return
  sending.value = true
  try {
    await sendMessage(id, text.value.trim(), refs.value)
    text.value = ''
    refs.value = []
  } catch (e) {
    useDirector.getState().notify(e instanceof Error ? e.message : String(e))
  } finally {
    sending.value = false
  }
}

function key(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.isComposing) void submit()
}
</script>
