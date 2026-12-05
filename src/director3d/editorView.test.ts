import * as THREE from 'three'
import { expect, it } from 'vitest'

import { viewPose } from '@/director3d/editorView'

const scaled = (v: { x: number; y: number; z: number }) => new THREE.Vector3(v.x * 3, v.y * 3, v.z * 3)
const from = { position: new THREE.Vector3(4, 5, 6), target: new THREE.Vector3(1, 1, 2) }

it('opens on the main camera pose and resets to a low front view of the origin, in scene units', () => {
  const start = viewPose('start', from, scaled)
  expect(start.position.toArray()).toEqual([0, 6.6000000000000005, 30])
  expect(start.target.toArray()).toEqual([0, 3.5999999999999996, 0])
  const reset = viewPose('default', from, scaled)
  expect(reset.target.toArray()).toEqual([0, 0, 0])
  expect(reset.position.toArray()).toEqual([0, 3.5999999999999996, 30])
})

it('top and front keep the point looked at and the distance to it, however close', () => {
  const near = { position: new THREE.Vector3(1, 1, 3), target: new THREE.Vector3(1, 1, 2) }
  const top = viewPose('top', near, scaled)
  expect(top.target.toArray()).toEqual([1, 1, 2])
  expect(top.position.distanceTo(top.target)).toBeCloseTo(1, 9)
  expect(top.position.y).toBeCloseTo(2, 5)
  const front = viewPose('front', from, scaled)
  expect(front.position.toArray()).toEqual([1, 1, 2 + from.position.distanceTo(from.target)])
})
