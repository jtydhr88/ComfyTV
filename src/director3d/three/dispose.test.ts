import * as THREE from 'three'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { expect, it } from 'vitest'

import { disposeObject, releaseShared, share } from '@/director3d/three/dispose'

function watch(...resources: THREE.EventDispatcher<{ dispose: object }>[]) {
  const freed = new Set<unknown>()
  for (const r of resources) r.addEventListener('dispose', () => freed.add(r))
  return freed
}

function skinned() {
  const bone = new THREE.Bone()
  const mesh = new THREE.SkinnedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ map: new THREE.Texture(), normalMap: new THREE.Texture() }))
  mesh.add(bone)
  mesh.bind(new THREE.Skeleton([bone]))
  const root = new THREE.Group()
  root.add(mesh)
  return { root, mesh }
}

it('frees every texture slot, the skeleton and the shadow map of what it holds', () => {
  const { root, mesh } = skinned()
  const material = mesh.material as THREE.MeshStandardMaterial
  material.roughnessMap = new THREE.Texture()
  const light = new THREE.DirectionalLight()
  root.add(light)
  const freed = watch(mesh.geometry, material, material.map!, material.normalMap!, material.roughnessMap)
  let skeleton = false
  const dispose = mesh.skeleton.dispose.bind(mesh.skeleton)
  mesh.skeleton.dispose = () => { skeleton = true; dispose() }
  let shadow = false
  light.shadow.dispose = () => { shadow = true }
  disposeObject(root)
  expect(freed).toContain(mesh.geometry)
  expect(freed).toContain(material)
  expect(freed).toContain(material.map)
  expect(freed).toContain(material.normalMap)
  expect(freed).toContain(material.roughnessMap)
  expect(skeleton).toBe(true)
  expect(shadow).toBe(true)
})

it('leaves what a cached template shares with its clone and frees what the clone owns', () => {
  const template = skinned()
  share(template.root)
  const copy = clone(template.root)
  const mesh = copy.children[0] as THREE.SkinnedMesh
  const material = mesh.material as THREE.MeshStandardMaterial
  expect(mesh.geometry).toBe(template.mesh.geometry)
  const own = new THREE.MeshBasicMaterial({ map: new THREE.Texture() })
  copy.add(new THREE.Mesh(new THREE.PlaneGeometry(), own))
  const freed = watch(mesh.geometry, material, material.map!, own, own.map!)
  let skeleton = false
  mesh.skeleton.dispose = () => { skeleton = true }
  disposeObject(copy)
  expect([...freed]).toEqual([own.map, own])
  expect(skeleton).toBe(true)
})

it('keeps the geometry every sprite shares', () => {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.Texture() }))
  const freed = watch(sprite.geometry, sprite.material, sprite.material.map!)
  disposeObject(sprite)
  expect(freed.has(sprite.geometry)).toBe(false)
  expect(freed.has(sprite.material)).toBe(true)
  expect(freed.has(sprite.material.map)).toBe(true)
})

it('frees every shared template and the sprites\' geometry when the renderer goes', () => {
  const template = skinned()
  share(template.root)
  const sprite = new THREE.Sprite()
  const material = template.mesh.material as THREE.MeshStandardMaterial
  const freed = watch(template.mesh.geometry, material, material.map!, sprite.geometry)
  releaseShared()
  expect(freed.size).toBe(4)
})
