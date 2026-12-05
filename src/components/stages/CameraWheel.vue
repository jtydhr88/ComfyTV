<template>
  <div class="ctv:flex ctv:flex-col ctv:items-center ctv:gap-1.5 ctv:min-w-0" @wheel.prevent="step($event.deltaY > 0 ? 1 : -1)">
    <button type="button" tabindex="-1" :class="GHOST" @click="step(-1)">{{ short(near(-1)) }}</button>
    <div
      role="spinbutton"
      tabindex="0"
      :aria-label="label"
      :aria-valuetext="current.label"
      :class="[CARD, model ? 'ctv:border-primary-background ctv:bg-primary-background/15' : 'ctv:border-transparent ctv:bg-secondary-background']"
      @keydown.up.prevent="step(-1)"
      @keydown.down.prevent="step(1)"
    >
      <span class="ctv:text-xs ctv:text-muted-foreground">{{ label }}</span>
      <b class="ctv:text-sm ctv:leading-tight ctv:text-center ctv:break-words">{{ short(current) }}</b>
    </div>
    <button type="button" tabindex="-1" :class="GHOST" @click="step(1)">{{ short(near(1)) }}</button>
    <span class="ctv:min-h-8 ctv:text-xs ctv:leading-snug ctv:text-center ctv:text-muted-foreground">{{ note(current) }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Option { label: string; value: string }

const props = defineProps<{
  label: string
  options: Option[]
}>()

const model = defineModel<string>({ required: true })

const at = computed(() => Math.max(0, props.options.findIndex(o => o.value === model.value)))
const current = computed(() => props.options[at.value])

function near(d: number): Option {
  const n = props.options.length
  return props.options[(at.value + d + n) % n]
}

function step(d: number): void {
  model.value = near(d).value
}

const short = (o: Option) => o.label.replace(/\s*\(.*\)$/, '')
const note = (o: Option) => /\((.*)\)$/.exec(o.label)?.[1] ?? ''

const GHOST = 'ctv:w-full ctv:h-9 ctv:px-1 ctv:cursor-pointer ctv:border-none ctv:bg-transparent ctv:[font-family:inherit]'
  + ' ctv:text-xs ctv:leading-tight ctv:text-muted-foreground/60 ctv:hover:text-base-foreground ctv:transition-colors'
  + ' ctv:overflow-hidden ctv:text-ellipsis'
const CARD = 'ctv:flex ctv:flex-col ctv:items-center ctv:justify-center ctv:gap-1.5 ctv:w-full ctv:h-24 ctv:box-border ctv:p-2'
  + ' ctv:rounded-lg ctv:border ctv:text-base-foreground ctv:focus-visible:outline-none ctv:focus:border-base-foreground'
</script>
