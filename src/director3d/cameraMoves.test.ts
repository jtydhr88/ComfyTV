import { describe, expect, it } from 'vitest'

import { applyCameraMove, CAMERA_MOVES, cameraMove } from '@/director3d/cameraMoves'
import { arcPoints } from '@/director3d/cameraPath'
import { MAIN_CAMERA_ID, MAX_DURATION, newCamera, newComposition, type CameraTrack, type Composition, type Vec3 } from '@/director3d/model'
import { anchorTimes, isClosed } from '@/director3d/pathKeys'
import { bezierPointsOf } from '@/director3d/paths'
import { sampleComposition, trackPath } from '@/director3d/timeline'
import { setKey, setSpeedCurve, trackFor } from '@/director3d/trackEdit'

const track = (c: Composition) => trackFor(c.animation, MAIN_CAMERA_ID)!.track as CameraTrack
const times = (c: Composition) => track(c).keyframes.map((k) => k.time)
const boundPath = (c: Composition) => trackPath(track(c), c.animation.motionPaths)

describe('applyCameraMove', () => {
  it('replaces the keys with a two second move from the playhead', () => {
    const c = setKey(newComposition('Main'), MAIN_CAMERA_ID, ['position'], 0.5, 'Camera')
    const [moved, start] = applyCameraMove(c, 'pushIn', false, 3, 'Camera', 'Path')!
    expect(start).toBe(3)
    expect(times(moved)).toEqual([3, 5])
    expect(moved.animation.duration).toBe(c.animation.duration)
    expect(moved.animation.activeCameraTrackId).toBe(track(moved).id)
  })

  it('starts from the pose shown at that time', () => {
    let c = setKey(newComposition('Main'), MAIN_CAMERA_ID, ['position'], 0, 'Camera', { position: { x: 0, y: 1, z: 4 } })
    c = setKey(c, MAIN_CAMERA_ID, ['position'], 4, 'Camera', { position: { x: 4, y: 1, z: 4 } })
    const [moved] = applyCameraMove(c, 'pedestalUp', false, 2, 'Camera', 'Path')!
    expect(track(moved).keyframes[0].position).toEqual(sampleComposition(c, 2).cameras[0].position)
  })

  it('extends the timeline up to the limit and refuses when no time is left', () => {
    const c = newComposition('Main')
    const [moved] = applyCameraMove(c, 'orbit', false, c.animation.duration - 0.5, 'Camera', 'Path')!
    expect(moved.animation.duration).toBe(c.animation.duration + 1.5)
    const full = { ...c, animation: { ...c.animation, duration: MAX_DURATION } }
    expect(times(applyCameraMove(full, 'pushIn', false, MAX_DURATION - 1, 'Camera', 'Path')![0])).toEqual([MAX_DURATION - 1, MAX_DURATION])
    expect(applyCameraMove(full, 'pushIn', false, MAX_DURATION - 0.05, 'Camera', 'Path')).toBeNull()
  })

  it('moves the main camera whichever camera is selected, as the original', () => {
    const c = { ...newComposition('Main'), cameras: [...newComposition('Main').cameras, newCamera('Side')] }
    const [moved] = applyCameraMove(c, 'orbit', false, 0, 'Camera', 'Path')!
    expect(moved.animation.cameraTracks.map((tr) => tr.targetId)).toEqual([MAIN_CAMERA_ID])
  })

  it('matches the original numbers for every preset', () => {
    const pose = { position: { x: 0, y: 2, z: 10 }, lookAt: { x: 0, y: 1, z: 0 }, fov: 50 }
    const ends = Object.fromEntries(CAMERA_MOVES.map((m) => {
      const r = cameraMove(m, pose, 1, 2)
      return [m, [r.keyframes.length, r.interpolation, r.keyframes.at(-1)!.position, r.end]]
    }))
    const lift = Math.max(0.75, 0.35 * Math.hypot(0, 1, 10))
    expect(CAMERA_MOVES).toEqual(['orbit', 'halfArc', 'pushIn', 'pullOut', 'pedestalUp', 'truckRight', 'spiralUp'])
    expect(ends.orbit).toEqual([5, 'catmullRom', { x: 0, y: 2, z: 10 }, 3])
    expect(ends.halfArc[0]).toBe(4)
    expect((ends.halfArc[2] as Vec3).z).toBeCloseTo(-10, 2)
    expect(ends.pushIn).toEqual([2, 'linear', { x: 0, y: 1.65, z: 6.5 }, 3])
    expect(ends.pullOut).toEqual([2, 'linear', { x: 0, y: 2.35, z: 13.5 }, 3])
    expect(ends.pedestalUp[2]).toEqual({ x: 0, y: Math.round((2 + lift) * 1000) / 1000, z: 10 })
    expect(ends.truckRight[2]).toEqual({ x: Math.round(-lift * 1000) / 1000, y: 2, z: 10 })
    expect(ends.spiralUp.slice(0, 2)).toEqual([5, 'catmullRom'])
    expect((ends.spiralUp[2] as Vec3).y).toBeCloseTo(2 + lift, 3)
  })

  it('appends after the last key without rewriting it and clears segment curves', () => {
    let c = setKey(newComposition('Main'), MAIN_CAMERA_ID, ['position'], 0, 'Camera', { position: { x: 0, y: 1, z: 4 } })
    c = setKey(c, MAIN_CAMERA_ID, ['position', 'fov'], 2, 'Camera', { position: { x: 1, y: 1, z: 4 }, fov: 30 })
    c = setSpeedCurve(c, trackFor(c.animation, MAIN_CAMERA_ID)!, 'position', [0, 2], { preset: 'easeIn', x1: 0.42, y1: 0, x2: 1, y2: 1 })
    const [moved, start] = applyCameraMove(c, 'pushIn', true, 7, 'Camera', 'Path')!
    expect(start).toBe(2)
    expect(times(moved)).toEqual([0, 2, 4])
    expect(track(moved).keyframes[1]).toEqual(track(c).keyframes[1])
    expect(track(moved).speedCurveSegments).toBeUndefined()
  })

  it('lays an editable path through the preset keys, bound to the main camera', () => {
    const c = newComposition('Main')
    const [moved] = applyCameraMove(c, 'orbit', false, 1, 'Camera', 'Path')!
    const path = boundPath(moved)!
    const points = bezierPointsOf(path)
    expect(moved.animation.motionPaths).toHaveLength(1)
    expect([path.name, path.start, path.end, path.orientToPath]).toEqual(['Path', 1, 3, false])
    expect(points.map((p) => p.anchor)).toEqual(track(moved).keyframes.map((k) => k.position))
    expect(anchorTimes(path)).toEqual([1, 1.5, 2, 2.5, 3])
    expect(isClosed(points)).toBe(true)
    expect(points.every((p) => p.handleMode === 'symmetric')).toBe(true)
    expect([points[0].in, points[4].out]).toEqual([undefined, undefined])
    const aim = track(moved).keyframes[0].lookAt!
    const radius = (t: number) => { const p = sampleComposition(moved, t).cameras[0].position; return Math.hypot(p.x - aim.x, p.z - aim.z) }
    expect(radius(1.25)).toBeCloseTo(radius(1), 2)
    expect(sampleComposition(moved, 2).cameras[0].position.z).toBeCloseTo(track(moved).keyframes[2].position!.z, 3)
  })

  it('keeps straight moves as two corner anchors and half arcs open', () => {
    const c = newComposition('Main')
    const line = bezierPointsOf(boundPath(applyCameraMove(c, 'truckRight', false, 0, 'Camera', 'Path')![0])!)
    expect(line.map((p) => [p.handleMode, p.in, p.out])).toEqual([['vertex', undefined, undefined], ['vertex', undefined, undefined]])
    const arc = bezierPointsOf(boundPath(applyCameraMove(c, 'halfArc', false, 0, 'Camera', 'Path')![0])!)
    expect(arc).toHaveLength(4)
    expect(isClosed(arc)).toBe(false)
  })

  it('replaces the earlier preset path when applied again', () => {
    const [once] = applyCameraMove(newComposition('Main'), 'orbit', false, 0, 'Camera', 'Path')!
    const [twice] = applyCameraMove(once, 'pushIn', false, 4, 'Camera', 'Path')!
    expect(twice.animation.motionPaths).toHaveLength(1)
    expect(boundPath(twice)!.id).not.toBe(boundPath(once)!.id)
    expect(bezierPointsOf(boundPath(twice)!)).toHaveLength(2)
    expect(times(twice)).toEqual([4, 6])
  })

  it('appends onto the earlier path, sharing the joining anchor', () => {
    const [once] = applyCameraMove(newComposition('Main'), 'halfArc', false, 0, 'Camera', 'Path')!
    const [twice] = applyCameraMove(once, 'pushIn', true, 0, 'Camera', 'Path')!
    const path = boundPath(twice)!
    expect(path.id).toBe(boundPath(once)!.id)
    expect(bezierPointsOf(path)).toHaveLength(5)
    expect(anchorTimes(path)).toEqual(times(twice))
    expect(times(twice)).toEqual([0, 0.667, 1.333, 2, 4])
  })

  it('builds the earlier part from plain keys when appending to a track without a path', () => {
    let c = setKey(newComposition('Main'), MAIN_CAMERA_ID, ['position'], 0, 'Camera', { position: { x: 0, y: 1, z: 4 } })
    c = setKey(c, MAIN_CAMERA_ID, ['position'], 1, 'Camera', { position: { x: 2, y: 1, z: 4 } })
    const path = boundPath(applyCameraMove(c, 'pedestalUp', true, 0, 'Camera', 'Path')![0])!
    expect(bezierPointsOf(path).map((p) => p.anchor.y)).toEqual([1, 1, expect.any(Number)])
    expect(anchorTimes(path)).toEqual([0, 1, 3])
  })
})

describe('arcPoints', () => {
  it('bends each span as a circle segment around the centre', () => {
    const r = 3
    const anchors = [0, 1, 2].map((i) => ({ x: Math.cos((i * Math.PI) / 2) * r, y: 0, z: Math.sin((i * Math.PI) / 2) * r }))
    const points = arcPoints(anchors, { x: 0, y: 0, z: 0 })!
    const k = (4 / 3) * Math.tan(Math.PI / 8) * r
    expect(points[0].out!.x).toBeCloseTo(r)
    expect(points[0].out!.z).toBeCloseTo(k)
    expect(points[1].in!.x).toBeCloseTo(k)
    expect(arcPoints(anchors.slice(0, 2), { x: 0, y: 0, z: 0 })).toBeNull()
    expect(arcPoints([anchors[0], { x: 3, y: 0, z: 0.1 }, { x: 3, y: 0, z: 0.2 }], { x: 0, y: 0, z: 0 })).toBeNull()
  })
})
