import * as THREE from 'three'
import { expect, it } from 'vitest'

import { DirectorEngine } from '@/director3d/engine'

const fake = (aspect: number | null, kind: 'director' | 'camera' = 'director') => {
  const controls = { target: new THREE.Vector3(0, 0, -5) }
  const editorCamera = new THREE.PerspectiveCamera(50)
  return Object.assign(Object.create(DirectorEngine.prototype), {
    aspect, view: kind === 'camera' ? { kind, id: 'c' } : { kind }, host: { clientWidth: 1000, clientHeight: 724 }, controls, editorCamera, root: new THREE.Group(),
  }) as DirectorEngine
}

it('director view frames the ratio inside the viewport, clear of the toolbars', () => {
  expect(fake(null).guideRect()).toBeNull()
  const wide = fake(16 / 9).guideRect()!
  for (const [got, want] of [[wide.x, 55.556], [wide.y, 112], [wide.width, 888.889], [wide.height, 500]]) expect(got).toBeCloseTo(want, 2)
  const tall = fake(9 / 16).guideRect()!
  expect(tall.height).toBeCloseTo(500, 6)
  expect(tall.width).toBeCloseTo(281.25, 6)
})
