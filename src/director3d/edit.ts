import * as THREE from 'three'
import { computed, onScopeDispose, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import { useReel } from '@/director3d/host/reel'
import { connectedPanorama, unlinkPanorama } from '@/director3d/canvas'
import { cameraPose, followAnchor, followOffsetFor, resolvedPosition, rotationOf } from '@/director3d/cameraPose'
import type { TransformChange } from '@/director3d/engine'
import {
  DEFAULT_CAMERA_LOOK_AT, DEFAULT_CAMERA_POSITION, findEntity, MAIN_CAMERA_ID, vec,
  type BodyType, type Camera, type Character, type Composition, type EntityRef, type Prop, type PropAssetId, type Vec3,
} from '@/director3d/model'
import { addCamera, addCharacter, addCrowd, addEmptyObject, addProp, duplicateEntity, facingYaw, groupEntities, removeEntities, setFollow, ungroup, updateEntity } from '@/director3d/ops'
import { keyEdit } from '@/director3d/keyEdit'
import { expandGroups } from '@/director3d/selection'
import { leadOf, scene, selectedRefs, useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'

const r3 = (n: number) => Math.round(n * 1000) / 1000

export const commit = (next: Composition, transient = false) => useDirector.getState().commit(next, transient)

function keyed(before: Composition, after: Composition) {
  const { open, time, autoKey } = useTimeline.getState()
  return open ? keyEdit(before, after, time, autoKey, t('d3t.mainCamera'), useDirector.getState().selected) : after
}

export const shown = () => {
  const { open, time } = useTimeline.getState()
  return open ? sampleComposition(scene(), time) : scene()
}

export function patchEntity<T extends object>(ref: EntityRef, patch: Partial<T>, transient = false) {
  commit(keyed(scene(), updateEntity<T>(scene(), ref, patch)), transient)
}

export function patchSelected<T extends object>(kind: EntityRef['kind'], patch: (e: T) => Partial<T>, transient = false) {
  let c = scene()
  const seen = shown()
  for (const ref of selectedRefs().filter((r) => r.kind === kind)) {
    const list = { character: seen.characters, prop: seen.props, camera: seen.cameras, emptyObject: seen.emptyObjects, group: seen.characterGroups }[kind] as unknown as (T & { id: string })[]
    const e = list.find((x) => x.id === ref.id)
    if (e) c = updateEntity<T>(c, ref, patch(e))
  }
  commit(keyed(scene(), c), transient)
}

export function spotAt(): Vec3 {
  const at = useDirector.getState().engine?.pointer.centerPoint() ?? vec()
  return { x: at.x, y: 0, z: at.z }
}

function grounded(p: Vec3): Vec3 {
  const { engine, composition } = useDirector.getState()
  const y = composition?.environment.space?.groundSnap ? engine?.groundAt(p.x, p.z) : null
  return typeof y === 'number' ? { ...p, y: r3(y) } : p
}

const facingView = (at: Vec3) => facingYaw(at, useDirector.getState().engine?.viewCamera().position ?? DEFAULT_CAMERA_POSITION)

const selectAfter =([c, id]: [Composition, string]) => {
  commit(c)
  useDirector.getState().select([id])
}

export function addCharacterHere(body: BodyType, patch?: Partial<Character>) {
  const at = grounded(vec())
  selectAfter(addCharacter(scene(), body, at, facingView(at), patch))
}

export function addCrowdHere(rows: number, cols: number, spacing: number) {
  selectAfter(addCrowd(scene(), rows, cols, spacing, facingView, grounded))
}

export function addPropHere(assetId: PropAssetId, patch?: Partial<Prop>) {
  selectAfter(addProp(scene(), assetId, patch?.position ?? grounded(vec()), patch))
}

export function addEmptyHere() {
  selectAfter(addEmptyObject(scene(), { ...DEFAULT_CAMERA_LOOK_AT }))
  useDirector.getState().setMode('translate')
}

export function addCameraFrom(patch: Partial<Camera>) {
  const [c, id] = addCamera(scene(), patch)
  selectAfter([c, id])
  useDirector.setState({ activeCamera: id })
}

export function cameraFromView() {
  const engine = useDirector.getState().engine!
  return { ...engine.viewCamera(), fov: Math.round(engine.editorCamera.fov * 10) / 10 }
}

export function viewToCamera(id: string) {
  const { position, lookAt, fov } = cameraFromView()
  patchEntity<Camera>({ kind: 'camera', id }, { position, lookAt, fov, lookAtTarget: '', cameraQuaternion: undefined, followTargetId: undefined })
  useDirector.getState().notify(t('d3.viewApplied'))
}

export function applyTransform(changes: TransformChange[], transient: boolean) {
  let c = scene()
  const seen = shown()
  for (const ch of changes) {
    const ref = findEntity(c, ch.id)
    if (!ref) continue
    if (ref.kind === 'character' || ref.kind === 'prop') {
      const e = (ref.kind === 'character' ? c.characters : c.props).find((x) => x.id === ch.id)!
      if (ref.kind === 'character' && ch.uniform && ch.scale) {
        const a = (['x', 'y', 'z'] as const).find((k) => e.scale[k]) ?? 'x'
        c = updateEntity<Character>(c, ref, { uniformScale: Math.round(Math.min(10, Math.max(0.1, ch.scale[a] / (e.scale[a] || 1))) * 1000) / 1000 })
        continue
      }
      const scale = ch.scale && { x: ch.scale.x / e.uniformScale, y: ch.scale.y / e.uniformScale, z: ch.scale.z / e.uniformScale }
      c = updateEntity<Character | Prop>(c, ref, { position: ch.position ?? e.position, rotation: ch.rotation ?? e.rotation, scale: scale ?? e.scale })
    } else if (ref.kind === 'emptyObject') {
      c = updateEntity(c, ref, { position: ch.position })
    } else if (ref.kind === 'camera') {
      const cam = c.cameras.find((x) => x.id === ch.id)!
      const at = seen.cameras.find((x) => x.id === ch.id)!
      const position = ch.position ?? resolvedPosition(seen, at)
      const turn = ch.quaternion ? new THREE.Quaternion(...ch.quaternion) : cameraPose(seen, at).quaternion
      const ahead = new THREE.Vector3(0, 0, -10).applyQuaternion(turn)
      const lookAt = { x: r3(position.x + ahead.x), y: r3(position.y + ahead.y), z: r3(position.z + ahead.z) }
      const aimed: Partial<Camera> = { cameraRotation: rotationOf(turn), lookAt, lookAtTarget: '', cameraQuaternion: undefined }
      const anchor = cam.followTargetId && followAnchor(seen, cam.followTargetId)
      if (anchor) {
        const followOffset = ch.position && { x: ch.position.x - anchor.x, y: ch.position.y - anchor.y, z: ch.position.z - anchor.z }
        c = updateEntity<Camera>(c, ref, { ...(followOffset && { followOffset }), ...aimed })
        continue
      }
      c = updateEntity<Camera>(c, ref, { position, ...aimed })
    }
  }
  commit(keyed(scene(), c), transient)
}

export function followWith(id: string, targetId: string) {
  commit(keyed(scene(), setFollow(scene(), id, targetId, shown())))
}

export function setFollowMode(id: string, followViewMode: Camera['followViewMode']) {
  const c = scene()
  const cam = c.cameras.find((e) => e.id === id)!
  const anchor = cam.followTargetId && followAnchor(c, cam.followTargetId)
  const followOffset = anchor ? followOffsetFor(cam, followViewMode, anchor, c.characters.some((e) => e.id === cam.followTargetId)) : cam.followOffset
  patchEntity<Camera>({ kind: 'camera', id }, { followViewMode, followOffset })
}

export const panoramaOf = (c: Composition, nodeId: string) => c.environment.panoramaUrl || connectedPanorama(nodeId)?.url || ''

export function usePanorama(composition: () => Composition | null | undefined, nodeId: () => string | null | undefined) {
  const graphChanges = ref(0)
  onScopeDispose(useReel.subscribe(() => { graphChanges.value++ }))
  return computed(() => {
    void graphChanges.value
    const c = composition()
    const id = nodeId()
    return c && id ? panoramaOf(c, id) : ''
  })
}

export function removePanorama(nodeId: string) {
  unlinkPanorama(nodeId)
  const c = scene()
  if (c.environment.panoramaUrl) commit({ ...c, environment: { ...c.environment, panoramaUrl: '' } })
}

export function deleteSelection(chosen = useDirector.getState().selected) {
  const { selected, select } = useDirector.getState()
  const ids = chosen.filter((id) => id !== MAIN_CAMERA_ID)
  if (!ids.length) return
  const c = removeEntities(scene(), ids)
  commit(c)
  select(selected.filter((id) => findEntity(c, id)))
}

export function groupSelection(refs: EntityRef[] = selectedRefs()) {
  const done = groupEntities(scene(), refs)
  if (done) selectAfter(done)
}

export function ungroupSelection(groups?: string[]) {
  const ids = groups ?? selectedRefs().filter((r) => r.kind === 'group').map((r) => r.id)
  if (!ids.length) return
  const members = expandGroups(scene(), ids)
  commit(ungroup(scene(), ids))
  useDirector.getState().select(members)
}

function duplicateAll(ids: string[], at?: Vec3): boolean {
  let c = scene()
  let last = ''
  for (const id of ids) {
    const ref = findEntity(c, id)
    const done = ref && duplicateEntity(c, ref, at)
    if (done) [c, last] = done
  }
  if (!last) return false
  commit(c)
  useDirector.getState().select([last])
  return true
}

export const duplicateSelection = (ids = useDirector.getState().selected) => duplicateAll(expandGroups(scene(), ids))

let clipboard: { kind: 'character' | 'camera' | 'prop'; ids: string[] } | null = null

export function copySelection() {
  const c = scene()
  const ids = expandGroups(c, useDirector.getState().selected)
  const lead = findEntity(c, leadOf(ids) ?? '')
  const people = ids.filter((id) => c.characters.some((e) => e.id === id))
  const kind = lead?.kind === 'character' ? 'character' : lead?.kind === 'camera' || lead?.kind === 'prop' ? lead.kind : null
  if (!kind) return
  clipboard = { kind, ids: kind === 'character' ? people : [lead!.id] }
  const n = clipboard.ids.length
  useDirector.getState().notify(kind === 'character' && n > 1 ? t('d3.copiedCharacters', n) : t(`d3.copied.${kind}`))
}

export function paste(at: Vec3 | null) {
  if (!clipboard || !duplicateAll(clipboard.ids, at ?? undefined)) return
  const { kind, ids } = clipboard
  useDirector.getState().notify(kind === 'character' && ids.length > 1 ? t('d3.pastedCharacters', ids.length) : t(`d3.pasted.${kind}`))
}
