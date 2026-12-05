import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { keyEdit } from '@/director3d/keyEdit'
import { MAIN_CAMERA_ID, newComposition, type BezierPoint, type CameraTrack, type CharacterTrack, type Composition, type Vec3 } from '@/director3d/model'
import { removeEntities, updateEntity } from '@/director3d/ops'
import { attachPath, detachPath, movePathAt, patchPath } from '@/director3d/pathBind'
import { anchorTimes } from '@/director3d/pathKeys'
import { bezierPointsOf } from '@/director3d/paths'
import { sampleComposition } from '@/director3d/timeline'
import { moveKey, setKey, setSpeedCurve, trackFor } from '@/director3d/trackEdit'

const scene = (): Composition =>
  compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition

const line = (...xs: number[]): BezierPoint[] => xs.map((x) => ({ anchor: { x, y: 0, z: 0 }, handleMode: 'vertex' }))
const hero = (c: Composition) => trackFor(c.animation, c.characters[0].id)!.track as CharacterTrack
const positions = (c: Composition) => hero(c).transformKeyframes.filter((k) => k.position)
const shown = (c: Composition, t: number) => sampleComposition(c, t).characters[0].position
const close = (a: Vec3, b: Vec3) => [a.x, a.y, a.z].forEach((v, i) => expect(v).toBeCloseTo([b.x, b.y, b.z][i], 2))

describe('binding a path', () => {
  it('writes one position key per anchor, replacing the old ones and their speed segments', () => {
    let c = scene()
    const id = c.characters[0].id
    c = setKey(c, id, ['position'], 3, 'Camera', { position: { x: 9, y: 0, z: 9 } })
    c = setKey(c, id, ['rotation'], 3, 'Camera', { rotation: { x: 0, y: 45, z: 0 } })
    c = setSpeedCurve(c, trackFor(c.animation, id)!, 'position', [0, 3], { preset: 'easeIn', x1: 0.42, y1: 0, x2: 1, y2: 1 })
    const bound = attachPath(c, id, null, line(0, 1, 3), 'Camera', 'Pen')
    const path = bound.animation.motionPaths[0]
    expect(positions(bound).map((k) => k.time)).toEqual(anchorTimes(path))
    expect(positions(bound).map((k) => k.position!.x)).toEqual([0, 1, 3])
    expect(hero(bound).transformKeyframes.find((k) => k.rotation)).toMatchObject({ time: 3, rotation: { y: 45 } })
    expect(hero(bound).speedCurveSegments).toBeUndefined()
    const d = bound.animation.duration
    expect(anchorTimes(path)).toEqual([0, Math.round((d / 3) * 1000) / 1000, d])
    for (const k of positions(bound)) close(shown(bound, k.time), k.position!)
  })

  it('keys a camera at its own height and keeps its lookAt keys', () => {
    let c = scene()
    c = setKey(c, MAIN_CAMERA_ID, ['lookAt'], 1, 'Camera', { lookAt: { x: 1, y: 1, z: 1 } })
    const bound = attachPath(c, MAIN_CAMERA_ID, 'line', undefined, 'Camera', 'Line')
    const keys = (trackFor(bound.animation, MAIN_CAMERA_ID)!.track as CameraTrack).keyframes
    expect(keys.filter((k) => k.position).map((k) => k.position!.y)).toEqual([c.cameras[0].position.y, c.cameras[0].position.y])
    expect(keys.find((k) => k.lookAt)).toMatchObject({ time: 1 })
  })

  it('drops the path with the object it moves', () => {
    const c = scene()
    const bound = attachPath(c, c.characters[0].id, 'ring', undefined, 'Camera', 'Ring')
    expect(removeEntities(bound, [c.characters[0].id]).animation.motionPaths).toEqual([])
  })

  it('takes the position keys and speed segments away with the path', () => {
    const c = scene()
    const id = c.characters[0].id
    let bound = attachPath(c, id, null, line(0, 2), 'Camera', 'Pen')
    bound = setKey(bound, id, ['rotation'], 1, 'Camera', { rotation: { x: 0, y: 30, z: 0 } })
    bound = setSpeedCurve(bound, trackFor(bound.animation, id)!, 'position', anchorTimes(bound.animation.motionPaths[0]) as [number, number], { preset: 'easeIn', x1: 0.42, y1: 0, x2: 1, y2: 1 })
    expect(hero(bound).speedCurveSegments).toHaveLength(1)
    const gone = detachPath(bound, trackFor(bound.animation, id)!)
    expect(gone.animation.motionPaths).toEqual([])
    expect(positions(gone)).toEqual([])
    expect(hero(gone).speedCurveSegments).toBeUndefined()
    expect(hero(gone).transformKeyframes).toMatchObject([{ time: 1, rotation: { y: 30 } }])
  })
})

