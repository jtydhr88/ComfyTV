<template>
  <div v-if="character.samSkinnedMesh" class="d3-pose"><BoneControls :character="character" /></div>
  <div v-else class="d3-pose">
    <div class="d3-section">
      <div class="d3-section-title">{{ t('d3.posePresets') }}</div>
      <div class="d3-pose-grid">
        <button v-for="id in POSE_IDS" :key="id" :class="{ 'is-on': character.pose === id }" @click="preset(id)">{{ t(`d3.pose.${id}`) }}</button>
      </div>
    </div>
    <div class="d3-section">
      <div class="d3-section-title">
        {{ t('d3.poseAdjust') }}
        <button class="d3-link" @click="reset">{{ t('d3.reset') }}</button>
      </div>
      <div v-for="section in POSE_SECTIONS" :key="section.id" class="d3-pose-group">
        <div class="d3-pose-head">{{ t(`d3.joint.${section.id}`) }}</div>
        <div v-for="(row, side) in section.sliders" :key="side">
          <div v-if="section.sides" class="d3-pose-side">{{ t(side ? 'd3.right' : 'd3.left') }}</div>
          <SliderRow
            v-for="s in row"
            :key="`${s.joint}.${s.key}`"
            :label="t(`d3.axis.${section.id}.${s.key}`)"
            :min="s.min"
            :max="s.max"
            :value="(character.jointAngles[s.joint] as Record<string, number>)[s.key]"
            @change="(v: number, transient: boolean) => set(s.joint, s.key, v, transient)"
          />
        </div>
      </div>
    </div>
    <BoneControls :character="character" />
  </div>
</template>

<script setup lang="ts">
import { t } from '@/director3d/host/i18n'
import { patchSelected } from '@/director3d/edit'
import { cloneAngles, DEFAULT_JOINT_ANGLES, type Character, type JointAngles } from '@/director3d/model'
import BoneControls from '@/director3d/panels/BoneControls.vue'
import { SliderRow } from '@/director3d/panels/fields'
import { POSE_IDS, POSE_SECTIONS, POSES } from '@/director3d/presets'

defineProps<{ character: Character }>()

function set(joint: keyof JointAngles, key: string, value: number, transient: boolean) {
  patchSelected<Character>('character', (c) => ({ jointAngles: { ...cloneAngles(c.jointAngles), [joint]: { ...c.jointAngles[joint], [key]: value } }, pose: 'custom' }), transient)
}

const preset = (id: keyof typeof POSES) => patchSelected<Character>('character', () => ({ jointAngles: cloneAngles(POSES[id]), pose: id }))

const reset = () => patchSelected<Character>('character', () => ({ jointAngles: cloneAngles(DEFAULT_JOINT_ANGLES), pose: 'stand' }))
</script>
