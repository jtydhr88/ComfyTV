<template>
  <div class="d3-props">
    <CameraPreview :camera="camera" />
    <Field :label="t('d3.name')"><TextField :value="camera.label" @change="(label: string) => set({ label })" /></Field>
    <Field :label="t('d3.switchCamera')">
      <Select :value="camera.id" :options="c.cameras.map((e) => ({ value: e.id, label: e.label }))" @change="(id: string) => useDirector.getState().select([id])" />
    </Field>
    <Vec3Field v-if="camera.followTargetId" :label="t('d3.followOffset')" :value="camera.followOffset ?? vec()" @change="(followOffset: Vec3, transient: boolean) => set({ followOffset }, transient)">
      <template #keyButton><KeyButton :id="camera.id" prop="position" /></template>
    </Vec3Field>
    <Vec3Field v-else :label="t('d3.position')" :value="camera.position" @change="(position: Vec3, transient: boolean) => set({ position }, transient)">
      <template #keyButton><KeyButton :id="camera.id" prop="position" /></template>
    </Vec3Field>
    <Field :label="t('d3.followTarget')"><Select :value="camera.followTargetId ?? ''" :options="follows" @change="(id: string) => followWith(camera.id, id)" /></Field>
    <Field v-if="camera.followTargetId" :label="t('d3.followMode')">
      <Select :value="camera.followViewMode ?? 'thirdPerson'" :options="MODES" @change="(mode: FollowMode) => setFollowMode(camera.id, mode)" />
    </Field>
    <Vec3Field
      :label="t('d3.rotation')"
      :value="camera.lookAtTarget === NO_TARGET && !camera.cameraQuaternion ? camera.cameraRotation : rotationOf(cameraPose(c, camera).quaternion)"
      :step="1"
      @change="(cameraRotation: Vec3, transient: boolean) => set({ cameraRotation, cameraQuaternion: undefined, lookAtTarget: NO_TARGET }, transient)"
    >
      <template #keyButton><KeyButton :id="camera.id" prop="lookAt" /></template>
    </Vec3Field>
    <Field :label="t('d3.lookAtTarget')">
      <Select :value="camera.lookAtTarget" :options="[{ value: '', label: t('d3.manualPoint') }, { value: NO_TARGET, label: t('d3.manualRotation') }, ...targets]" @change="lookAt" />
    </Field>
    <Vec3Field v-if="camera.lookAtTarget === ''" :label="t('d3.lookAtPoint')" :value="camera.lookAt" @change="(lookAt: Vec3, transient: boolean) => set({ lookAt }, transient)" />
    <Field>
      <template #label>{{ t('d3.fov') }}<span class="d3-help" :title="t('d3.fovHint')">?</span></template>
      <SliderRow :value="camera.fov" :min="15" :max="90" :step="1" wide @change="(fov: number, transient: boolean) => set({ fov }, transient)">
        <template #keyButton><KeyButton :id="camera.id" prop="fov" /></template>
      </SliderRow>
    </Field>
    <Field :label="t('d3.focalLength', Math.round(fovToFocal(camera.fov)))">
      <div class="d3-lens-chips">
        <button v-for="mm in LENSES" :key="mm" :class="{ 'is-on': nearestLens(camera.fov) === mm }" @click="setLens(camera.id, mm)">{{ mm }}</button>
      </div>
    </Field>
    <button class="d3-wide-btn" :title="t('d3.applyViewHint')" @click="frameCamera(camera.id)">{{ t('d3.applyView') }}<kbd>C</kbd></button>
    <div class="d3-section-title">{{ t('d3.cameraShot') }}</div>
    <button class="d3-wide-btn" @click="captureShot(camera.id)"><IconShot :size="16" />{{ t('d3.captureCamera') }}</button>
    <CameraShots :camera="camera" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { t } from '@/director3d/host/i18n'
import { IconShot } from '@/director3d/host/icons'
import { cameraPose, NO_TARGET, rotationOf } from '@/director3d/cameraPose'
import { frameCamera, setLens } from '@/director3d/commands'
import { followWith, patchEntity, setFollowMode } from '@/director3d/edit'
import { fovToFocal, LENSES, nearestLens } from '@/director3d/lens'
import { vec, type Camera, type Vec3 } from '@/director3d/model'
import CameraPreview from '@/director3d/panels/CameraPreview.vue'
import CameraShots from '@/director3d/panels/CameraShots.vue'
import { Field, Select, SliderRow, TextField, Vec3Field } from '@/director3d/panels/fields'
import KeyButton from '@/director3d/panels/KeyButton.vue'
import { useShown } from '@/director3d/panels/shown'
import { captureShot } from '@/director3d/shots'
import { useDirector } from '@/director3d/store'

type FollowMode = NonNullable<Camera['followViewMode']>

const props = defineProps<{ camera: Camera }>()

const c = useShown()
const camera = computed(() => c.value.cameras.find((e) => e.id === props.camera.id) ?? props.camera)
const targets = computed(() => [...c.value.characters, ...c.value.emptyObjects, ...c.value.characterGroups].map((e) => ({ value: e.id, label: e.label })))
const follows = computed(() => [{ value: '', label: t('d3.noFollow') }, ...targets.value])
const MODES = computed<{ value: FollowMode; label: string }[]>(() => [{ value: 'thirdPerson', label: t('d3.thirdPerson') }, { value: 'firstPerson', label: t('d3.firstPerson') }])

const set = (patch: Partial<Camera>, transient = false) => patchEntity<Camera>({ kind: 'camera', id: camera.value.id }, patch, transient)

function lookAt(lookAtTarget: string) {
  set({ lookAtTarget, cameraQuaternion: undefined, ...(lookAtTarget === NO_TARGET && { cameraRotation: rotationOf(cameraPose(c.value, camera.value).quaternion) }) })
}
</script>
