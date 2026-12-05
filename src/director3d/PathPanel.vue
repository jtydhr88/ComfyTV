<template>
  <div ref="section" class="d3t-path">
    <div v-if="mine" class="d3-hint">{{ point === null ? t('d3t.pickedPath') : t('d3t.pickedPoint', point + 1) }}</div>
    <Field :label="t('d3t.pathName')"><TextField :value="path.name ?? ''" @change="(name: string) => save({ ...path, name })" /></Field>
    <Field :label="t('d3t.pathEnabled')">
      <template #extra><Toggle :on="path.enabled" :label="t('d3t.pathEnabled')" @change="(enabled: boolean) => save({ ...path, enabled })" /></template>
    </Field>
    <Field :label="point === null ? t('d3t.anchorType') : t('d3t.pointAnchorType', point + 1)">
      <div class="d3t-chips">
        <button v-for="m in ANCHOR_MODES" :key="m" :class="{ 'is-on': (point === null ? points : [points[point]]).every((p) => (p.handleMode ?? 'vertex') === m) }" @click="setMode(m)">
          {{ t(`d3t.anchor.${m}`) }}
        </button>
      </div>
    </Field>
    <Vec3Field v-if="point !== null" :label="t('d3t.pointPosition', point + 1)" :value="add(points[point].anchor, offset)" @change="movePoint" />
    <Field :label="t('d3t.pathDuration')">
      <SliderRow :value="Math.min(span, Math.max(0.1, path.end - path.start))" :min="0.1" :max="span" :step="0.1" :digits="1" wide @change="setLength" />
    </Field>
    <Vec3Field :label="t('d3t.pathPosition')" :value="add(pathCenter(path), offset)" @change="move" />
    <Vec3Field :label="t('d3t.pathRotation')" :value="turn" :step="1" :digits="1" @change="rotate" />
    <Vec3Field :label="t('d3t.pathScale')" :value="scale" :step="0.05" @change="stretch" />
    <Field :label="t('d3t.pathUniformScale')">
      <SliderRow :value="uniform" :min="0.1" :max="10" :step="0.05" :digits="2" wide @change="zoom" />
    </Field>
    <Field v-if="!camera" :label="t('d3t.orientToPath')">
      <template #extra><Toggle :on="path.orientToPath" :label="t('d3t.orientToPath')" @change="(orientToPath: boolean) => save({ ...path, orientToPath })" /></template>
    </Field>
    <div class="d3t-row-btns">
      <button class="is-danger" @click="commit(detachPath(c, track))">{{ t('d3t.removePath') }}</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { Composition, MotionPath, Vec3 } from '@/director3d/model'
import { Field, SliderRow, TextField, Toggle, Vec3Field } from '@/director3d/panels/fields'
import { detachPath, patchPath } from '@/director3d/pathBind'
import { moveAnchor } from '@/director3d/pathKeys'
import { ANCHOR_MODES, bezierPointsOf, setAnchorMode, type AnchorMode } from '@/director3d/paths'
import { movePath, pathCenter, pathHeading, scalePath, turnPath } from '@/director3d/pathTransform'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import type { TrackRef } from '@/director3d/trackEdit'

const props = defineProps<{ c: Composition; path: MotionPath; track: TrackRef; camera: boolean }>()

const ONE = { x: 1, y: 1, z: 1 }
const add = (a: Vec3, b: Vec3, k = 1) => ({ x: a.x + b.x * k, y: a.y + b.y * k, z: a.z + b.z * k })
const r2 = (v: Vec3) => ({ x: Math.round(v.x * 100) / 100, y: Math.round(v.y * 100) / 100, z: Math.round(v.z * 100) / 100 })

const { commit } = useDirector.getState()
const picked = useTimeline((s) => s.picked)
const section = ref<HTMLDivElement | null>(null)
const turn = ref<Vec3>({ x: 0, y: pathHeading(props.path), z: 0 })
const scale = ref<Vec3>(ONE)
const uniform = ref(1)
let scaling: { path: MotionPath; scale: Vec3 } | null = null
let turning: { path: MotionPath; turn: Vec3 } | null = null

const points = computed(() => bezierPointsOf(props.path))
const mine = computed(() => (picked.value && picked.value.kind !== 'key' && picked.value.pathId === props.path.id ? picked.value : null))
const point = computed(() => (mine.value?.kind === 'point' && mine.value.index < points.value.length ? mine.value.index : null))
const offset = computed(() => props.path.offset ?? { x: 0, y: 0, z: 0 })
const span = computed(() => Math.max(0.1, props.c.animation.duration - props.path.start))

const save = (next: MotionPath, transient = false) => commit(patchPath(props.c, next), transient)

function reveal() {
  if (mine.value) section.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

onMounted(reveal)
watch(mine, reveal, { flush: 'post' })

function rescale(from: Vec3, to: Vec3, transient: boolean) {
  const base = (scaling ??= { path: props.path, scale: from })
  save(scalePath(base.path, { x: to.x / base.scale.x, y: to.y / base.scale.y, z: to.z / base.scale.z }), transient)
  if (!transient) scaling = null
}

function setMode(m: AnchorMode) {
  const all = points.value
  save({ ...props.path, bezierPoints: point.value === null ? all.reduce((acc, _, i) => setAnchorMode(acc, i, m), all) : setAnchorMode(all, point.value, m) })
}

const movePoint = (v: Vec3, transient: boolean) => save({ ...props.path, bezierPoints: moveAnchor(points.value, point.value!, add(v, offset.value, -1)) }, transient)

const setLength = (v: number, transient: boolean) => save({ ...props.path, end: Math.round((props.path.start + v) * 1000) / 1000 }, transient)

const move = (v: Vec3, transient: boolean) => save(movePath(props.path, add(v, add(pathCenter(props.path), offset.value), -1)), transient)

function rotate(v: Vec3, transient: boolean) {
  const base = (turning ??= { path: props.path, turn: turn.value })
  turn.value = v
  save(turnPath(base.path, add(v, base.turn, -1)), transient)
  if (!transient) turning = null
}

function stretch(v: Vec3, transient: boolean) {
  const from = scale.value
  const to = r2({ x: Math.max(0.01, v.x), y: Math.max(0.01, v.y), z: Math.max(0.01, v.z) })
  scale.value = to
  rescale(from, to, transient)
}

function zoom(v: number, transient: boolean) {
  const from = uniform.value
  uniform.value = v
  rescale({ x: from, y: from, z: from }, { x: v, y: v, z: v }, transient)
}
</script>
