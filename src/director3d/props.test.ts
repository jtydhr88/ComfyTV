import * as THREE from 'three'
import { expect, it } from 'vitest'

import { buildProp } from '@/director3d/props'

const size = (o: THREE.Object3D) => {
  const s = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3())
  return s.set(...(s.toArray().map((n) => Math.round(n * 1e4) / 1e4) as [number, number, number]))
}
const material = new THREE.MeshStandardMaterial()

it('builds props to the original sizes, a car and a bicycle running along x', () => {
  expect(size(buildProp('mesh_cube', material)).toArray()).toEqual([0.8, 0.8, 0.8])
  const car = size(buildProp('car', material))
  expect(car.x).toBeCloseTo(1.8, 6)
  expect(car.z).toBeLessThan(1.1)
  expect(size(buildProp('bicycle', material)).x).toBe(1.08)
  expect(size(buildProp('tree_small', material)).y).toBeCloseTo(1.59, 6)
  expect(size(buildProp('streetlamp', material)).y).toBeCloseTo(3.34, 6)
  expect(size(buildProp('wall_3m', material)).toArray()).toEqual([3, 2.4, 0.15])
  const bin = size(buildProp('trash_bin', material))
  expect([bin.x, bin.y]).toEqual([0.38, 0.645])
})

it('casts and takes no shadow, as in the original', () => {
  const meshes: THREE.Mesh[] = []
  for (const id of ['mesh_sphere', 'car', 'tree_large', 'bench'] as const) buildProp(id, material).traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
  expect(meshes.length).toBeGreaterThan(4)
  expect(meshes.some((m) => m.castShadow || m.receiveShadow)).toBe(false)
})
