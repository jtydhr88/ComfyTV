<template>
  <button ref="anchor" :class="['d3-list-item', { 'is-on': open }]" @click="open = !open">
    <IconPersonSmall :size="16" /><span>{{ t('d3.crowd', rows, cols) }}</span><IconChevronRight />
  </button>
  <Popover :anchor="anchor" :open="open" placement="bottom" class="d3-menu d3-crowd" @close="open = false">
    <div class="d3-crowd-head"><b>{{ t('d3.crowdTitle') }}</b><span>{{ t('d3.crowdTotal', rows * cols) }}</span></div>
    <label>{{ t('d3.crowdRows') }}<NumberBox :value="rows" :digits="0" @change="(n: number) => rows = clamp(Math.round(n), 1, 10)" /></label>
    <label>{{ t('d3.crowdCols') }}<NumberBox :value="cols" :digits="0" @change="(n: number) => cols = clamp(Math.round(n), 1, 10)" /></label>
    <label>{{ t('d3.crowdSpacing') }}<NumberBox :value="spacing" :digits="1" @change="(n: number) => spacing = clamp(Math.round(n * 10) / 10, 0.1, 10)" /></label>
    <div class="d3-crowd-foot">
      <button @click="open = false">{{ t('d3.cancel') }}</button>
      <button class="d3-primary" @click="add">{{ t('d3.add') }}</button>
    </div>
  </Popover>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconChevronRight } from '@/director3d/host/icons'
import Popover from '@/director3d/host/Popover.vue'
import { addCrowdHere } from '@/director3d/edit'
import { IconPersonSmall } from '@/director3d/icons'
import { NumberBox } from '@/director3d/panels/fields'

const anchor = ref<HTMLButtonElement | null>(null)
const open = ref(false)
const rows = ref(3)
const cols = ref(3)
const spacing = ref(1.2)
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function add() {
  addCrowdHere(rows.value, cols.value, spacing.value)
  open.value = false
}
</script>
