<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '@agent/components/ui/button/Button.vue'
import { subagentsOn } from '@agent/comfytv/subagents'
import { buildTooltipConfig } from '@agent/composables/useTooltipConfig'

const { t } = useI18n()
const label = computed(() => `${t('agentBar.subagents')}: ${t('agentBar.subagentsHint')}`)
</script>

<template>
  <Button
    v-tooltip.top="buildTooltipConfig(label)"
    variant="muted-textonly"
    size="icon"
    :class="subagentsOn && 'ctv:text-primary-background'"
    :aria-label="label"
    :aria-pressed="subagentsOn"
    @click="subagentsOn = !subagentsOn"
  >
    <span class="ctv:icon-[lucide--users] ctv:size-4" />
  </Button>
</template>
