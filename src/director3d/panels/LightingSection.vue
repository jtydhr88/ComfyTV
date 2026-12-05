<template>
  <div class="d3-section">
    <div class="d3-section-title">
      {{ t('d3.lighting') }}
      <button class="d3-link" @click="onChange(DEFAULT_LIGHTING, false)">{{ t('d3.reset') }}</button>
    </div>
    <Field :label="t('d3.keyLight')">
      <SliderRow :value="l.key" :min="0" :max="4" :step="0.05" :digits="2" wide @change="(key: number, tr: boolean) => set({ key }, tr)" />
    </Field>
    <Field :label="t('d3.keyColor')">
      <div class="d3-color">
        <input type="color" :value="l.keyColor" @input="set({ keyColor: read($event) }, true)" @blur="set({ keyColor: read($event) })">
        <input class="d3-text" readonly :value="l.keyColor.toUpperCase()">
      </div>
    </Field>
    <Field :label="t('d3.keyAzimuth')">
      <SliderRow :value="l.keyAzimuth" :min="0" :max="360" suffix="°" wide @change="(keyAzimuth: number, tr: boolean) => set({ keyAzimuth }, tr)" />
    </Field>
    <Field :label="t('d3.keyElevation')">
      <SliderRow :value="l.keyElevation" :min="5" :max="90" suffix="°" wide @change="(keyElevation: number, tr: boolean) => set({ keyElevation }, tr)" />
    </Field>
    <Field :label="t('d3.fillLight')">
      <SliderRow :value="l.fill" :min="0" :max="3" :step="0.05" :digits="2" wide @change="(fill: number, tr: boolean) => set({ fill }, tr)" />
    </Field>
    <Field :label="t('d3.ambientLight')">
      <SliderRow :value="l.ambient" :min="0" :max="2" :step="0.05" :digits="2" wide @change="(ambient: number, tr: boolean) => set({ ambient }, tr)" />
    </Field>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { DEFAULT_LIGHTING } from '@/director3d/lighting'
import type { Lighting } from '@/director3d/model'
import { Field, SliderRow } from '@/director3d/panels/fields'

const props = defineProps<{ value?: Lighting; onChange: (l: Lighting, transient: boolean) => void }>()

const l = computed(() => props.value ?? DEFAULT_LIGHTING)
const read = (e: Event) => (e.target as HTMLInputElement).value
const set = (patch: Partial<Lighting>, transient = false) => props.onChange({ ...l.value, ...patch }, transient)
</script>
