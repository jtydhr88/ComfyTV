import { describe, expect, it } from 'vitest'

import { outlinePixels } from '@/director3d/outline'

describe('outline sheet', () => {
  it('draws the edge of a bright figure on a dark ground and leaves flat areas black', () => {
    const [w, h] = [8, 6]
    const gray = Array.from({ length: w * h }, (_, i) => (i % w >= 3 && i % w <= 5 && Math.floor(i / w) >= 1 && Math.floor(i / w) <= 4 ? 200 : 10))
    const out = outlinePixels(gray, w, h)
    const row = (y: number) => Array.from(out.slice(y * w, y * w + w), (v) => (v ? 1 : 0)).join('')
    expect(row(2)).toBe('00010100')
    expect(row(1)).toBe('00011100')
    expect(out.every((v) => v === 0 || v === 255)).toBe(true)
  })
})
