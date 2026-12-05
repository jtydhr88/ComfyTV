import * as THREE from 'three'
import { expect, it } from 'vitest'

import { NO_TARGET } from '@/director3d/cameraPose'
import { MAIN_CAMERA_ID, MAIN_CAMERA_TRACK_ID, newCamera, newComposition, type CameraTrack } from '@/director3d/model'
import { samplePath } from '@/director3d/paths'
import { setKey } from '@/director3d/trackEdit'
import type { Quat } from '@/director3d/vcam/rig'
import { importTake, simplify, Take, type Sample } from '@/director3d/vcam/take'

const still: Quat = [0, 0, 0, 1]
const yaw = (deg: number) => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(deg)).toArray() as Quat
const sample = (i: number, x: number, quaternion = still, fov = 50): Sample => ({ ms: i * 1000 / 30, pose: { position: { x, y: 1.5, z: 0 }, quaternion, fov } })

it('a straight dolly at a steady angle keeps only its two ends', () => {
  const done = simplify(Array.from({ length: 61 }, (_, i) => sample(i, i / 30)), 1)!
  expect(done.keys).toEqual([
    { time: 1, position: { x: 0, y: 1.5, z: 0 }, quaternion: still },
    { time: 3, position: { x: 2, y: 1.5, z: 0 }, quaternion: still },
  ])
  expect(done.length).toBeCloseTo(2, 6)
})

it('a corner, a pan and a zoom each add keys of their own', () => {
  const samples = Array.from({ length: 61 }, (_, i) => sample(i, i <= 30 ? i / 30 : 1, yaw(i <= 30 ? 0 : (i - 30) * 2), i < 45 ? 50 : 50 - (i - 45)))
  samples.forEach((s, i) => { if (i > 30) s.pose.position = { x: 1, y: 1.5, z: (i - 30) / 30 } })
  const { keys, path } = simplify(samples, 0)!
  expect(keys.filter((k) => k.position).map((k) => k.time)).toEqual([0, 1, 2])
  expect(keys.filter((k) => k.quaternion).map((k) => k.time)).toEqual([0, 1, 2])
  expect(keys.filter((k) => k.fov !== undefined).map((k) => k.time)).toEqual([0, 1.5, 2])
  expect(path.map((p) => p.timeRatio)).toEqual([0, 0.5, 1])
})

it('replaces the camera track and leaves the camera on the first frame with an editable path', () => {
  const c = setKey(newComposition('Main'), MAIN_CAMERA_ID, [], 0, 'Main track', { fov: 30 })
  const take = new Take(0.5)
  take.samples.push(...Array.from({ length: 31 }, (_, i) => sample(i, i / 15)))
  const out = importTake(c, take, MAIN_CAMERA_ID, 'Phone 1')!
  expect(out.cameras).toHaveLength(1)
  expect(out.cameras[0]).toMatchObject({ position: { x: 0, y: 1.5, z: 0 }, lookAtTarget: NO_TARGET, cameraQuaternion: still, fov: 50 })
  expect(out.animation.cameraTracks).toHaveLength(1)
  const track = out.animation.cameraTracks[0] as CameraTrack
  expect(track).toMatchObject({ id: c.animation.cameraTracks[0].id, name: 'Main track' })
  expect(out.animation.activeCameraTrackId).toBe(track.id)
  const path = out.animation.motionPaths.find((p) => p.id === track.motionPathId)!
  expect([path.start, path.end, path.orientToPath]).toEqual([0.5, 1.5, false])
  expect(samplePath(path, 0.5)!.position.x).toBeCloseTo(1, 3)
})

it('a take from another camera lands on the main camera track and leaves the other camera on its first frame, as the original', () => {
  const base = newComposition('Main')
  const side = newCamera('Side')
  const take = new Take(0)
  take.samples.push(...Array.from({ length: 31 }, (_, i) => sample(i, i / 15)))
  const out = importTake({ ...base, cameras: [...base.cameras, side] }, take, side.id, 'Phone 1')!
  expect(out.animation.cameraTracks.map((tr) => [tr.id, tr.targetId, tr.name])).toEqual([[MAIN_CAMERA_TRACK_ID, MAIN_CAMERA_ID, 'Phone 1']])
  expect(out.cameras[1].position).toEqual({ x: 0, y: 1.5, z: 0 })
  expect(out.cameras[0]).toEqual(base.cameras[0])
})

it('a take too short to play is dropped', () => {
  expect(simplify([sample(0, 0)], 0)).toBeNull()
})
