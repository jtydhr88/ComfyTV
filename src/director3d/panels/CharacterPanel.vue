<template>
  <Tabs :value="tab === 'pose' || (tab === 'motion' && motion) ? tab : 'attrs'" :tabs="tabs" @change="(v: string) => openTab(character.id, v)" />
  <MotionTab v-if="tab === 'motion' && motion" :target-id="character.id" />
  <PoseTab v-else-if="tab === 'pose'" :character="character" />
  <div v-else class="d3-props">
    <div v-if="multi > 1" class="d3-hint">{{ t('d3.multiCharacters', multi) }}</div>
    <Field v-if="multi < 2" :label="t('d3.name')"><TextField :value="character.label" @change="(label: string) => patchEntity({ kind: 'character', id: character.id }, { label })" /></Field>
    <div v-if="space" class="d3-row-toggle">{{ t('d3.groundSnap') }}<Toggle :on="!!character.panoramaGroundSnapEnabled" @change="snap" /></div>
    <Field :label="t('d3.bodyType')">
      <Select :value="character.bodyType" :options="BODIES.map((b) => ({ value: b.id, label: t(`d3.body.${b.id}`) }))" @change="body" />
    </Field>
    <TransformFields :entity="character" kind="character" />
    <ColorField v-if="!character.modelUrl" kind="character" :value="character.color" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { patchEntity, patchSelected } from '@/director3d/edit'
import type { BodyType, Character } from '@/director3d/model'
import MotionTab from '@/director3d/MotionTab.vue'
import { openTab, useMotionTab } from '@/director3d/motionTabs'
import ColorField from '@/director3d/panels/ColorField.vue'
import { Field, Select, Tabs, TextField, Toggle } from '@/director3d/panels/fields'
import PoseTab from '@/director3d/panels/PoseTab.vue'
import TransformFields from '@/director3d/panels/TransformFields.vue'
import { BODIES, bodyPreset } from '@/director3d/presets'
import { useDirector } from '@/director3d/store'

const props = defineProps<{ character: Character; multi: number }>()

const tab = useDirector((s) => s.tab)
const space = useDirector((s) => !!s.composition?.environment.space)
const motion = useMotionTab()

const tabs = computed(() => [{ id: 'attrs', label: t('d3.tabAttrs') }, { id: 'pose', label: t('d3.tabPose') }, ...(motion.value ? [{ id: 'motion', label: t('d3t.tabMotion') }] : [])])

function snap(on: boolean) {
  const { character } = props
  const p = character.position
  const y = on && props.multi < 2 ? useDirector.getState().engine?.groundAt(p.x, p.z, p.y) : null
  if (typeof y !== 'number') return patchSelected<Character>('character', () => ({ panoramaGroundSnapEnabled: on }))
  patchEntity<Character>({ kind: 'character', id: character.id }, { panoramaGroundSnapEnabled: on, position: { ...p, y: Math.round(y * 1000) / 1000 } })
}

function body(bodyType: BodyType) {
  patchSelected<Character>('character', () => {
    const s = bodyPreset(bodyType).scale
    return { bodyType, scale: { x: s, y: s, z: s }, modelUrl: undefined, modelName: undefined }
  })
}
</script>
