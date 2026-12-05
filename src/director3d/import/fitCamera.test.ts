import { describe, expect, it } from 'vitest'

import { applyImport, parseScene } from '@/director3d/import/parse'
import { newComposition } from '@/director3d/model'

describe('AI picture import camera', () => {
  it('moves the camera so people are as tall in frame as in the picture', () => {
    const data = parseScene({
      characters: [{ bodyType: 'mannequin', position: { x: 0, y: 0, z: 0 }, imageBBox: [0.4, 0.1, 0.6, 0.9] }],
      cameras: [{ position: { x: 0, y: 1.6, z: 12 }, lookAt: { x: 0, y: 1, z: 0 }, fov: 50 }],
    })!
    const { composition } = applyImport(newComposition('Camera'), data, 'replace')
    const cam = composition.cameras[0]
    const ch = composition.characters[0]
    const height = 1.75 * ch.scale.y
    const depth = Math.hypot(cam.position.x - ch.position.x, cam.position.y - (ch.position.y + height / 2), cam.position.z - ch.position.z)
    const share = height / (2 * depth * Math.tan((cam.fov * Math.PI) / 360))
    expect(share).toBeGreaterThan(0.7)
    expect(share).toBeLessThan(0.9)
    expect(cam.position.z).toBeLessThan(12)
  })
})
