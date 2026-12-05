import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { MAIN_CAMERA_ID, MAIN_CAMERA_TRACK_ID, newComposition, type CameraTrack, type CharacterTrack, type Composition, type PropTrack } from '@/director3d/model'
import { sampleComposition } from '@/director3d/timeline'
import {
  deleteKey, deleteProperty, ensureTrack, groupCenter, keyable, moveKey, newTrack, patchTrack, removeTrack, setKey, setSpeedCurve, trackFor, trackKind, tracksOf,
} from '@/director3d/trackEdit'
import { attachPath, detachPath } from '@/director3d/pathBind'

const scene = (): Composition =>
  compile(
    validate({
      commands: [
        { op: 'add_character', ref: 'hero', at: { x: 0, z: 0.5 } },
        { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: 0.5, z: 0.5 } },
        { op: 'add_camera', ref: 'side', shot_size: 'full', side: 'left' },
        { op: 'add_group', ref: 'pair', members: ['hero', 'box'] },
      ],
    }),
    newComposition('Main'),
    {},
  ).composition

const ids = (c: Composition) => ({ hero: c.characters[0].id, box: c.props[0].id, side: c.cameras[1].id, pair: c.characterGroups[0].id })
const character = (c: Composition, id: string) => trackFor(c.animation, id)!.track as CharacterTrack
const keyed = (c: Composition, id: string) => trackFor(c.animation, id)!.track as PropTrack | CameraTrack

describe('ensureTrack', () => {
  it('creates one track per target and reuses it', () => {
    const c = scene()
    const { hero, box, pair } = ids(c)
    const [withHero, ref] = ensureTrack(c, hero, 'Camera')!
    expect(ref.kind).toBe('character')
    expect((ref.track as CharacterTrack).autoWalk).toBe(true)
    expect(ensureTrack(withHero, hero, 'Camera')![0]).toBe(withHero)
    expect(ensureTrack(c, box, 'Camera')![1].kind).toBe('prop')
    expect(ensureTrack(c, pair, 'Camera')![1].kind).toBe('group')
    expect(ensureTrack(c, 'missing', 'Camera')).toBeNull()
    expect(c.animation.characterTracks).toEqual([])
  })

  it('keeps one camera track, on the main camera; other cameras get none', () => {
    const c = scene()
    const { side } = ids(c)
    const [next, ref] = ensureTrack(c, MAIN_CAMERA_ID, 'Camera')!
    expect(ref.track.id).toBe(MAIN_CAMERA_TRACK_ID)
    expect((ref.track as CameraTrack).name).toBe('Camera')
    expect(next.animation.activeCameraTrackId).toBe(MAIN_CAMERA_TRACK_ID)
    expect(ensureTrack(next, side, 'Camera')).toBeNull()
    expect(setKey(next, side, ['fov'], 0, 'Camera', { fov: 21 })).toBe(next)
    expect([keyable(c, side), keyable(c, MAIN_CAMERA_ID), keyable(c, ids(c).hero)]).toEqual([false, true, true])
    expect(tracksOf(next.animation).map((r) => r.kind)).toEqual(['camera'])
  })

  it('starts a group track from the button with a position key at 0 on the group centre', () => {
    const c = scene()
    const { hero, pair, side } = ids(c)
    const [next, ref] = newTrack(c, pair, 'Camera')!
    expect((ref.track as PropTrack).keyframes).toEqual([{ time: 0, position: groupCenter(c, pair) }])
    expect(next.animation.groupTracks[0].memberOffsets).toBeUndefined()
    expect(sampleComposition(next, 3).characters[0].position).toEqual(c.characters[0].position)
    expect((newTrack(c, hero, 'Camera')![1].track as CharacterTrack).transformKeyframes).toEqual([])
    expect([trackKind(c, side), trackKind(c, pair), trackKind(c, 'missing')]).toEqual(['camera', 'group', null])
  })

  it('lists groups first, then characters, props and cameras', () => {
    const c = scene()
    const { hero, box, pair } = ids(c)
    const all = [MAIN_CAMERA_ID, box, hero, pair].reduce((acc, id) => ensureTrack(acc, id, 'Camera')![0], c)
    expect(tracksOf(all.animation).map((r) => r.kind)).toEqual(['group', 'character', 'prop', 'camera'])
  })
})

