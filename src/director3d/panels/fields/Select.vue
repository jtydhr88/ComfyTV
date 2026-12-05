<template>
  <button ref="anchor" type="button" class="d3-select" @click="open = !open">
    <span>{{ current?.label ?? '' }}</span><IconChevron :size="12" />
  </button>
  <Popover :anchor="anchor" :open="open" placement="bottom" class="d3-menu" @close="open = false">
    <button v-for="o in options" :key="o.value" class="cr-menu-item" @click="pick(o.value)">
      <span>{{ o.label }}</span><IconCheck v-if="o.value === value" :size="14" />
    </button>
  </Popover>
</template>

<script setup lang="ts" generic="T extends string">
import { computed, ref } from 'vue'

import { IconCheck, IconChevron } from '@/director3d/host/icons'
import Popover from '@/director3d/host/Popover.vue'

const props = defineProps<{ value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }>()

const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)
const current = computed(() => props.options.find((o) => o.value === props.value))

function pick(v: T) {
  props.onChange(v)
  open.value = false
}
</script>
