<template>
  <div v-if="composition && nodeId" class="d3-props d3-env">
    <Field :label="t('d3.sceneScale')">
      <SliderRow :value="Math.round(env.sceneScale * 100)" :min="10" :max="1000" :step="10" suffix="%" wide @change="(v: number, transient: boolean) => set({ sceneScale: v / 100 }, transient)" />
    </Field>
    <Vec3Field :label="t('d3.sceneTranslation')" :value="env.sceneTranslation" @change="(sceneTranslation: Vec3, transient: boolean) => set({ sceneTranslation }, transient)" />
    <Vec3Field :label="t('d3.sceneRotation')" :value="env.sceneRotation" :step="1" @change="(sceneRotation: Vec3, transient: boolean) => set({ sceneRotation }, transient)" />
    <div class="d3-section">
      <div class="d3-section-title">{{ t('d3.panoramaBackground') }}</div>
      <Field :label="t('d3.connectedPanorama')">
        <div v-if="panorama" class="d3-pano-card">
          <img :src="mediaSrc(panorama)">
          <button :title="t('d3.unlinkPanorama')" @click="removePanorama(nodeId)"><IconTrash :size="14" /></button>
        </div>
        <div v-else class="d3-pano-hint">{{ t('d3.connectPanoramaHint') }}</div>
      </Field>
      <Field :label="t('d3.skyColor')">
        <div class="d3-color">
          <input type="color" :value="env.skyColor.length === 7 ? env.skyColor : '#060608'" @input="set({ skyColor: read($event) }, true)" @blur="set({ skyColor: read($event) })">
          <TextField :value="env.skyColor.toUpperCase()" @change="sky" />
        </div>
      </Field>
    </div>
    <div class="d3-section">
      <div class="d3-section-title">{{ t('d3.panoramaSphere') }}</div>
      <Field :label="t('d3.horizontalRotation')">
        <SliderRow :value="env.panoramaRotationY" :min="0" :max="360" suffix="°" wide @change="(v: number, transient: boolean) => set({ panoramaRotationY: v }, transient)" />
      </Field>
      <Field :label="t('d3.sphereRadius')">
        <SliderRow :value="env.panoramaRadius" :min="10" :max="500" :step="10" wide @change="(v: number, transient: boolean) => set({ panoramaRadius: v }, transient)" />
      </Field>
    </div>
    <LightingSection :value="env.lighting" @change="setLighting" />
    <SpaceSection :node-id="nodeId" :environment="env" :panorama="panorama" @change="set" />
    <div class="d3-row-toggle">{{ t('d3.characterLabels') }}<Toggle :on="state.labels" @change="(on: boolean) => useDirector.setState({ labels: on })" /></div>
    <div class="d3-row-toggle">{{ t('d3.gridSnap') }}<Toggle :on="state.snap" @change="(on: boolean) => useDirector.setState({ snap: on })" /></div>
    <div class="d3-section">
      <div class="d3-row-toggle is-title">{{ t('d3.ground') }}<Toggle :on="env.groundVisible" @change="(groundVisible: boolean) => set({ groundVisible })" /></div>
      <template v-if="env.groundVisible">
        <Field :label="t('d3.opacity')">
          <SliderRow :value="env.groundOpacity" :min="0" :max="1" :step="0.05" :digits="2" wide @change="(v: number, transient: boolean) => set({ groundOpacity: v }, transient)" />
        </Field>
        <Field :label="t('d3.height')">
          <SliderRow :value="env.groundHeight" :min="-2" :max="2" :step="0.05" :digits="2" wide @change="(v: number, transient: boolean) => set({ groundHeight: v }, transient)" />
        </Field>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconTrash } from '@/director3d/host/icons'
import { setLighting } from '@/director3d/commands'
import { commit, removePanorama, usePanorama } from '@/director3d/edit'
import type { Environment, Vec3 } from '@/director3d/model'
import { Field, SliderRow, TextField, Toggle, Vec3Field } from '@/director3d/panels/fields'
import LightingSection from '@/director3d/panels/LightingSection.vue'
import SpaceSection from '@/director3d/panels/SpaceSection.vue'
import { scene, useDirector } from '@/director3d/store'
import { mediaSrc } from '@/utils/mediaSrc'

const state = useDirector()
const composition = computed(() => state.value.composition)
const nodeId = computed(() => state.value.nodeId)
const env = computed(() => composition.value!.environment)
const panorama = usePanorama(() => composition.value, () => nodeId.value)

const read = (e: Event) => (e.target as HTMLInputElement).value
const set = (patch: Partial<Environment>, transient = false) => commit({ ...scene(), environment: { ...scene().environment, ...patch } }, transient)
const hex = (v: string) => (/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? (v.startsWith('#') ? v : `#${v}`) : null)

function sky(v: string) {
  const c = hex(v)
  if (c) set({ skyColor: c })
}
</script>
