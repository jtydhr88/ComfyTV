import { beforeEach, describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { NO_TARGET } from '@/director3d/cameraPose'
import { applyTransform, patchEntity } from '@/director3d/edit'
import { keyEdit } from '@/director3d/keyEdit'
import { MAIN_CAMERA_ID, newCamera, newComposition, type CameraTrack, type CharacterTrack, type Composition, type PropTrack } from '@/director3d/model'
import { updateEntity } from '@/director3d/ops'
import { useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'
import { setKey, trackFor } from '@/director3d/trackEdit'

const scene = (): Composition =>
  compile(
    validate({
      commands: [
        { op: 'add_character', ref: 'hero', at: { x: 0, z: 0.5 } },
        { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0.5, z: 0.5 } },
        { op: 'add_group', ref: 'pair', members: ['hero', 'box'] },
      ],
    }),
    newComposition('Main'),
    {},
  ).composition

const p = (x: number) => ({ x, y: 0, z: 0 })
const heroKeys = (c: Composition) => (trackFor(c.animation, c.characters[0].id)?.track as CharacterTrack | undefined)?.transformKeyframes ?? []
const keysOf = (c: Composition, id: string) => (trackFor(c.animation, id)!.track as PropTrack).keyframes
const camKeys = (c: Composition) => (trackFor(c.animation, MAIN_CAMERA_ID)!.track as CameraTrack).keyframes

describe('keyEdit', () => {
  it('writes an edit of a keyed property into the keyframe at the playhead', () => {
    const base = scene()
    const hero = base.characters[0]
    const c = setKey(setKey(base, hero.id, [], 0, 'Camera', { position: p(0) }), hero.id, [], 2, 'Camera', { position: p(2) })
    const moved = updateEntity(c, { kind: 'character', id: hero.id }, { position: p(5), rotation: { x: 0, y: 45, z: 0 } })
    const out = keyEdit(c, moved, 1, false, 'Camera')
    expect(heroKeys(out).map((k) => [k.time, k.position?.x, k.rotation])).toEqual([[0, 0, undefined], [1, 5, undefined], [2, 2, undefined]])
    expect(out.characters[0].position).toEqual(hero.position)
    expect(out.characters[0].rotation.y).toBe(45)
    expect(sampleComposition(out, 1).characters[0].position.x).toBe(5)
    const again = keyEdit(out, updateEntity(out, { kind: 'character', id: hero.id }, { position: p(6) }), 1, false, 'Camera')
    expect(heroKeys(again).map((k) => k.position?.x)).toEqual([0, 6, 2])
  })

  it('leaves unkeyed objects alone and keys everything with auto key', () => {
    const c = scene()
    const box = c.props[0]
    const moved = updateEntity(c, { kind: 'prop', id: box.id }, { position: p(3), uniformScale: 2 })
    expect(keyEdit(c, moved, 1, false, 'Camera')).toBe(moved)
    const out = keyEdit(c, moved, 1, true, 'Camera')
    expect(keysOf(out, box.id)).toEqual([{ time: 1, position: p(3), scale: { x: box.scale.x * 2, y: box.scale.y * 2, z: box.scale.z * 2 } }])
    expect(out.props[0].position).toEqual(box.position)
    expect(out.props[0].uniformScale).toBe(box.uniformScale)
  })

  it('keys a pose when the pose is keyed', () => {
    const c = scene()
    const hero = c.characters[0]
    const posed = setKey(c, hero.id, ['pose'], 0, 'Camera')
    const nod = { ...hero.jointAngles, head: { ...hero.jointAngles.head, nod: 20 } }
    const out = keyEdit(posed, updateEntity(posed, { kind: 'character', id: hero.id }, { jointAngles: nod }), 1, false, 'Camera')
    expect((trackFor(out.animation, hero.id)!.track as CharacterTrack).poseKeyframes.map((k) => k.jointAngles.head.nod)).toEqual([hero.jointAngles.head.nod, 20])
    expect(out.characters[0].jointAngles).toEqual(hero.jointAngles)
  })

  it('keys camera position and fov, and turns a rotation into a lookAt key', () => {
    const c = setKey(scene(), MAIN_CAMERA_ID, [], 0, 'Camera', { position: { x: 0, y: 1, z: 5 }, lookAt: { x: 0, y: 1, z: 0 } })
    const cam = c.cameras[0]
    const out = keyEdit(c, updateEntity(c, { kind: 'camera', id: cam.id }, { fov: 20, position: { x: 1, y: 1, z: 5 } }), 1, false, 'Camera')
    expect(camKeys(out).map((k) => [k.time, k.position?.x, k.fov])).toEqual([[0, 0, undefined], [1, 1, undefined]])
    expect(out.cameras[0].fov).toBe(20)
    const turned = updateEntity(c, { kind: 'camera', id: cam.id }, { lookAtTarget: NO_TARGET, cameraRotation: { x: 0, y: 90, z: 0 }, cameraQuaternion: undefined })
    const looked = keyEdit(c, turned, 0, false, 'Camera')
    const key = camKeys(looked)[0]
    expect(key.lookAt!.x).toBeCloseTo(5)
    expect(key.lookAt!.z).toBeCloseTo(5)
    expect(looked.cameras[0].lookAtTarget).toBe('')
  })

  it('moves another camera without keying it even with auto key, as only the main camera has a track', () => {
    const base = scene()
    const side = newCamera('Side')
    const c = { ...base, cameras: [...base.cameras, side] }
    const moved = updateEntity(c, { kind: 'camera', id: side.id }, { position: { x: 3, y: 1, z: 2 } })
    const out = keyEdit(c, moved, 1, true, 'Camera')
    expect(out.animation.cameraTracks).toEqual([])
    expect(out.cameras[1].position).toEqual({ x: 3, y: 1, z: 2 })
  })

  it('keys a selected group at the center of its moved members', () => {
    const c = scene()
    const { characters: [hero], props: [box], characterGroups: [pair] } = c
    const grouped = setKey(c, pair.id, ['position'], 0, 'Camera')
    let moved = updateEntity(grouped, { kind: 'character', id: hero.id }, { position: { ...hero.position, x: hero.position.x + 1 } })
    moved = updateEntity(moved, { kind: 'prop', id: box.id }, { position: { ...box.position, x: box.position.x + 1 } })
    const out = keyEdit(grouped, moved, 1, false, 'Camera', [pair.id])
    expect((keysOf(out, pair.id)[1].position as { x: number }).x).toBeCloseTo((hero.position.x + box.position.x) / 2 + 1)
    expect(out.characters[0].position.x).toBeCloseTo(hero.position.x)
    expect(sampleComposition(out, 1).props[0].position.x).toBeCloseTo(box.position.x + 1)
    expect(keyEdit(grouped, moved, 1, false, 'Camera')).toBe(moved)
  })
})

describe('edits with the timeline open', () => {
  beforeEach(() => {
    useDirector.getState().open('n1', scene())
    useTimeline.getState().set({ open: true, autoKey: true, time: 1 })
  })

  it('keeps one auto-keyed drag as one undo step and does not key on undo or redo', () => {
    const id = useDirector.getState().composition!.characters[0].id
    for (const x of [1, 2, 3]) applyTransform([{ id, position: p(x) }], true)
    applyTransform([{ id, position: p(3) }], false)
    const keys = () => heroKeys(useDirector.getState().composition!)
    expect(keys().map((k) => k.position?.x)).toEqual([3])
    expect(useDirector.getState().past).toHaveLength(1)
    useDirector.getState().undo()
    expect(keys()).toEqual([])
    expect(useDirector.getState().future).toHaveLength(1)
    useDirector.getState().redo()
    expect(keys().map((k) => k.position?.x)).toEqual([3])
    expect(useDirector.getState().past).toHaveLength(1)
  })

  it('edits base values when the timeline is closed', () => {
    useTimeline.getState().set({ open: false })
    const id = useDirector.getState().composition!.props[0].id
    patchEntity({ kind: 'prop', id }, { position: p(4) })
    expect(useDirector.getState().composition!.props[0].position).toEqual(p(4))
    expect(useDirector.getState().composition!.animation.propTracks).toEqual([])
  })
})
