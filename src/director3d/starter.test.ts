import { describe, expect, it } from 'vitest'

import { starterComposition } from '@/director3d/ops'
import { vec } from '@/director3d/model'

describe('a new desk', () => {
  it('starts with one person at the origin and the main camera', () => {
    const c = starterComposition('Main')
    expect(c.characters).toHaveLength(1)
    expect(c.characters[0].position).toEqual(vec())
    expect(c.cameras).toHaveLength(1)
  })
})
