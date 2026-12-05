<template>
  <div v-if="composition" class="d3-aspect">
    <div class="d3-aspect-grid">
      <button
        v-for="(ar, i) in ASPECTS"
        :key="i"
        :disabled="!composition.cameras.length"
        :class="['d3-aspect-tile', { 'is-on': composition.aspectRatio === ar }]"
        @click="commit({ ...scene(), aspectRatio: ar })"
      >
        <span class="d3-aspect-box"><i :style="box(ar)" /></span>
        <span>{{ ar === null ? t('d3.aspectAuto') : ASPECT_LABELS[i] }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import { commit } from '@/director3d/edit'
import { ASPECTS } from '@/director3d/model'
import { scene, useDirector } from '@/director3d/store'

const ASPECT_LABELS = ['auto', '21:9', '16:9', '4:3', '1:1', '3:4', '9:16']

const composition = useDirector((s) => s.composition)

function box(ar: number | null) {
  const [w, h] = ar === null ? [30, 22] : ar >= 1 ? [34, 34 / ar] : [34 * ar, 34]
  return { width: `${w}px`, height: `${h}px`, borderStyle: ar === null ? 'dashed' : 'solid' }
}
</script>
