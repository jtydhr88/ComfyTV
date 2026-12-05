<template>
  <div class="d3-section">
    <div class="d3-section-title">{{ t('d3m.splat.title') }}</div>
    <div class="cr-d3i-space-row">
      <span :title="space.name">{{ splat.loading ? t('d3m.splat.loading') : splat.failed ? t('d3m.splat.failed') : space.name }}</span>
      <button class="cr-d3i-small" @click="onRemove()">{{ t('d3m.splat.remove') }}</button>
    </div>
    <div class="cr-d3i-space-row">
      <span :class="`d3m-ground is-${splat.ground}`">{{ t(`d3m.ground.${splat.ground}`) }}</span>
      <button class="cr-d3i-small" :disabled="splat.ground === 'building' || splat.loading" @click="engine?.splat.rebuild()">{{ t('d3m.ground.redetect') }}</button>
    </div>
    <Field :label="t('d3m.splat.quality')">
      <div class="d3t-chips">
        <button v-for="q in QUALITY" :key="q" :class="{ 'is-on': space.shDegree === q }" @click="onChange({ shDegree: q })">{{ t(QUALITY_KEY[q]) }}</button>
      </div>
    </Field>
    <Vec3Field :label="t('d3m.splat.translation')" :value="space.position" @change="(position: Vec3, transient: boolean) => onChange({ position }, transient)" />
    <Vec3Field :label="t('d3m.splat.rotation')" :value="space.rotation" :step="1" @change="(rotation: Vec3, transient: boolean) => onChange({ rotation }, transient)" />
    <Vec3Field :label="t('d3m.splat.scale')" :value="space.scale" :step="0.05" @change="(scale: Vec3, transient: boolean) => onChange({ scale }, transient)" />
    <div class="d3-row-toggle">{{ t('d3m.splat.groundSnap') }}<Toggle :on="space.groundSnap" @change="(groundSnap: boolean) => onChange({ groundSnap })" /></div>
    <div class="d3-row-toggle">{{ t('d3m.splat.debug') }}<Toggle :on="debug" @change="toggleDebug" /></div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { SpaceSettings, Vec3 } from '@/director3d/model'
import { Field, Toggle, Vec3Field } from '@/director3d/panels/fields'
import { useDirector } from '@/director3d/store'
import { useSplat } from '@/director3d/three/splat'
import '@/director3d/styles/d3import.css'
import '@/director3d/styles/d3timelinePanels.css'

defineProps<{ space: SpaceSettings; onChange: (patch: Partial<SpaceSettings>, transient?: boolean) => void; onRemove: () => void }>()

const QUALITY: SpaceSettings['shDegree'][] = [0, 1, 2]
const QUALITY_KEY = ['d3m.splat.fast', 'd3m.splat.standard', 'd3m.splat.high']

const splat = useSplat()
const engine = useDirector((s) => s.engine)
const debug = ref(false)

function toggleDebug(on: boolean) {
  debug.value = on
  engine.value?.splat.showGround(on)
}
</script>
