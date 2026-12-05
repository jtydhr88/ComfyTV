import { describe, expect, it } from 'vitest'

import { motionSeconds } from '@/director3d/motionLength'

describe('motionSeconds', () => {
  it('uses the longest video length that fits the timeline', () => {
    expect(motionSeconds(5)).toBe(5)
    expect(motionSeconds(9.5)).toBe(8)
    expect(motionSeconds(15)).toBe(15)
    expect(motionSeconds(3)).toBe(5)
  })
})
