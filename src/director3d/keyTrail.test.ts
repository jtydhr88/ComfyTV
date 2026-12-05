import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { keyTrail, shownAt } from '@/director3d/keyTrail'
import { MAIN_CAMERA_ID, newComposition, type CharacterTrack, type Composition } from '@/director3d/model'
import { attachPath, pathFromKeys } from '@/director3d/pathBind'
import { bezierPointsOf } from '@/director3d/paths'
import { sampleComposition } from '@/director3d/timeline'
import { setKey, trackFor } from '@/director3d/trackEdit'

const scene = (): Composition =>
  compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0 } }] }), newComposition('Main'), {}).composition

const keyed = () => {
  let c = scene()
  const id = c.characters[0].id
  c = setKey(c, id, ['position'], 1, 'Camera', { position: { x: 0, y: 0, z: 0 } })
  c = setKey(c, id, ['position'], 3, 'Camera', { position: { x: 4, y: 0, z: 0 } })
  return setKey(c, id, ['position'], 4, 'Camera', { position: { x: 4, y: 0, z: 2 } })
}

describe('keyTrail', () => {
  it('draws the keyed motion of a track without a path, with a dot per position key', () => {
    const c = keyed()
    const trail = keyTrail(c, trackFor(c.animation, c.characters[0].id)!)!
    expect(trail.keys.map((k) => k.time)).toEqual([1, 3, 4])
    expect(trail.line[0]).toEqual({ x: 0, y: 0, z: 0 })
    expect(trail.line.at(-1)).toEqual({ x: 4, y: 0, z: 2 })
    expect(trail.line).toContainEqual({ x: 4, y: 0, z: 0 })
  })

  it('has no trail for a path, a single key or a following camera', () => {
    const c = keyed()
    const id = c.characters[0].id
    const pathed = attachPath(c, id, 'line', undefined, 'Camera', 'Line')
    expect(keyTrail(pathed, trackFor(pathed.animation, id)!)).toBeNull()
    const one = setKey(setKey(c, id, ['position'], 3, 'Camera', { position: undefined }), id, ['position'], 4, 'Camera', { position: undefined })
    expect(keyTrail(one, trackFor(one.animation, id)!)).toBeNull()
    let cam = setKey(setKey(c, MAIN_CAMERA_ID, ['position'], 0, 'Camera'), MAIN_CAMERA_ID, ['position'], 2, 'Camera', { position: { x: 1, y: 2, z: 3 } })
    expect(keyTrail(cam, trackFor(cam.animation, MAIN_CAMERA_ID)!)).not.toBeNull()
    const aimed = setKey(cam, MAIN_CAMERA_ID, ['lookAt'], 2, 'Camera', { lookAt: { x: 0, y: 1, z: 0 } })
    expect(keyTrail(aimed, trackFor(aimed.animation, MAIN_CAMERA_ID)!)!.aims).toEqual([[{ x: 1, y: 2, z: 3 }, { x: 0, y: 1, z: 0 }]])
    expect(shownAt(aimed, trackFor(aimed.animation, MAIN_CAMERA_ID)!, 2)).toEqual({ x: 1, y: 2, z: 3 })
    expect(keyTrail(c, trackFor(c.animation, id)!)!.aims).toEqual([])
    cam = { ...cam, cameras: cam.cameras.map((e) => ({ ...e, followTargetId: id })) }
    expect(keyTrail(cam, trackFor(cam.animation, MAIN_CAMERA_ID)!)).toBeNull()
  })
})

describe('pathFromKeys', () => {
  it('turns the keys into a path timed by them, with the same motion at each key', () => {
    const c = keyed()
    const id = c.characters[0].id
    const out = pathFromKeys(c, id, 'Auto')
    const path = out.animation.motionPaths[0]
    expect([path.name, path.start, path.end, path.orientToPath]).toEqual(['Auto', 1, 4, false])
    expect(bezierPointsOf(path).map((p) => p.timeRatio)).toEqual([0, 2 / 3, 1].map((r) => Math.round(r * 1e6) / 1e6))
    expect((trackFor(out.animation, id)!.track as CharacterTrack).transformKeyframes.map((k) => k.time)).toEqual([1, 3, 4])
    for (const t of [1, 3, 4]) {
      const [a, b] = [sampleComposition(out, t).characters[0].position, sampleComposition(c, t).characters[0].position]
      expect([a.x, a.z]).toEqual([expect.closeTo(b.x, 5), expect.closeTo(b.z, 5)])
    }
  })
})