describe('speed curves', () => {
  it('drops a whole-track curve for a segment curve and ignores it once any segment exists', () => {
    const c = scene()
    const { box } = ids(c)
    const easeIn = { preset: 'easeIn' as const, x1: 0.42, y1: 0, x2: 1, y2: 1 }
    let k = c
    for (const time of [0, 2]) k = setKey(k, box, [], time, 'Camera', { position: { x: time, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 } })
    const whole = patchTrack(k, trackFor(k.animation, box)!, { speedCurve: easeIn })
    const at1 = (x: Composition) => sampleComposition(x, 1).props[0].position.x
    expect(at1(whole)).toBeLessThan(0.9)
    const seg = setSpeedCurve(whole, trackFor(whole.animation, box)!, 'rotation', [0, 2], easeIn)
    expect(keyed(seg, box).speedCurve).toBeUndefined()
    expect(at1(seg)).toBeCloseTo(1)
    const both = patchTrack(seg, trackFor(seg.animation, box)!, { speedCurve: easeIn })
    expect(at1(both)).toBeCloseTo(1)
  })
})

describe('keys', () => {
  it('reads the keyed values from the scene', () => {
    const c = scene()
    const { hero, box, pair } = ids(c)
    const posed = setKey(c, hero, ['position', 'pose'], 2, 'Camera')
    expect(character(posed, hero).transformKeyframes).toEqual([{ time: 2, position: c.characters[0].position }])
    expect(character(posed, hero).poseKeyframes).toEqual([{ time: 2, jointAngles: c.characters[0].jointAngles }])
    expect(keyed(setKey(c, box, ['rotation', 'scale'], 1, 'Camera'), box).keyframes).toEqual([{ time: 1, rotation: c.props[0].rotation, scale: c.props[0].scale }])
    const cam = keyed(setKey(c, MAIN_CAMERA_ID, ['position', 'lookAt', 'fov', 'quaternion'], 0, 'Camera'), MAIN_CAMERA_ID).keyframes[0]
    expect(cam).toEqual({ time: 0, position: c.cameras[0].position, lookAt: c.cameras[0].lookAt, fov: c.cameras[0].fov })
    const center = keyed(setKey(c, pair, ['position'], 0, 'Camera'), pair).keyframes[0] as { position: { x: number } }
    expect(center.position.x).toBeCloseTo((c.characters[0].position.x + c.props[0].position.x) / 2)
    expect(setKey(c, 'missing', ['position'], 0, 'Camera')).toBe(c)
  })

  it('keys the value shown at the playhead, not the base value', () => {
    const c = scene()
    const { hero, pair } = ids(c)
    let next = setKey(c, hero, ['position'], 0, 'Camera', { position: { x: 0, y: 0, z: 0 } })
    next = setKey(next, hero, ['position'], 2, 'Camera', { position: { x: 2, y: 0, z: 0 } })
    next = setKey(next, hero, ['position'], 1, 'Camera')
    expect(character(next, hero).transformKeyframes.map((k) => k.position!.x)).toEqual([0, 1, 2])
    let cam = setKey(c, MAIN_CAMERA_ID, ['fov'], 0, 'Camera', { fov: 20 })
    cam = setKey(setKey(cam, MAIN_CAMERA_ID, ['fov'], 2, 'Camera', { fov: 40 }), MAIN_CAMERA_ID, ['fov'], 1, 'Camera')
    expect((keyed(cam, MAIN_CAMERA_ID) as CameraTrack).keyframes.map((k) => k.fov)).toEqual([20, 30, 40])
    let group = setKey(c, pair, ['position'], 0, 'Camera', { position: { x: 0, y: 0, z: 0 } })
    group = setKey(setKey(group, pair, ['position'], 2, 'Camera', { position: { x: 4, y: 0, z: 0 } }), pair, ['position'], 1, 'Camera')
    expect((keyed(group, pair).keyframes[1] as { position: { x: number } }).position.x).toBeCloseTo(2)
  })

  it('takes given values, merges keys at one time, deletes and moves them', () => {
    const c = scene()
    const { hero, box } = ids(c)
    let next = setKey(c, hero, ['position'], 1, 'Camera', { position: { x: 1, y: 0, z: 1 } })
    next = setKey(next, hero, ['rotation'], 1, 'Camera', { rotation: { x: 0, y: 90, z: 0 } })
    next = setKey(next, hero, ['pose'], 3, 'Camera')
    expect(character(next, hero).transformKeyframes).toEqual([{ time: 1, position: { x: 1, y: 0, z: 1 }, rotation: { x: 0, y: 90, z: 0 } }])

    const moved = moveKey(next, trackFor(next.animation, hero)!, 1, 4)
    expect(character(moved, hero).transformKeyframes[0].time).toBe(4)
    expect(character(moved, hero).poseKeyframes[0].time).toBe(3)

    const lessOne = deleteKey(next, trackFor(next.animation, hero)!, 'rotation', 1)
    expect(character(lessOne, hero).transformKeyframes).toEqual([{ time: 1, position: { x: 1, y: 0, z: 1 }, rotation: undefined }])
    const none = deleteKey(lessOne, trackFor(lessOne.animation, hero)!, 'position', 1)
    expect(character(none, hero).transformKeyframes).toEqual([])
    expect(character(deleteKey(next, trackFor(next.animation, hero)!, 'pose', 3), hero).poseKeyframes).toEqual([])

    let props = setKey(c, box, ['position'], 2, 'Camera')
    props = setKey(props, box, ['position'], 0, 'Camera', { position: { x: 9, y: 0, z: 9 } })
    expect(keyed(props, box).keyframes.map((k) => k.time)).toEqual([0, 2])
    expect(keyed(moveKey(props, trackFor(props.animation, box)!, 0, 5), box).keyframes.map((k) => k.time)).toEqual([2, 5])
    expect(keyed(deleteKey(props, trackFor(props.animation, box)!, 'position', 2), box).keyframes.map((k) => k.time)).toEqual([0])
  })

  it('moves one property of a key and merges it into a key at the new time, but a camera key moves whole', () => {
    const c = scene()
    const { box } = ids(c)
    let props = setKey(c, box, ['position', 'scale'], 1, 'Camera')
    props = setKey(props, box, ['rotation'], 3, 'Camera')
    const moved = (keyed(moveKey(props, trackFor(props.animation, box)!, 1, 3, 'scale'), box) as PropTrack).keyframes
    expect(moved.map((k) => [k.time, !!k.position, !!k.rotation, !!k.scale])).toEqual([[1, true, false, false], [3, false, true, true]])
    const cam = setKey(c, MAIN_CAMERA_ID, ['position', 'fov'], 1, 'Camera')
    expect(keyed(moveKey(cam, trackFor(cam.animation, MAIN_CAMERA_ID)!, 1, 2, 'fov'), MAIN_CAMERA_ID).keyframes).toEqual([{ ...keyed(cam, MAIN_CAMERA_ID).keyframes[0], time: 2 }])
  })
})

