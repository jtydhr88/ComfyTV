import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { depthRange } from '@/director3d/depthPass'

describe('depthRange', () => {
  it('spans the staged objects as seen from the camera', () => {
    const r = depthRange(new THREE.Vector3(0, 0, 10), new THREE.Sphere(new THREE.Vector3(), 2), 1)
    expect(r.near).toBeCloseTo(7.8)
    expect(r.far).toBeCloseTo(13.2)
  })

  it('keeps a minimum depth when the scene is tiny or the camera sits inside it', () => {
    const r = depthRange(new THREE.Vector3(0, 0, 0.5), new THREE.Sphere(new THREE.Vector3(), 0.1), 4)
    expect(r.near).toBe(0)
    expect(r.far).toBeGreaterThanOrEqual(4)
  })
})
