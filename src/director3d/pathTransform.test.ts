import { describe, expect, it } from 'vitest'

import type { BezierPoint } from '@/director3d/model'
import { moveAnchor } from '@/director3d/pathKeys'
import { makePath } from '@/director3d/paths'
import { movePath, pathCenter, pathHeading, scalePath, turnPath } from '@/director3d/pathTransform'

const path = () => makePath([
  { anchor: { x: 0, y: 0, z: 0 }, out: { x: 1, y: 0, z: 0 }, handleMode: 'asymmetric' },
  { anchor: { x: 4, y: 0, z: 2 }, handleMode: 'vertex' },
], 0, 10, 'P', 'p')

describe('whole-path transforms', () => {
  it('centres on the bounding box of anchors and handles', () => {
    expect(pathCenter(path())).toEqual({ x: 2, y: 0, z: 1 })
    expect(pathHeading(path())).toBeCloseTo(63.4, 1)
  })

  it('moves, turns and scales every anchor and handle about the centre', () => {
    const moved = movePath(path(), { x: 1, y: 2, z: 0 })
    expect(moved.bezierPoints![0]).toMatchObject({ anchor: { x: 1, y: 2, z: 0 }, out: { x: 2, y: 2, z: 0 } })
    expect(moved.points[1]).toEqual({ x: 5, y: 2, z: 2 })
    const turned = turnPath(path(), { x: 0, y: 180, z: 0 })
    expect(turned.points).toEqual([{ x: 4, y: 0, z: 2 }, { x: 0, y: 0, z: 0 }])
    const scaled = scalePath(path(), { x: 2, y: 1, z: 1 })
    expect(scaled.points).toEqual([{ x: -2, y: 0, z: 0 }, { x: 6, y: 0, z: 2 }])
    expect(scaled.bezierPoints![0].out).toEqual({ x: 0, y: 0, z: 0 })
  })
})

describe('moveAnchor', () => {
  it('moves the point with its handles, and both ends of a closed path together', () => {
    const ring: BezierPoint[] = [0, 1, 2, 0].map((x, i) => ({ anchor: { x, y: 0, z: i === 2 ? 1 : 0 } }))
    const lifted = moveAnchor(ring, 3, { x: 0, y: 2, z: 0 })
    expect([lifted[0].anchor.y, lifted[3].anchor.y, lifted[1].anchor.y]).toEqual([2, 2, 0])
    expect(moveAnchor(path().bezierPoints!, 0, { x: 0, y: 1, z: 0 })[0].out).toEqual({ x: 1, y: 1, z: 0 })
  })
})