describe('preset shapes', () => {
  const twoD = (p: Vec3) => [Math.round(p.x * 1000) / 1000, Math.round(p.z * 1000) / 1000]
  const firstTwo = (c: Composition) => bezierPointsOf(c.animation.motionPaths.at(-1)!).slice(0, 2).map((b) => twoD(b.anchor))

  it('start where the object is shown now and run along its facing, and move the object there', () => {
    const commands = [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }, { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0.5, z: 0.5 } }]
    let c = compile(validate({ commands }), newComposition('Main'), {}).composition
    const [hero, box] = [c.characters[0].id, c.props[0].id]
    c = updateEntity(c, { kind: 'prop', id: box }, { rotation: { x: 0, y: 90, z: 0 } })
    c = setKey(setKey(c, hero, ['position'], 0, 'Camera', { position: { x: 0, y: 0, z: 0 } }), hero, ['position'], 2, 'Camera', { position: { x: 3, y: 0, z: 1 } })
    const walked = attachPath(c, hero, 'line', undefined, 'Camera', 'Line', 2)
    const yaw = (c.characters[0].rotation.y * Math.PI) / 180
    expect(firstTwo(walked)).toEqual([[3, 1], twoD({ x: 3 + 4 * Math.sin(yaw), y: 0, z: 1 + 4 * Math.cos(yaw) })])
    expect(twoD(walked.characters[0].position)).toEqual([3, 1])
    const p = c.props[0].position
    expect(firstTwo(attachPath(c, box, 'line', undefined, 'Camera', 'Line'))).toEqual([twoD(p), twoD({ ...p, x: p.x + 4 })])
    const cam = c.cameras[0]
    const look = { x: cam.lookAt.x - cam.position.x, z: cam.lookAt.z - cam.position.z }
    const k = 4 / Math.hypot(look.x, look.z)
    const shot = attachPath(c, cam.id, 'line', undefined, 'Camera', 'Line')
    expect(firstTwo(shot)).toEqual([twoD(cam.position), twoD({ x: cam.position.x + look.x * k, y: 0, z: cam.position.z + look.z * k })])
    expect(bezierPointsOf(shot.animation.motionPaths[0])[0].anchor.y).toBe(cam.position.y)
  })
})

describe('keys timing the path', () => {
  it('retimes the motion when a position key moves on the timeline', () => {
    const c = scene()
    const bound = attachPath(c, c.characters[0].id, null, line(0, 1, 3), 'Camera', 'Pen')
    const from = positions(bound)[1].time
    const moved = moveKey(bound, trackFor(bound.animation, c.characters[0].id)!, from, 8)
    expect(shown(moved, 8).x).toBeCloseTo(1)
    expect(shown(moved, 4).x).toBeCloseTo(0.5)
    expect(bezierPointsOf(moved.animation.motionPaths[0]).map((p) => p.timeRatio)).toEqual([0, 0.8, 1])
  })

  it('moves the first key later and the object waits at the first point', () => {
    const c = scene()
    const bound = attachPath(c, c.characters[0].id, null, line(0, 4), 'Camera', 'Pen')
    const moved = moveKey(bound, trackFor(bound.animation, c.characters[0].id)!, 0, 2)
    expect(shown(moved, 1).x).toBeCloseTo(0)
    expect(shown(moved, 6).x).toBeCloseTo(2)
  })

  it('keeps one key per anchor when the path is edited', () => {
    const c = scene()
    const bound = attachPath(c, c.characters[0].id, null, line(0, 1, 2, 3), 'Camera', 'Pen')
    const path = bound.animation.motionPaths[0]
    const fewer = patchPath(bound, { ...path, bezierPoints: line(0, 1, 3) })
    expect(positions(fewer).map((k) => k.position!.x)).toEqual([0, 1, 3])
    const shifted = patchPath(bound, { ...path, offset: { x: 0, y: 0, z: 2 } })
    expect(positions(shifted).every((k) => k.position!.z === 2)).toBe(true)
  })
})

describe('moving an object on its path', () => {
  it('moves the anchor at the playhead, or inserts one between anchors, and keys it', () => {
    const c = scene()
    const id = c.characters[0].id
    const bound = attachPath(c, id, null, line(0, 4), 'Camera', 'Pen')
    const d = bound.animation.duration
    const inserted = movePathAt(bound, id, d / 2, { x: 2, y: 0, z: 3 })!
    expect(bezierPointsOf(inserted.animation.motionPaths[0]).map((p) => p.anchor)).toEqual([{ x: 0, y: 0, z: 0 }, { x: 2, y: 0, z: 3 }, { x: 4, y: 0, z: 0 }])
    close(shown(inserted, d / 2), { x: 2, y: 0, z: 3 })
    expect(positions(inserted)).toHaveLength(3)
    const end = movePathAt(inserted, id, d, { x: 5, y: 0, z: 5 })!
    expect(bezierPointsOf(end.animation.motionPaths[0])).toHaveLength(3)
    close(shown(end, d), { x: 5, y: 0, z: 5 })
    expect(movePathAt(c, id, 1, { x: 1, y: 0, z: 1 })).toBeNull()
  })

  it('edits the path when the object is dragged instead of snapping back', () => {
    const c = scene()
    const id = c.characters[0].id
    const bound = attachPath(c, id, null, line(0, 4), 'Camera', 'Pen')
    const t = bound.animation.duration / 2
    const out = keyEdit(bound, updateEntity(bound, { kind: 'character', id }, { position: { x: 2, y: 0, z: 2 } }), t, false, 'Camera')
    expect(out.characters[0].position).toEqual(bound.characters[0].position)
    close(shown(out, t), { x: 2, y: 0, z: 2 })
  })

  it('moves both ends of a closed path together', () => {
    const c = scene()
    const id = c.characters[0].id
    const ring = attachPath(c, id, 'ring', undefined, 'Camera', 'Ring')
    const out = movePathAt(ring, id, 0, { x: 1, y: 0, z: -1 })!
    const points = bezierPointsOf(out.animation.motionPaths[0])
    expect(points[0].anchor).toEqual(points.at(-1)!.anchor)
    expect(points[0].anchor).toMatchObject({ x: 1, z: -1 })
  })
})
