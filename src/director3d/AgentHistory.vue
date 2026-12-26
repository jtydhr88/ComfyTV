<template>
  <section class="d3t-history" :aria-label="t('d3t.history')">
    <button class="d3t-history-head" @click="onClose"><span>{{ t('d3t.history') }}</span><IconChevron :size="14" /></button>
    <div ref="list" class="d3t-history-list">
      <template v-for="m in rows" :key="m.id">
        <div v-if="m.role === 'user'" class="cr-msg-user">
          <div v-if="m.content.attachments?.length" class="cr-msg-media">
            <img v-for="a in m.content.attachments" :key="a" :src="mediaSrc(m.content.attachment_previews?.[a])">
          </div>
          <div v-if="m.content.text" class="cr-bubble">{{ m.content.text }}</div>
        </div>
        <div v-else class="cr-msg-bot">
          <template v-for="(b, i) in m.content.blocks ?? []" :key="i">
            <div v-if="b.type === 'tool_call'" :class="['cr-step', { 'is-error': b.status === 'error' }]">
              <button>
                <span v-if="b.status === 'running'" class="cr-spinner cr-spinner-xs" />
                <span v-else class="cr-step-dot" />
                <b>{{ stepLabel(b) }}</b>
                <span v-if="state(b)" class="cr-step-state">{{ state(b) }}</span>
              </button>
            </div>
            <div v-else-if="b.type === 'text'" class="d3t-reply">{{ b.text }}</div>
            <div v-else-if="b.type === 'notice'" class="cr-notice">{{ b.text }}</div>
          </template>
          <div v-if="m.status === 'streaming'" class="cr-thinking"><span class="cr-spinner cr-spinner-sm" />{{ t(working(m) ? 'bot.working' : 'pask.thinking') }}</div>
          <div v-if="m.status === 'error'" class="cr-notice">{{ t('pask.interrupted') }}</div>
          <div v-if="m.status === 'interrupted'" class="cr-msg-stopped">{{ t('bot.stopped') }}</div>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

import { stepLabel, type Row, type ToolCall } from '@/director3d/composer'
import { t } from '@/director3d/host/i18n'
import { IconChevron } from '@/director3d/host/icons'
import '@/director3d/styles/d3agent.css'
import { mediaSrc } from '@/utils/mediaSrc'

const props = defineProps<{ rows: Row[]; onClose: () => void }>()

const MIN_DURATION_MS = 100

const list = ref<HTMLDivElement | null>(null)

const state = (b: ToolCall) => (b.status === 'running' ? t('bot.running') : b.status === 'error' ? t('bot.failed') : (b.duration_ms ?? 0) >= MIN_DURATION_MS ? `${(b.duration_ms! / 1000).toFixed(1)}s` : '')

const working = (m: Row) => !!m.content.blocks?.some((b) => b.type === 'tool_call' && b.status === 'running')

watch(() => props.rows, () => void nextTick(() => list.value?.scrollTo({ top: list.value.scrollHeight })), { immediate: true })
</script>
