<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

import Button from '../components/ui/button/Button.vue'
import Input from '../components/ui/input/Input.vue'
import type { AskReply, QuestionAsk } from './questionAsk'

const { askId, question, answering = false } = defineProps<{
  askId: string
  question: QuestionAsk
  answering?: boolean
}>()
const emit = defineEmits<{
  answer: [askId: string, reply: AskReply]
}>()

const { t } = useI18n()

const multi = computed(() => question.max > 1)
const selected = ref<string[]>(multi.value || !question.options.length ? [] : [question.options[0].id])
const otherText = ref('')
const ready = computed(
  () => !answering && (selected.value.length >= question.min || otherText.value.trim() !== '')
)

function pick(id: string): void {
  if (!multi.value) {
    selected.value = [id]
    otherText.value = ''
  } else if (selected.value.includes(id)) selected.value = selected.value.filter((other) => other !== id)
  else if (selected.value.length < question.max) selected.value = [...selected.value, id]
}

function onOther(value: string | number | undefined): void {
  otherText.value = String(value ?? '')
  if (!multi.value && otherText.value) selected.value = []
}

function submit(): void {
  if (ready.value) emit('answer', askId, { selected: selected.value, otherText: otherText.value.trim() })
}

function onEnter(event: KeyboardEvent): void {
  if (event.isComposing) return
  event.preventDefault()
  submit()
}
</script>

<template>
  <div
    class="ctv:flex ctv:w-full ctv:flex-col ctv:gap-2 ctv:overflow-hidden ctv:rounded-lg ctv:border ctv:border-component-node-border ctv:bg-secondary-background ctv:p-4 ctv:shadow-interface"
    data-testid="question-ask"
  >
    <p class="ctv:m-0 ctv:whitespace-pre-wrap ctv:wrap-anywhere ctv:text-sm/5 ctv:font-medium ctv:text-base-foreground">{{ question.prompt }}</p>
    <div v-if="question.options.length" class="ctv:flex ctv:flex-col ctv:gap-1" :role="multi ? 'group' : 'radiogroup'">
      <Button
        v-for="option in question.options"
        :key="option.id"
        type="button"
        variant="outline"
        size="unset"
        :role="multi ? 'checkbox' : 'radio'"
        :aria-checked="selected.includes(option.id)"
        :disabled="answering"
        class="ctv:h-auto ctv:w-full ctv:items-start ctv:justify-start ctv:gap-2 ctv:px-3 ctv:py-2 ctv:text-left ctv:whitespace-normal ctv:aria-checked:bg-secondary-background-selected"
        @click="pick(option.id)"
      >
        <span
          class="ctv:mt-0.5 ctv:size-4 ctv:shrink-0"
          :class="multi
            ? selected.includes(option.id) ? 'ctv:icon-[lucide--square-check]' : 'ctv:icon-[lucide--square]'
            : selected.includes(option.id) ? 'ctv:icon-[lucide--circle-dot]' : 'ctv:icon-[lucide--circle]'"
        />
        <span class="ctv:flex ctv:min-w-0 ctv:flex-1 ctv:flex-col ctv:gap-0.5 ctv:wrap-anywhere ctv:whitespace-normal">
          <span class="ctv:text-sm/5 ctv:text-base-foreground">{{ option.label }}</span>
          <span v-if="option.description" class="ctv:text-xs/4 ctv:font-normal ctv:text-muted-foreground">{{ option.description }}</span>
        </span>
      </Button>
    </div>
    <Input
      v-if="question.allowOther"
      :model-value="otherText"
      :placeholder="t('bot.askOtherPlaceholder')"
      :disabled="answering"
      class="ctv:h-8 ctv:bg-base-background ctv:px-3 ctv:py-1 ctv:ring-1 ctv:ring-component-node-border"
      @update:model-value="onOther"
      @keydown.enter="onEnter"
    />
    <div class="ctv:flex ctv:w-full ctv:justify-end">
      <Button variant="primary" size="sm" :disabled="!ready" :aria-busy="answering || undefined" @click="submit">
        {{ t('bot.askSubmit') }}
      </Button>
    </div>
  </div>
</template>
