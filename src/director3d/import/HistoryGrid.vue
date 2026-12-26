<template>
  <div v-if="picked" class="cr-d3i-preview">
    <img :src="mediaSrc(picked)" alt="" draggable="false">
    <button class="cr-d3i-change" @click="onPick('')">{{ t('d3i.changeImage') }}</button>
  </div>
  <div v-else-if="state === 'loading' && !entries.length" class="cr-d3i-empty"><span class="cr-spinner cr-spinner-sm" />{{ t('d3i.historyLoading') }}</div>
  <div v-else-if="state === 'error'" class="cr-d3i-empty">{{ t('d3i.historyFailed') }}<button class="cr-d3i-small" @click="load">{{ t('d3i.reload') }}</button></div>
  <div v-else-if="!entries.length" class="cr-d3i-empty">{{ t('d3i.noHistory') }}</div>
  <div v-else class="cr-d3i-history">
    <div v-for="d in days" :key="d">
      <h4>{{ d }}</h4>
      <div class="cr-d3i-grid">
        <button v-for="e in entries.filter((x) => day(x.created) === d)" :key="e.src" @click="onPick(e.src)"><img :src="mediaSrc(e.src)" :alt="e.name" loading="lazy" draggable="false"></button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

import { loadHistory, useHistory } from '@/director3d/host/history'
import { t } from '@/director3d/host/i18n'
import '@/director3d/styles/d3import.css'
import { mediaSrc } from '@/utils/mediaSrc'

defineProps<{ picked: string; onPick: (url: string) => void }>()

const day = (ms: number) => (ms ? new Date(ms).toLocaleDateString() : t('d3i.earlier'))

const all = useHistory((s) => s.entries)
const entries = computed(() => all.value.filter((e) => e.kind === 'image'))
const days = computed(() => [...new Set(entries.value.map((e) => day(e.created)))])
const state = ref<'loading' | 'ready' | 'error'>('loading')

function load() {
  state.value = 'loading'
  loadHistory().then(() => { state.value = 'ready' }, () => { state.value = 'error' })
}

load()
</script>
