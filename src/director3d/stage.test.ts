import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { groundSet } from '@/director3d/stage'

describe('groundSet', () => {
  it('lays a see-through ground that writes depth and is drawn before the grid and axes in it, as the original', () => {
    const { ground, grid, axes } = groundSet()
    const m = ground.material as THREE.MeshStandardMaterial
    expect([m.transparent, m.opacity, m.depthWrite, m.color.getHexString()]).toEqual([true, 0.4, true, '0d1829'])
    expect([ground.geometry.parameters.width, ground.geometry.parameters.height]).toEqual([40, 40])
    expect([(grid.material as THREE.Material).opacity, grid.geometry.getAttribute('position').count]).toEqual([0.8, 84])
    const lines = axes.children as THREE.Line[]
    expect(lines.map((l) => (l.material as THREE.LineBasicMaterial).color.getHex())).toEqual([0xcc2233, 0x2255cc])
    expect([grid, ...lines].every((o) => o.id > ground.id)).toBe(true)
  })
})
