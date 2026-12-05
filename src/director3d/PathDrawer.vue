<template>
  <PathSketch v-if="drawing" :engine="engine" :drawing="drawing" :composition="composition" :commit="commit" />
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import * as THREE from 'three'
import { shallowRef, watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import { HELPER_LAYER, type DirectorEngine } from '@/director3d/engine'
import { shownAt } from '@/director3d/keyTrail'
import type { Composition, MotionPath, Vec3 } from '@/director3d/model'
import { patchPath } from '@/director3d/pathBind'
import { extendAt } from '@/director3d/pathDraft'
import { moveAnchor } from '@/director3d/pathKeys'
import { MARK_COLOR, clearMeshes, dot, drawTracks, type Handle, type TrailKey } from '@/director3d/pathMeshes'
import { bezierPointsOf, lineSpot, moveHandle, splitAt } from '@/director3d/paths'
import PathSketch from '@/director3d/PathSketch.vue'
import { editing, shownTracks } from '@/director3d/pathView'
import { pickPath } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import { useTimeline, type Picked } from '@/director3d/timelineState'
import { setKey, type TrackRef } from '@/director3d/trackEdit'

const props = defineProps<{ engine: DirectorEngine; composition: Composition; commit: (next: Composition) => void }>()

const drawing = useTimeline((s) => s.drawing)
const picked = useTimeline((s) => s.picked)
const hidden = useTimeline((s) => s.playing || s.exporting !== null)
const time = useTimeline((s) => s.time)
const selected = useDirector((s) => s.selected)

const layer = new THREE.Group()
const paths = new THREE.Group()
const marks = new THREE.Group()
const drawn = shallowRef<TrackRef[]>([])
const ray = new THREE.Raycaster()
ray.layers.set(HELPER_LAYER)
let before2: (Picked | null)[] = [null, null]

layer.name = 'MotionPaths'
layer.add(paths, marks)

watch(() => props.engine, (engine, _, onCleanup) => {
  engine.root.add(layer)
  engine.invalidate()
  onCleanup(() => {
    engine.root.remove(layer)
    clearMeshes(paths)
    clearMeshes(marks)
    engine.invalidate()
  })
}, { immediate: true })

watch(() => [props.engine, props.composition, picked.value, selected.value] as const, ([engine, c, at, ids]) => {
  drawn.value = drawTracks(paths, c, shownTracks(c, ids, at), at)
  engine.invalidate()
}, { immediate: true })

watch(() => [props.engine, props.composition, drawn.value, time.value] as const, ([engine, c, refs, at]) => {
  clearMeshes(marks)
  for (const ref of refs) {
    const spot = shownAt(c, ref, at)
    if (spot) marks.add(dot(spot, 0.105, MARK_COLOR))
  }
  engine.invalidate()
}, { immediate: true })

watch(() => [props.engine, hidden.value] as const, ([engine, hide]) => {
  layer.visible = !hide
  engine.invalidate()
}, { immediate: true })

const aim = (e: MouseEvent) => ray.setFromCamera(props.engine.pointer.ndc(e.clientX, e.clientY), props.engine.editorCamera)

function pick(e: MouseEvent) {
  const engine = props.engine
  aim(e)
  ray.params.Line = { threshold: Math.max(0.08, engine.editorCamera.position.distanceTo(engine.controls.target) * 0.012) }
  return ray.intersectObjects(paths.children, false)
}

function planeAt(e: MouseEvent, y: number): Vec3 | null {
  aim(e)
  const local = ray.ray.clone().applyMatrix4(props.engine.root.matrixWorld.clone().invert())
  const hit = local.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3())
  return hit && { x: hit.x, y, z: hit.z }
}

function extension(e: MouseEvent): Handle | null {
  const sel = useTimeline.getState().picked
  if (sel?.kind !== 'point') return null
  const path = props.composition.animation.motionPaths.find((p) => p.id === sel.pathId)
  const end = path && bezierPointsOf(path)[sel.index]
  if (!path || !end) return null
  const o = path.offset ?? { x: 0, y: 0, z: 0 }
  const g = planeAt(e, end.anchor.y + o.y)
  const grown = g && extendAt(bezierPointsOf(path), sel.index, { x: g.x - o.x, y: end.anchor.y, z: g.z - o.z })
  return grown ? { path: { ...path, bezierPoints: grown.points, points: grown.points.map((p) => p.anchor) }, index: grown.index, role: 'anchor', offset: path.offset } : null
}

