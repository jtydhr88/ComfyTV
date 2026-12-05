import { describe, expect, it } from 'vitest'

import type { BezierPoint } from '@/director3d/model'
import { anchorRatio, lineSpot, makePath, polyline, setAnchorMode, splitAt } from '@/director3d/paths'

const at = (x: number, z = 0) => ({ x, y: 0, z })
const straight: BezierPoint[] = [at(0), at(1), at(4)].map((anchor) => ({ anchor, handleMode: 'vertex' }))

describe('setAnchorMode', () => {
  it('drops handles for vertex and rebuilds a third of the way to each neighbour otherwise', () => {
    const asym = setAnchorMode(straight, 1, 'asymmetric')
    expect(asym[1].handleMode).toBe('asymmetric')
    expect(asym[1].in!.x).toBeCloseTo(2 / 3)
    expect(asym[1].out!.x).toBeCloseTo(2)
    expect(asym[0]).toBe(straight[0])
    expect(setAnchorMode(asym, 1, 'vertex')[1]).toMatchObject({ handleMode: 'vertex', in: undefined, out: undefined })
  })

  it('mirrors the out handle for symmetric', () => {
    const sym = setAnchorMode(straight, 1, 'symmetric')[1]
    expect(sym.out!.x).toBeCloseTo(2)
    expect(sym.in!.x).toBeCloseTo(0)
    const end = setAnchorMode(straight, 0, 'symmetric')[0]
    expect(end.in).toBeUndefined()
    expect(end.out!.x).toBeCloseTo(1 / 3)
  })

  it('keeps handles a point already has', () => {
    const shaped: BezierPoint[] = [straight[0], { anchor: at(1), out: at(1, 1), handleMode: 'vertex' }, straight[2]]
    const kept = setAnchorMode(shaped, 1, 'asymmetric')[1]
    expect(kept.in!.x).toBeCloseTo(2 / 3)
    expect(kept.out).toBe(shaped[1].out)
  })
})

describe('inserting on a path', () => {
  it('splits the segment under the hit sample, not a ratio of the sample count', () => {
    const line = polyline(makePath(straight, 0, 1))
    const index = line.findIndex((p) => p.x >= 2.5) - 1
    const spot = lineSpot(straight, index)
    expect(spot.segment).toBe(1)
    const { points, index: added } = splitAt(straight, spot.segment, spot.t)
    expect(added).toBe(2)
    expect(points).toHaveLength(4)
    expect(points[2].anchor.x).toBeCloseTo(2.5, 1)
  })

  it('reads the start of a segment from the previous one', () => {
    expect(lineSpot(straight, 96)).toEqual({ segment: 1, t: 1 / 192 })
  })
})

describe('anchorRatio', () => {
  it('uses arc length, or the time ratios when the path has them', () => {
    expect(anchorRatio(straight, 1)).toBeCloseTo(0.25)
    expect(anchorRatio(straight, 2)).toBe(1)
    const timed = straight.map((p, i) => ({ ...p, timeRatio: [0, 0.5, 1][i] }))
    expect(anchorRatio(timed, 1)).toBe(0.5)
  })
})
