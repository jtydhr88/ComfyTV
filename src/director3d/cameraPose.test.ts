import * as THREE from 'three'
import { beforeEach, describe, expect, it } from 'vitest'

import { cameraAt, cameraPose, NO_TARGET, resolvedPosition, rotationOf } from '@/director3d/cameraPose'
import { applyTransform, copySelection, followWith, paste, setFollowMode } from '@/director3d/edit'
import { MAIN_CAMERA_ID, newComposition, type CameraTrack, type Composition } from '@/director3d/model'
import { addCamera, addCharacter, groupEntities, removeEntities, setFollow, updateEntity } from '@/director3d/ops'
import { useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'
import { attachPath } from '@/director3d/pathBind'
import { setKey } from '@/director3d/trackEdit'

const p = (x: number, y = 0, z = 0) => ({ x, y, z })
const close = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => [a.x - b.x, a.y - b.y, a.z - b.z].forEach((d) => expect(Math.abs(d)).toBeLessThan(1e-6))

function base(): [Composition, string] {
  const [c, hero] = addCharacter(newComposition('Main'), 'mannequin', p(2, 0, 0), 90)
  return [updateEntity(c, { kind: 'camera', id: MAIN_CAMERA_ID }, { position: p(0, 2, 6) }), hero]
}
const cam = (c: Composition) => c.cameras.find((e) => e.id === MAIN_CAMERA_ID)!
const forward = (c: Composition) => new THREE.Vector3(0, 0, -1).applyQuaternion(cameraPose(c, cam(c)).quaternion)

describe('follow', () => {
  it('turning follow on keeps the camera in place and turning it off leaves it where it was shown', () => {
    const [c, hero] = base()
    const on = setFollow(c, MAIN_CAMERA_ID, hero)
    expect(cam(on).followOffset).toEqual(p(-2, 2, 6))
    const moved = updateEntity(on, { kind: 'character', id: hero }, { position: p(5, 0, 1) })
    close(cameraPose(moved, cam(moved)).position, p(3, 2, 7))
    const off = setFollow(moved, MAIN_CAMERA_ID, '')
    expect(cam(off)).toMatchObject({ position: p(3, 2, 7), followTargetId: undefined, followOffset: undefined })
  })

  it('deleting the followed character leaves the camera where it was shown', () => {
    const [c, hero] = base()
    const moved = updateEntity(setFollow(c, MAIN_CAMERA_ID, hero), { kind: 'character', id: hero }, { position: p(5, 0, 1) })
    expect(cam(removeEntities(moved, [hero]))).toMatchObject({ position: p(3, 2, 7), followTargetId: undefined })
  })

  it('following drops the position keys and the path of the camera track', () => {
    const [c, hero] = base()
    let keyed = setKey(c, MAIN_CAMERA_ID, [], 0, 'Main', { position: p(0, 2, 6), fov: 40 })
    keyed = setKey(keyed, MAIN_CAMERA_ID, [], 2, 'Main', { position: p(1, 2, 6) })
    keyed = attachPath(keyed, MAIN_CAMERA_ID, 'line', [], 'Main', 'path')
    const on = setFollow(keyed, MAIN_CAMERA_ID, hero)
    const track = on.animation.cameraTracks[0] as CameraTrack
    expect(track.keyframes).toEqual([{ time: 0, fov: 40 }])
    expect(track.motionPathId).toBeUndefined()
    expect(on.animation.motionPaths).toEqual([])
  })

  it('position keys of a following camera hold the offset, and letting go turns them into places', () => {
    const [c, hero] = base()
    const walking = setKey(setKey(c, hero, [], 0, 'Main', { position: p(-5) }), hero, [], 8, 'Main', { position: p(5) })
    const on = setFollow(walking, MAIN_CAMERA_ID, hero)
    const keyed = setKey(setKey(on, MAIN_CAMERA_ID, [], 2, 'Main', { position: p(0, 2, 6) }), MAIN_CAMERA_ID, [], 6, 'Main', { position: p(6, 2, 6) })
    const at4 = sampleComposition(keyed, 4)
    expect(cam(at4).followOffset).toEqual(p(3, 2, 6))
    close(cameraPose(at4, cam(at4)).position, p(3, 2, 6))
    const off = setFollow(keyed, MAIN_CAMERA_ID, '')
    expect((off.animation.cameraTracks[0] as CameraTrack).keyframes.map((k) => k.position)).toEqual([p(-2.5, 2, 6), p(8.5, 2, 6)])
  })

  it('first person sits at eye height and looks where the character faces, still and on the timeline alike', () => {
    const [c, hero] = base()
    const on = setFollow(c, MAIN_CAMERA_ID, hero)
    const first = updateEntity(on, { kind: 'camera', id: MAIN_CAMERA_ID }, { followViewMode: 'firstPerson', followOffset: p(0, 1.2, 0) })
    close(cameraPose(first, cam(first)).position, p(2, 1.2, 0))
    close(forward(first), p(1, 0, 0))
    const sampled = sampleComposition(setKey(first, hero, [], 0, 'Main', { rotation: p(0, 90, 0) }), 0)
    close(cameraPose(sampled, cam(sampled)).position, p(2, 1.2, 0))
    close(cam(sampled).lookAt, p(3, 1.2, 0))
    expect(cam(sampled).lookAtTarget).toBe('')
  })

  it('a group is followed at the middle of its members, still and on the timeline alike', () => {
    const [c, hero] = base()
    const [withSecond, other] = addCharacter(c, 'mannequin', p(4, 0, 2))
    const [grouped, group] = groupEntities(withSecond, [{ kind: 'character', id: hero }, { kind: 'character', id: other }])!
    const on = setFollow(grouped, MAIN_CAMERA_ID, group)
    expect(cam(on).followOffset).toEqual(p(-3, 2, 5))
    const moved = updateEntity(on, { kind: 'character', id: other }, { position: p(6, 0, 2) })
    close(cameraPose(moved, cam(moved)).position, p(1, 2, 6))
    const sampled = sampleComposition(setKey(on, other, [], 0, 'Main', { position: p(6, 0, 2) }), 0)
    expect(cam(sampled).position).toEqual(p(1, 2, 6))
  })

  it('a third person camera on the timeline keeps its own look-at point', () => {
    const [c, hero] = base()
    const on = setFollow(c, MAIN_CAMERA_ID, hero)
    const sampled = sampleComposition(setKey(on, hero, [], 0, 'Main', { position: p(4, 0, 0) }), 0)
    expect(cam(sampled).position).toEqual(p(2, 2, 6))
    expect(cam(sampled).lookAt).toEqual(cam(on).lookAt)
  })
})

describe('camera editing', () => {
  beforeEach(() => {
    const [c] = base()
    useDirector.getState().open('n1', c)
    useTimeline.getState().set({ open: false, autoKey: false, time: 0 })
  })
  const now = () => useDirector.getState().composition!

  it('dragging a following camera changes its follow offset', () => {
    followWith(MAIN_CAMERA_ID, now().characters[0].id)
    applyTransform([{ id: MAIN_CAMERA_ID, position: p(2, 3, 4) }], false)
    expect(cam(now()).followOffset).toEqual(p(0, 3, 4))
    close(resolvedPosition(now(), cam(now())), p(2, 3, 4))
  })

  it('moving a camera with the gizmo unbinds its look target and keeps it facing the same way', () => {
    useDirector.getState().commit(updateEntity(now(), { kind: 'camera', id: MAIN_CAMERA_ID }, { lookAtTarget: now().characters[0].id }))
    const before = forward(now())
    applyTransform([{ id: MAIN_CAMERA_ID, position: p(1, 3, 8) }], false)
    expect(cam(now())).toMatchObject({ position: p(1, 3, 8), lookAtTarget: '', cameraQuaternion: undefined })
    expect(forward(now()).angleTo(before)).toBeLessThan(1e-3)
    expect(new THREE.Vector3(1, 3, 8).addScaledVector(before, 10).distanceTo(new THREE.Vector3().copy(cam(now()).lookAt))).toBeLessThan(1e-3)
  })

  it('turning a camera with the gizmo aims it ten units ahead and drops the roll', () => {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, 0.5, 0.4, 'YXZ'))
    applyTransform([{ id: MAIN_CAMERA_ID, rotation: p(0), quaternion: turn.toArray() as [number, number, number, number] }], false)
    const after = cam(now())
    expect(after).toMatchObject({ position: p(0, 2, 6), lookAtTarget: '', cameraQuaternion: undefined, cameraRotation: rotationOf(turn) })
    expect(forward(now()).angleTo(new THREE.Vector3(0, 0, -1).applyQuaternion(turn))).toBeLessThan(1e-3)
    expect(new THREE.Euler().setFromQuaternion(cameraPose(now(), after).quaternion, 'YXZ').z).toBeCloseTo(0)
  })

  it('switching the view mode recomputes the offset', () => {
    followWith(MAIN_CAMERA_ID, now().characters[0].id)
    setFollowMode(MAIN_CAMERA_ID, 'firstPerson')
    expect(cam(now()).followOffset).toEqual(p(0, 1.2, 0))
    setFollowMode(MAIN_CAMERA_ID, 'thirdPerson')
    expect(cam(now()).followOffset).toEqual(p(-2, 2, 6))
  })

  it('deleting the camera being looked through falls back to the first camera', () => {
    const [c, id] = addCamera(now())
    useDirector.getState().commit(c)
    useDirector.setState({ view: 'camera', activeCamera: id })
    useDirector.getState().commit(removeEntities(now(), [id]))
    expect(useDirector.getState()).toMatchObject({ view: 'camera', activeCamera: MAIN_CAMERA_ID })
    useDirector.getState().undo()
    expect(useDirector.getState().activeCamera).toBe(MAIN_CAMERA_ID)
  })

  it('a pasted camera lands on the spot at its own height, still looking at its point', () => {
    const [c, id] = addCamera(now(), { position: p(1, 3, 1), lookAt: p(1, 3, -4) })
    useDirector.getState().commit(c)
    useDirector.getState().select([id])
    copySelection()
    paste(p(6, 0, 6))
    const copy = now().cameras.at(-1)!
    expect(copy.position).toEqual(p(6, 3, 6))
    expect(copy.lookAt).toEqual(p(1, 3, -4))
  })
})

