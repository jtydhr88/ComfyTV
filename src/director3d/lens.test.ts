import { describe, expect, it } from 'vitest'

import { focalToFov, fovToFocal, nearestLens } from '@/director3d/lens'

describe('lens', () => {
  it('converts focal length to vertical field of view on a full-frame sensor', () => {
    expect(focalToFov(50)).toBe(27)
    expect(focalToFov(24)).toBe(53.1)
    expect(focalToFov(135)).toBe(10.2)
  })

  it('round-trips through the field of view', () => {
    expect(Math.round(fovToFocal(focalToFov(35)))).toBe(35)
  })

  it('picks the closest standard lens', () => {
    expect(nearestLens(50)).toBe(24)
    expect(nearestLens(27)).toBe(50)
    expect(nearestLens(5)).toBe(135)
  })
})
