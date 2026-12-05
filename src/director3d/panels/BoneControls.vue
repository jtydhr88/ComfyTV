<template>
  <div class="d3-section d3m-bones">
    <div class="d3-section-title">
      {{ t('d3m.bone.controls') }}
      <button v-if="bone" class="d3-link" @click="reset">{{ t('d3.reset') }}</button>
    </div>
    <div class="d3t-chips">
      <button v-for="g in GROUPS" :key="g" :class="{ 'is-on': group === g }" @click="group = g">{{ t(`d3m.bone.group.${g}`) }}</button>
    </div>
    <div class="d3m-bone-list" :aria-label="t('d3m.bone.list')">
      <button v-for="n in shown" :key="n" :class="{ 'is-on': bone === n, 'is-edited': !!adjustments[n] }" @click="bone = n">{{ n }}</button>
    </div>
    <div v-if="!current" class="d3m-hint">{{ t('d3m.bone.selectHint') }}</div>
    <template v-else>
      <div class="d3-pose-head">{{ t('d3m.bone.rotation') }}</div>
      <SliderRow v-for="a in AXES" :key="`r${a}`" :label="a.toUpperCase()" :min="-180" :max="180" :value="current.rotation[a]" @change="(v: number, transient: boolean) => set('rotation', a, v, transient)" />
      <div class="d3-pose-head">{{ t('d3m.bone.translation') }}</div>
      <SliderRow
        v-for="a in AXES"
        :key="`t${a}`"
        :label="a.toUpperCase()"
        :min="-0.5"
        :max="0.5"
        :step="0.01"
        :digits="2"
        :value="current.translation[a]"
        @change="(v: number, transient: boolean) => set('translation', a, v, transient)"
      />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { patchSelected } from '@/director3d/edit'
import type { BoneAdjustments, Character, Vec3 } from '@/director3d/model'
import { SliderRow } from '@/director3d/panels/fields'
import { useDirector } from '@/director3d/store'
import '@/director3d/styles/d3timelinePanels.css'

const GROUPS = ['all', 'upperBody', 'leftArm', 'leftHand', 'rightArm', 'rightHand', 'lowerBody', 'other'] as const
type Group = (typeof GROUPS)[number]

const ZERO: Vec3 = { x: 0, y: 0, z: 0 }
const AXES = ['x', 'y', 'z'] as const

function groupOf(name: string): Group {
  const n = name.toLowerCase()
  const side = /left|(^|[_.:\s])l($|[_.\s])/.test(n) ? 'left' : /right|(^|[_.:\s])r($|[_.\s])/.test(n) ? 'right' : ''
  if (side && /thumb|index|middle|ring|pinky|finger/.test(n)) return side === 'left' ? 'leftHand' : 'rightHand'
  if (side && /clavicle|shoulder|arm|elbow|hand|wrist/.test(n)) return side === 'left' ? 'leftArm' : 'rightArm'
  if (/pelvis|hip|thigh|upleg|calf|leg|knee|foot|ankle|toe|ball/.test(n)) return 'lowerBody'
  if (/spine|chest|neck|head|waist|torso|root/.test(n)) return 'upperBody'
  return 'other'
}

const props = defineProps<{ character: Character }>()

const engine = useDirector((s) => s.engine)
const names = ref<string[]>([])
const group = ref<Group>('all')
const bone = ref<string | null>(null)

watch(() => [engine.value, props.character.id, props.character.bodyType, props.character.modelUrl] as const, ([e, id], _, onCleanup) => {
  let live = true
  onCleanup(() => { live = false })
  void e?.whenLoaded().then(() => {
    if (live) names.value = e.sync.boneNames(id)
  })
}, { immediate: true })

const adjustments = computed(() => props.character.boneAdjustments ?? {})
const current = computed(() => (bone.value ? adjustments.value[bone.value] ?? { rotation: ZERO, translation: ZERO } : null))
const shown = computed(() => names.value.filter((n) => group.value === 'all' || groupOf(n) === group.value))

function set(channel: 'rotation' | 'translation', axis: 'x' | 'y' | 'z', value: number, transient: boolean) {
  const name = bone.value
  if (!name) return
  patchSelected<Character>('character', (ch) => {
    const all: BoneAdjustments = { ...ch.boneAdjustments }
    const prev = all[name] ?? { rotation: ZERO, translation: ZERO }
    all[name] = { ...prev, [channel]: { ...prev[channel], [axis]: value } }
    return { boneAdjustments: all }
  }, transient)
}

const reset = () => patchSelected<Character>('character', (ch) => {
  const all: BoneAdjustments = { ...ch.boneAdjustments }
  if (bone.value) delete all[bone.value]
  return { boneAdjustments: all }
})
</script>
