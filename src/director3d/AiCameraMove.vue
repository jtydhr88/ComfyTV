<template>
  <button ref="anchor" class="d3t-wide d3m-ai-btn" :disabled="disabled" @click="open = !open">
    <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M10 2.5l1.8 4.7 4.7 1.8-4.7 1.8L10 15.5l-1.8-4.7L3.5 9l4.7-1.8zM15.5 13.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z" />
    </svg>
    {{ t('d3m.ai.button') }}
  </button>
  <Popover :anchor="anchor" :open="open" placement="bottom" class="d3-menu d3m-ai" @close="close">
    <b>{{ t('d3m.ai.title') }}</b>
    <p>{{ t('d3m.ai.desc') }}</p>
    <label>{{ t('d3m.ai.prompt') }}</label>
    <textarea v-model="prompt" :placeholder="t('d3m.ai.placeholder')" rows="4" @keydown.stop />
    <ul>
      <li>{{ t('d3m.ai.reference') }}</li>
      <li>{{ t('d3m.ai.preset') }}</li>
    </ul>
    <button class="d3-primary" :disabled="busy || !prompt.trim()" @click="run">
      <template v-if="busy"><span class="cr-spinner cr-spinner-sm" />{{ t('d3m.ai.generating') }}</template>
      <template v-else>{{ t('d3m.ai.generate') }}</template>
    </button>
  </Popover>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import Popover from '@/director3d/host/Popover.vue'
import { aiCameraMove } from '@/director3d/aiCamera'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'

defineProps<{ disabled: boolean }>()

const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)
const prompt = ref('')
const busy = ref(false)

function close() {
  if (!busy.value) open.value = false
}

async function run() {
  const { notify } = useDirector.getState()
  busy.value = true
  try {
    await aiCameraMove(prompt.value.trim(), t('d3t.mainCamera'))
    notify(t('d3m.ai.success'))
    useTimeline.getState().set({ open: true })
    open.value = false
  } catch (e) {
    notify(e instanceof Error && e.message === t('d3m.ai.sceneChanged') ? e.message : t('d3m.ai.failed'))
  } finally {
    busy.value = false
  }
}
</script>
