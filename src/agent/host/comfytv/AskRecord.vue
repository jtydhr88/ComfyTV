<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import type { AskRecordPart } from '../../native/services/agent/agentMessageParts'

const { part } = defineProps<{ part: AskRecordPart }>()

const { t } = useI18n()
const outcome = computed(() =>
  part.status === 'expired' ? t('bot.askExpired') : part.status === 'cancelled' ? t('bot.askCancelled') : part.answer
)
</script>

<template>
  <div
    class="ctv:flex ctv:flex-col ctv:gap-0.5 ctv:rounded-lg ctv:border ctv:border-component-node-border ctv:px-3 ctv:py-2 ctv:text-sm/5 ctv:wrap-anywhere"
    data-testid="ask-record"
  >
    <span class="ctv:whitespace-pre-wrap ctv:text-muted-foreground">{{ part.prompt }}</span>
    <span class="ctv:text-base-foreground">{{ outcome }}</span>
  </div>
</template>