it('a view without a camera renders as the camera made from it will', () => {
  const root = new THREE.Group()
  root.scale.setScalar(3)
  root.rotation.set(0.2, 0.7, 0)
  root.position.set(1, 2, 3)
  root.updateMatrixWorld(true)
  const [c] = base()
  const pose = cameraPose(c, cam(c))
  const marker = new THREE.Group()
  marker.position.copy(pose.position)
  marker.quaternion.copy(pose.quaternion)
  root.add(marker)
  marker.updateMatrixWorld(true)
  const want = { position: marker.getWorldPosition(new THREE.Vector3()), quaternion: marker.getWorldQuaternion(new THREE.Quaternion()) }
  const quaternion = pose.quaternion.toArray() as [number, number, number, number]
  for (const from of [{ position: cam(c).position, lookAt: cam(c).lookAt, fov: 40 }, { position: cam(c).position, quaternion, fov: 40 }]) {
    const shot = cameraAt(from, root)
    close(shot.position, want.position)
    expect(shot.quaternion.angleTo(want.quaternion)).toBeLessThan(1e-6)
    expect(shot.fov).toBe(40)
  }
})

it('manual rotation keeps the direction the camera had', () => {
  const [c] = base()
  const after = updateEntity(c, { kind: 'camera', id: MAIN_CAMERA_ID }, { lookAtTarget: NO_TARGET, cameraRotation: rotationOf(cameraPose(c, cam(c)).quaternion) })
  expect(forward(after).angleTo(forward(c))).toBeLessThan(1e-3)
})

it('writes a rotation the way the original shows it: x tips down, y turns from +z toward +x', () => {
  const c = newComposition('Main')
  expect(rotationOf(cameraPose(c, cam(c)).quaternion)).toEqual({ x: 5.71, y: 180, z: 0 })
  const side = updateEntity(c, { kind: 'camera', id: MAIN_CAMERA_ID }, { position: p(-5, 1.5, 7.5), lookAt: p(0, 1.2, 1) })
  expect(rotationOf(cameraPose(side, cam(side)).quaternion)).toEqual({ x: 2.1, y: 142.43, z: 0 })
  const turned = updateEntity(c, { kind: 'camera', id: MAIN_CAMERA_ID }, { lookAtTarget: NO_TARGET, cameraRotation: { x: 0, y: 90, z: 0 } })
  close(forward(turned), p(1, 0, 0))
})
