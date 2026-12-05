import { describe, expect, it } from 'vitest'

import type { Prop } from '@/director3d/model'
import { seatUnder } from '@/director3d/seating'

const prop = (assetId: Prop['assetId'], x: number, z: number, rotation = 0, k = 1): Prop => ({
  id: assetId, label: assetId, assetId, position: { x, y: 0, z }, rotation: { x: 0, y: rotation, z: 0 }, scale: { x: 1, y: 1, z: 1 }, uniformScale: k, visible: true, locked: false,
})

describe('seats', () => {
  it('finds the seat top under a sitting character only', () => {
    const props = [prop('mesh_cube', 0, 0), prop('chair', 2, 0, 90, 1.5), prop('bench', -3, 0, 90)]
    const at = (x: number, z: number, pose = 'sit') => seatUnder({ pose: pose as 'sit', position: { x, y: 0, z } }, props)
    expect(at(2.1, 0.1)).toBeCloseTo(0.75)
    expect(at(2.1, 0.1, 'stand')).toBeUndefined()
    expect(at(0, 0)).toBeUndefined()
    expect(at(-3, 0.65)).toBeCloseTo(0.47)
    expect(at(-2.6, 0)).toBeUndefined()
  })
})
