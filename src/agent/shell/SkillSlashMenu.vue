<script setup lang="ts">
import { useI18n } from 'vue-i18n'

import type { Skill } from '@/api/schemas'
import { useSkillSlash } from '@/composables/functional/useSkillSlash'
import { builtinSkillText } from '@/utils/skillText'

const props = defineProps<{ draft: string }>()
const emit = defineEmits<{ pick: [name: string] }>()

const { t } = useI18n()
const { matches, active, onKeydown } = useSkillSlash(
  () => props.draft,
  (skill: Skill) => emit('pick', skill.name),
)

defineExpose({ onKeydown })
</script>

<template>
  <div
    v-if="matches.length"
    role="menu"
    :aria-label="t('agentBar.skills')"
    class="ctv:absolute ctv:inset-x-0 ctv:bottom-full ctv:z-1100 ctv:mb-1 ctv:max-h-64 ctv:overflow-y-auto ctv:rounded-lg ctv:border ctv:border-border-subtle ctv:bg-secondary-background ctv:p-1 ctv:font-inter ctv:shadow-md"
    @mousedown.prevent
  >
    <div class="ctv:flex ctv:h-6 ctv:items-center ctv:px-1.5 ctv:py-1 ctv:text-xs/4 ctv:text-muted-foreground">
      {{ t('agentBar.skills') }}
    </div>
    <div
      v-for="(skill, index) in matches"
      :key="skill.name"
      role="menuitem"
      :data-active="index === active"
      :class="[
        'ctv:flex ctv:h-7 ctv:w-full ctv:cursor-pointer ctv:items-center ctv:gap-2 ctv:rounded-lg ctv:px-1.5 ctv:py-1 ctv:text-xs ctv:text-base-foreground',
        index === active && 'ctv:bg-secondary-background-hover',
      ]"
      @mouseenter="active = index"
      @click="emit('pick', skill.name)"
    >
      <span class="ctv:shrink-0 ctv:font-mono">/{{ skill.name }}</span>
      <span class="ctv:min-w-0 ctv:flex-1 ctv:truncate ctv:text-muted-foreground">{{ builtinSkillText(skill, 'description') ?? (skill.display_name || skill.description) }}</span>
    </div>
  </div>
</template>
