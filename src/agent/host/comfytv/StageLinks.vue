<script setup lang="ts">
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '../components/ui/button/Button.vue'
import { showStage } from './stageLinks'
import type { StageLink } from './stageLinks'

defineProps<{ stages: StageLink[] }>()

const { t } = useI18n()
const gone = ref<string[]>([])

async function open(uid: string): Promise<void> {
  if (!(await showStage(uid))) gone.value = [...gone.value, uid]
}
</script>

<template>
  <div role="group" class="ctv:flex ctv:flex-wrap ctv:gap-1" data-testid="stage-links">
    <Button
      v-for="stage in stages"
      :key="stage.uid"
      type="button"
      variant="outline"
      size="sm"
      class="ctv:max-w-full ctv:min-w-0"
      :disabled="gone.includes(stage.uid)"
      :title="gone.includes(stage.uid) ? t('bot.stageGone') : t('bot.showStage')"
      @click="open(stage.uid)"
    >
      <span class="ctv:icon-[lucide--locate] ctv:size-3.5 ctv:shrink-0" />
      <span class="ctv:min-w-0 ctv:truncate">{{ stage.title }}</span>
    </Button>
  </div>
</template>
