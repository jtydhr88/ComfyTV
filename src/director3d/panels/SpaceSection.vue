<template>
  <SplatSection v-if="space?.kind === 'splat'" :space="space" @change="edit" @remove="onChange({ space: undefined })" />
  <div v-else class="d3-section cr-d3i-space">
    <div class="d3-section-title">{{ t('d3i.space.title') }}</div>
    <button class="cr-d3i-space-go" :disabled="!panorama || running" @click="panoramaTo3d(nodeId, panorama)">
      <template v-if="running">
        <span class="cr-spinner cr-spinner-sm" />
        {{ progress === undefined ? t('d3i.space.generating') : t('d3i.space.progress', Math.round(progress * 100)) }}
      </template>
      <template v-else>{{ t('d3i.space.convert') }}</template>
    </button>
    <p v-if="!panorama">{{ t('d3i.space.missing') }}</p>
    <p v-if="job?.error" class="cr-d3i-space-error">{{ t('d3i.space.failed', job.error) }}</p>
    <template v-if="space">
      <div class="cr-d3i-space-row">
        <span>{{ t('d3i.space.mesh') }}</span>
        <button class="cr-d3i-small" @click="onChange({ space: undefined })">{{ t('d3i.space.remove') }}</button>
      </div>
      <Field :label="t('d3i.space.rotate')">
        <SliderRow :value="space.rotation.y" :min="0" :max="360" suffix="°" wide @change="(y: number, transient: boolean) => edit({ rotation: { ...space!.rotation, y } }, transient)" />
      </Field>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { useProgress, watchProgress } from '@/director3d/host/progress'
import type { Environment, SpaceSettings } from '@/director3d/model'
import { panoramaTo3d, usePano3d } from '@/director3d/pano3d'
import { Field, SliderRow } from '@/director3d/panels/fields'
import SplatSection from '@/director3d/panels/SplatSection.vue'
import '@/director3d/styles/d3import.css'

const props = defineProps<{
  nodeId: string
  environment: Environment
  panorama: string
  onChange: (patch: Partial<Environment>, transient?: boolean) => void
}>()

const jobs = usePano3d()
const job = computed(() => jobs.value[props.nodeId])
const running = computed(() => !!job.value?.promptId)
const all = useProgress()
const progress = computed(() => (job.value?.promptId ? all.value[job.value.promptId] : undefined))
const space = computed(() => props.environment.space)

watchProgress()

function edit(patch: Partial<SpaceSettings>, transient = false) {
  if (space.value) props.onChange({ space: { ...space.value, ...patch } }, transient)
}
</script>
