import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { newComposition, type BezierPoint, type Composition } from '@/director3d/model'
import { autoHandles, drawStart, dropRepeats, extendAt, leadOut, smoothStroke } from '@/director3d/pathDraft'
import { removePicked } from '@/director3d/picked'
import { attachPath } from '@/director3d/pathBind'
import { setKey } from '@/director3d/trackEdit'

const scene = (): Composition =>
  compile(
    validate({
      commands: [
        { op: 'add_character', ref: 'hero', at: { x: 0.5, z: 0.5 } },
        { op: 'add_prop', ref: 'box', asset: 'cube', at: { x: -0.5, z: 0.5 } },
        { op: 'add_group', ref: 'pair', members: ['hero', 'box'] },
      ],
    }),
    newComposition('Main'),
    {},
  ).composition

const anchors = (...xs: number[]): BezierPoint[] => xs.map((x) => ({ anchor: { x, y: 0, z: 0 }, handleMode: 'vertex' }))

describe('drawStart', () => {
  it('starts at the object as shown at the current time, on the ground, facing its way', () => {
    const c = scene()
    const hero = c.characters[0]
    const start = drawStart(c, hero.id, 0)!
    expect(start.position).toMatchObject({ x: hero.position.x, y: 0, z: hero.position.z })
    const moved = setKey(setKey(c, hero.id, ['position'], 0, 'Camera'), hero.id, ['position'], 2, 'Camera', { position: { x: 5, y: 0, z: 2 } })
    expect(drawStart(moved, hero.id, 2)!.position.x).toBeCloseTo(5)
    expect(drawStart(c, c.characterGroups[0].id, 0)!.forward).toEqual({ x: 0, y: 0, z: 1 })
    expect(drawStart(c, 'missing', 0)).toBeNull()
  })

  it('starts a camera under the camera, looking where it looks', () => {
    const c = scene()
    const cam = c.cameras[0]
    const start = drawStart(c, cam.id, 0)!
    expect(start.position).toMatchObject({ x: cam.position.x, y: 0, z: cam.position.z })
    expect(start.forward.x).toBeCloseTo(cam.lookAt.x - cam.position.x)
  })
})

describe('leadOut', () => {
  it('gives the first anchor an out handle along the facing, a third of the first span at most 1.5', () => {
    const out = leadOut(anchors(0, 3), { x: 0, y: 0, z: 2 })
    expect(out[0]).toMatchObject({ out: { x: 0, z: 1 }, handleMode: 'asymmetric' })
    expect(leadOut(anchors(0, 30), { x: 0, y: 0, z: 1 })[0].out!.z).toBe(1.5)
    expect(leadOut(anchors(0), { x: 0, y: 0, z: 1 })).toHaveLength(1)
  })
})

describe('extendAt', () => {
  it('adds a point past the picked end and drops the time ratios', () => {
    const timed = anchors(0, 1).map((p, i) => ({ ...p, timeRatio: i }))
    const after = extendAt(timed, 1, { x: 3, y: 0, z: 0 })!
    expect([after.index, after.points.map((p) => p.anchor.x)]).toEqual([2, [0, 1, 3]])
    expect(after.points.every((p) => p.timeRatio === undefined)).toBe(true)
    const before = extendAt(anchors(0, 1), 0, { x: -2, y: 0, z: 0 })!
    expect([before.index, before.points.map((p) => p.anchor.x)]).toEqual([0, [-2, 0, 1]])
  })

  it('gives the new point a handle toward a curved end, and leaves middles and closed paths alone', () => {
    const curved: BezierPoint[] = [{ anchor: { x: 0, y: 0, z: 0 }, handleMode: 'symmetric' }, { anchor: { x: 3, y: 0, z: 0 }, handleMode: 'symmetric' }]
    expect(extendAt(curved, 1, { x: 6, y: 0, z: 0 })!.points[2]).toMatchObject({ in: { x: 5 }, handleMode: 'asymmetric' })
    expect(extendAt(anchors(0, 1, 2), 1, { x: 5, y: 0, z: 0 })).toBeNull()
    expect(extendAt(anchors(0, 1, 2, 0), 3, { x: 5, y: 0, z: 0 })).toBeNull()
  })
})

describe('smoothStroke', () => {
  it('keeps only the corners of a stroke and gives them handles a sixth of the way to the neighbours', () => {
    const v = (x: number, z: number) => ({ x, y: 0, z })
    const line = Array.from({ length: 40 }, (_, i) => v(i * 0.1, i % 2 ? 0.05 : 0))
    expect(smoothStroke(line).map((p) => p.anchor)).toEqual([line[0], line[39]])
    const corner = [...Array.from({ length: 21 }, (_, i) => v(i * 0.2, 0)), ...Array.from({ length: 20 }, (_, i) => v(4, (i + 1) * 0.2))]
    const out = smoothStroke(corner)
    expect(out.map((p) => p.anchor)).toEqual([v(0, 0), v(4, 0), v(4, 4)])
    expect(out[1].out).toEqual({ x: 4 + 4 / 6, y: 0, z: 4 / 6 })
    expect([out[0].in, out[2].out]).toEqual([undefined, undefined])
  })
})

describe('autoHandles', () => {
  it('rounds clicked pen points into a curve and keeps the handles a drag gave a point', () => {
    const v = (x: number, z: number) => ({ x, y: 0, z })
    const dragged: BezierPoint = { anchor: v(4, 4), in: v(3, 4), out: v(5, 4), handleMode: 'symmetric' }
    const out = autoHandles([{ anchor: v(0, 0) }, { anchor: v(4, 0) }, dragged])
    expect(out[1]).toEqual({ anchor: v(4, 0), in: { x: 4 - 4 / 6, y: 0, z: -4 / 6 }, out: { x: 4 + 4 / 6, y: 0, z: 4 / 6 }, handleMode: 'asymmetric' })
    expect([out[0].in, out[0].handleMode]).toEqual([undefined, 'asymmetric'])
    expect(out[2]).toEqual(dragged)
  })
})

describe('dropRepeats', () => {
  it('drops the anchor a double-click adds on top of the last one', () => {
    expect(dropRepeats(anchors(0, 2, 2.01)).map((p) => p.anchor.x)).toEqual([0, 2])
  })
})

describe('removePicked', () => {
  it('removes a picked point, or the whole path when two points are left', () => {
    const c = scene()
    const hero = c.characters[0].id
    const withPath = attachPath(c, hero, null, anchors(0, 1, 2), 'Camera', 'Pen')
    const pathId = withPath.animation.motionPaths[0].id
    const fewer = removePicked(withPath, { kind: 'point', pathId, index: 1 })
    expect(fewer.animation.motionPaths[0].bezierPoints!.map((p) => p.anchor.x)).toEqual([0, 2])
    expect(removePicked(fewer, { kind: 'point', pathId, index: 0 }).animation.motionPaths).toEqual([])
    expect(removePicked(withPath, { kind: 'path', pathId, editing: false }).animation.motionPaths).toEqual([])
  })
})