describe('deleteProperty', () => {
  it('deletes every key of one property and unbinds the path with the position', () => {
    const c = scene()
    const { hero, box } = ids(c)
    let next = setKey(setKey(c, hero, ['position', 'rotation'], 0, 'Camera'), hero, ['position', 'pose'], 2, 'Camera')
    next = attachPath(next, hero, 'line', undefined, 'Camera', 'Line')
    const noRotation = character(deleteProperty(next, trackFor(next.animation, hero)!, 'rotation'), hero)
    expect(noRotation.transformKeyframes.map((k) => [k.time, !!k.position, !!k.rotation])).toEqual([[0, true, false], [c.animation.duration, true, false]])
    expect(noRotation.motionPathId).toBeDefined()
    const noPosition = deleteProperty(next, trackFor(next.animation, hero)!, 'position')
    expect(character(noPosition, hero).transformKeyframes.map((k) => k.time)).toEqual([0])
    expect(character(noPosition, hero).motionPathId).toBeUndefined()
    expect(noPosition.animation.motionPaths).toEqual([])
    expect(character(deleteProperty(next, trackFor(next.animation, hero)!, 'pose'), hero).poseKeyframes).toEqual([])
    const props = setKey(setKey(c, box, ['scale'], 0, 'Camera'), box, ['scale', 'position'], 1, 'Camera')
    expect(keyed(deleteProperty(props, trackFor(props.animation, box)!, 'scale'), box).keyframes.map((k) => k.time)).toEqual([1])
  })
})

