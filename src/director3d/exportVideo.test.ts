import { describe, expect, it } from 'vitest'

import { exportSize } from '@/director3d/exportVideo'

describe('exportSize', () => {
  it('keeps the default sizes when no short side is chosen', () => {
    expect(exportSize(16 / 9)).toEqual({ width: 1280, height: 720 })
    expect(exportSize(1)).toEqual({ width: 1080, height: 1080 })
  })

  it('sizes by the chosen short side', () => {
    expect(exportSize(16 / 9, 480)).toEqual({ width: 854, height: 480 })
    expect(exportSize(9 / 16, 480)).toEqual({ width: 480, height: 854 })
    expect(exportSize(1, 480)).toEqual({ width: 480, height: 480 })
    expect(exportSize(4 / 3, 1080)).toEqual({ width: 1440, height: 1080 })
  })
})