function dragKey(e: PointerEvent, key: TrailKey, ball: THREE.Object3D) {
  const engine = props.engine
  const canvas = engine.canvas
  const before = props.composition
  const from = { x: e.clientX, y: e.clientY }
  let next: Composition | null = null
  const move = (ev: PointerEvent) => {
    const g = (next || Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 4) && planeAt(ev, key.position.y)
    if (!g) return
    next = setKey(before, key.targetId, ['position'], key.time, t('d3t.mainCamera'), { position: g })
    ball.position.set(g.x, g.y, g.z)
    engine.invalidate()
  }
  const up = () => {
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    engine.controls.enabled = true
    if (next) return props.commit(next)
    useDirector.getState().select([key.targetId])
    useDirector.setState({ tab: 'motion' })
    useTimeline.getState().set({ picked: { kind: 'key', trackId: key.trackId, prop: 'position', time: key.time }, time: key.time, playing: false })
  }
  engine.controls.enabled = false
  canvas.setPointerCapture(e.pointerId)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
}

function down(e: PointerEvent) {
  const engine = props.engine
  const canvas = engine.canvas
  before2 = [before2[1], useTimeline.getState().picked]
  if (useTimeline.getState().drawing || e.button !== 0 || engine.gizmo.controls.axis || useDirector.getState().view === 'camera') return
  const hits = pick(e)
  const hit = hits.find((h) => h.object.userData.handle) ?? hits.find((h) => h.object.userData.trailKey) ?? hits.find((h) => h.object.userData.pathId)
  const grown = hit ? null : extension(e)
  if (!hit && !grown) return
  e.stopImmediatePropagation()
  if (hit?.object.userData.trailKey) return dragKey(e, hit.object.userData.trailKey, hit.object)
  const handle = grown ?? (hit!.object.userData.handle as Handle | undefined)
  const from = { x: e.clientX, y: e.clientY }
  const before = props.composition
  let moved = false
  let next: MotionPath | null = grown?.path ?? null
  if (grown) useDirector.getState().commit(patchPath(before, grown.path), true)
  engine.controls.enabled = false
  canvas.setPointerCapture(e.pointerId)
  const move = (ev: PointerEvent) => {
    moved ||= Math.hypot(ev.clientX - from.x, ev.clientY - from.y) > 4
    if (!moved || !handle) return
    const start = bezierPointsOf(handle.path)[handle.index]
    const y = (handle.role === 'anchor' ? start.anchor : start[handle.role]!).y
    const g = planeAt(ev, y + (handle.offset?.y ?? 0))
    if (!g) return
    const at = { x: g.x - (handle.offset?.x ?? 0), y, z: g.z - (handle.offset?.z ?? 0) }
    const old = bezierPointsOf(handle.path)
    const points = handle.role === 'anchor' ? moveAnchor(old, handle.index, at) : old.map((p, i) => (i === handle.index ? moveHandle(p, handle.role, at) : p))
    next = { ...handle.path, bezierPoints: points, points: points.map((p) => p.anchor) }
    if (grown) useDirector.getState().commit(patchPath(before, next), true)
    else hit!.object.position.set(g.x, g.y, g.z)
    engine.invalidate()
  }
  const up = () => {
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    engine.controls.enabled = true
    if (next) props.commit(patchPath(before, next))
    if (grown) pickPath(grown.path.id, grown.index)
    else if (!moved) pickPath(handle?.path.id ?? hit!.object.userData.pathId, handle?.index)
  }
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
}

function dbl(e: MouseEvent) {
  if (useTimeline.getState().drawing || useDirector.getState().view === 'camera') return
  const hit = pick(e).find((h) => h.object.userData.pathId && h.index !== undefined)
  const owner = hit && props.composition.animation.motionPaths.find((p) => p.id === hit.object.userData.pathId)
  if (!owner || !editing(before2[0], owner.id)) return
  const points = bezierPointsOf(owner)
  const spot = lineSpot(points, hit.index!)
  const split = splitAt(points, spot.segment, spot.t)
  props.commit(patchPath(props.composition, { ...owner, bezierPoints: split.points }))
  pickPath(owner.id, split.index)
}

useEventListener(() => props.engine.canvas, 'pointerdown', down, true)
useEventListener(() => props.engine.canvas, 'dblclick', dbl)
</script>