describe('tracks', () => {
  it('patches and removes a track with its path and active state', () => {
    const c = scene()
    const { hero } = ids(c)
    const withPath = attachPath(setKey(c, hero, ['position'], 0, 'Camera'), hero, 'ring', undefined, 'Camera', 'Ring')
    const ref = trackFor(withPath.animation, hero)!
    expect(withPath.animation.motionPaths).toHaveLength(1)
    expect(ref.track.motionPathId).toBe(withPath.animation.motionPaths[0].id)
    expect(trackFor(patchTrack(withPath, ref, { interpolation: 'catmullRom' }).animation, hero)!.track.interpolation).toBe('catmullRom')

    const detached = detachPath(withPath, ref)
    expect(detached.animation.motionPaths).toEqual([])
    expect(trackFor(detached.animation, hero)!.track.motionPathId).toBeUndefined()

    const removed = removeTrack(withPath, ref)
    expect(removed.animation.characterTracks).toEqual([])
    expect(removed.animation.motionPaths).toEqual([])

    const walked = setKey(setKey(c, hero, ['position'], 3, 'Camera', { position: { x: 3, y: 0, z: 1 } }), hero, ['position'], 1, 'Camera', { position: { x: 1, y: 0, z: 1 } })
    const left = removeTrack(walked, trackFor(walked.animation, hero)!)
    expect(left.characters[0].position).toEqual({ x: 1, y: 0, z: 1 })
  })
})

describe('camera paths', () => {
  it('moves a camera along its path', () => {
    const c = attachPath(scene(), MAIN_CAMERA_ID, 'line', undefined, 'Camera', 'Line')
    const at = (time: number) => sampleComposition(c, time).cameras[0].position
    expect(at(c.animation.duration / 2)).not.toEqual(at(0))
    expect(at(c.animation.duration).y).toBe(c.cameras[0].position.y)
  })

  it('keeps a drawn path at the height of the camera', () => {
    const base = scene()
    const y = base.cameras[0].position.y
    const drawn = [{ anchor: { x: 0, y: 0, z: 0 }, out: { x: 1, y: 0, z: 0 } }, { anchor: { x: 3, y: 0, z: 1 }, in: { x: 2, y: 0, z: 1 } }]
    const c = attachPath(base, MAIN_CAMERA_ID, null, drawn, 'Camera', 'Pen')
    const points = c.animation.motionPaths[0].bezierPoints!
    expect(points.flatMap((p) => [p.anchor.y, p.in?.y, p.out?.y]).filter((v) => v !== undefined)).toEqual([y, y, y, y])
    expect(sampleComposition(c, c.animation.duration / 2).cameras[0].position.y).toBe(y)
    const { hero } = ids(base)
    expect(attachPath(base, hero, null, drawn, 'Camera', 'Pen').animation.motionPaths[0].bezierPoints![0].anchor.y).toBe(0)
  })
})
