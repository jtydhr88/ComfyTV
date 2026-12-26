<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '../components/ui/button/Button.vue'
import type { ToolAsk } from './toolAsk'

const { askId, ask, answering = false } = defineProps<{
  askId: string
  ask: ToolAsk
  answering?: boolean
}>()
const emit = defineEmits<{
  answer: [askId: string, selection: string]
}>()

const { t, te, locale } = useI18n()

const LAST = ['deny', 'always', 'chat', 'once', 'save']
const LISTS = ['steps', 'documents', 'packages'] as const

const saving = computed(() => ask.kind === 'app_save_op')
const what = computed(() => ask.intent || (ask.title?.[locale.value] ?? ask.title?.en ?? ''))
const lead = computed(() => {
  if (ask.kind === 'app_access') return t('bot.toolAsk.access', { app: ask.app })
  if (saving.value) return t('bot.toolAsk.saveOp', { app: ask.app, title: what.value })
  const key = `bot.toolAsk.effect.${ask.effect}`
  return te(key) ? t(key, { app: ask.app, what: what.value }) : ask.prompt
})
const lists = computed(() => LISTS.filter((key) => ask.target?.[key]))
const buttons = computed(() =>
  [...ask.options]
    .sort((a, b) => LAST.indexOf(a.id) - LAST.indexOf(b.id))
    .map(({ id, label }) => {
      const key = `bot.toolAsk.options.${saving.value && id === 'deny' ? 'dontSave' : id}`
      return { id, label: te(key) ? t(key) : label }
    })
)
</script>

<template>
  <div
    class="ctv:flex ctv:w-full ctv:flex-col ctv:gap-2 ctv:overflow-hidden ctv:rounded-lg ctv:border ctv:border-component-node-border ctv:bg-secondary-background ctv:p-4 ctv:shadow-interface"
    data-testid="tool-ask"
  >
    <p class="ctv:m-0 ctv:text-sm/5 ctv:font-medium ctv:text-base-foreground">{{ lead }}</p>
    <p v-if="ask.kind === 'app_access'" class="ctv:m-0 ctv:text-sm/5 ctv:text-muted-foreground">
      {{ t('bot.toolAsk.accessDetail', { app: ask.app }) }}
    </p>
    <template v-if="saving">
      <p class="ctv:m-0 ctv:font-mono ctv:text-xs ctv:text-muted-foreground">{{ ask.name }}</p>
      <p v-if="ask.replaces" class="ctv:m-0 ctv:text-sm/5 ctv:text-warning-background">{{ t('bot.toolAsk.replaces') }}</p>
      <p v-if="ask.description" class="ctv:m-0 ctv:whitespace-pre-wrap ctv:text-sm/5 ctv:text-muted-foreground">{{ ask.description }}</p>
      <p v-if="ask.params?.length" class="ctv:m-0 ctv:text-sm/5 ctv:text-muted-foreground">
        {{ t('bot.toolAsk.params', { names: ask.params.join(', ') }) }}
      </p>
    </template>
    <div v-if="ask.target" class="ctv:flex ctv:flex-col ctv:gap-1 ctv:text-sm/5" data-testid="tool-ask-target">
      <p v-if="ask.target.name" class="ctv:m-0 ctv:font-medium ctv:text-base-foreground">{{ ask.target.name }}</p>
      <p v-if="ask.target.path" class="ctv:m-0 ctv:wrap-anywhere ctv:text-xs ctv:text-muted-foreground">{{ ask.target.path }}</p>
      <p v-if="ask.target.unsaved" class="ctv:m-0 ctv:text-warning-background">{{ t('bot.toolAsk.target.unsaved') }}</p>
      <p v-if="ask.target.writes" class="ctv:m-0 ctv:wrap-anywhere ctv:text-muted-foreground">
        {{ t('bot.toolAsk.target.writes', { file: ask.target.writes }) }}
      </p>
      <div v-for="key in lists" :key="key">
        <p class="ctv:m-0 ctv:text-muted-foreground">{{ t(`bot.toolAsk.target.${key}`) }}</p>
        <p v-if="!ask.target[key]?.length" class="ctv:m-0 ctv:text-muted-foreground">{{ t('bot.toolAsk.target.none') }}</p>
        <p v-for="(item, i) in ask.target[key]" :key="i" class="ctv:m-0 ctv:wrap-anywhere ctv:text-base-foreground">{{ item }}</p>
      </div>
    </div>
    <p
      v-if="ask.detail"
      class="ctv:m-0 ctv:whitespace-pre-wrap ctv:wrap-anywhere ctv:text-xs ctv:text-muted-foreground"
      data-testid="tool-ask-detail"
    >{{ ask.detail }}</p>
    <pre
      v-if="ask.code"
      class="ctv:m-0 ctv:max-h-72 ctv:overflow-auto ctv:whitespace-pre-wrap ctv:wrap-anywhere ctv:rounded-md ctv:bg-base-background ctv:p-2 ctv:font-mono ctv:text-xs ctv:text-base-foreground"
      data-testid="tool-ask-code"
    >{{ ask.code }}</pre>
    <p v-if="ask.each_time" class="ctv:m-0 ctv:text-xs ctv:text-muted-foreground">{{ t('bot.toolAsk.everyTime') }}</p>
    <div class="ctv:flex ctv:w-full ctv:flex-wrap ctv:justify-end ctv:gap-2">
      <Button
        v-for="(button, i) in buttons"
        :key="button.id"
        :variant="i === buttons.length - 1 ? 'primary' : 'secondary'"
        size="sm"
        :disabled="answering"
        :aria-busy="answering || undefined"
        @click="emit('answer', askId, button.id)"
      >
        {{ button.label }}
      </Button>
    </div>
  </div>
</template>
