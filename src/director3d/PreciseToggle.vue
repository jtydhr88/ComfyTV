<template>
  <label class="d3-precise" :title="t('d3g.preciseHint')">
    <input type="checkbox" :checked="precise" @change="setPrecise(($event.target as HTMLInputElement).checked)">
    {{ t('d3g.precise') }}
  </label>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import { setPrecise, usePrecise } from '@/director3d/precise'

const precise = usePrecise((s) => s.precise)
</script>
