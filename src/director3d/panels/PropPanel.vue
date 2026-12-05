<template>
  <div class="d3-props">
    <Field :label="t('d3.name')"><TextField :value="prop.label" @change="(label: string) => patchEntity(entityRef, { label })" /></Field>
    <TransformFields :entity="prop" kind="prop" />
    <ColorField v-if="!prop.modelUrl" kind="prop" :value="prop.color ?? '#d7e7ff'" />
    <Field v-if="isLight(prop.assetId)" :label="t('d3.lightIntensity')">
      <SliderRow :value="prop.intensity ?? 5" :min="0" :max="20" :step="0.5" :digits="1" wide @change="(intensity: number, transient: boolean) => patchSelected<Prop>('prop', () => ({ intensity }), transient)" />
    </Field>
    <Field v-if="prop.assetId === 'light_spot'" :label="t('d3.spotAngle')">
      <SliderRow :value="prop.spotAngle ?? 35" :min="5" :max="80" suffix="°" wide @change="(spotAngle: number, transient: boolean) => patchSelected<Prop>('prop', () => ({ spotAngle }), transient)" />
    </Field>
    <Field v-if="prop.assetId === 'image_board'" :label="t('d3.imageUrl')"><TextField :value="prop.imageUrl ?? ''" @change="(imageUrl: string) => patchEntity(entityRef, { imageUrl })" /></Field>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { patchEntity, patchSelected } from '@/director3d/edit'
import { isLight } from '@/director3d/lighting'
import type { EntityRef, Prop } from '@/director3d/model'
import ColorField from '@/director3d/panels/ColorField.vue'
import { Field, SliderRow, TextField } from '@/director3d/panels/fields'
import TransformFields from '@/director3d/panels/TransformFields.vue'

const props = defineProps<{ prop: Prop }>()

const entityRef = computed<EntityRef>(() => ({ kind: 'prop', id: props.prop.id }))
</script>
