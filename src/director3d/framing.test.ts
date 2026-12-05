import { expect, it } from 'vitest'

import { frameIn, partFov, shotFov } from '@/director3d/framing'

it('cuts the frame as the original does: centred, 96 px clear at the sides, 224 px over and under', () => {
  expect(frameIn(1000, 724, null)).toBeNull()
  const wide = frameIn(1038, 950, 16 / 9)!
  expect(wide.width).toBeCloseTo(942, 6)
  expect(wide.height).toBeCloseTo(529.875, 6)
  expect(wide.x).toBeCloseTo(48, 6)
  const tall = frameIn(1000, 724, 9 / 16)!
  expect([tall.width, tall.height, tall.y]).toEqual([281.25, 500, 112])
})

it('a shot with a ratio sees the frame part of the camera angle, about 1.8 times tighter on a wide screen', () => {
  expect(partFov(50, 100, 100)).toBeCloseTo(50, 9)
  const fov = shotFov(50, 16 / 9, 1038, 950)
  expect(fov).toBeCloseTo(29.2, 1)
  expect(Math.tan((25 * Math.PI) / 180) / Math.tan((fov / 2) * (Math.PI / 180))).toBeCloseTo(950 / 529.875, 6)
  expect(shotFov(50, null, 1038, 950)).toBe(50)
})
