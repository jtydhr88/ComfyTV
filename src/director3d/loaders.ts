import * as THREE from 'three'
import { ColladaLoader } from 'three/examples/jsm/loaders/ColladaLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'

import { decryptAsset } from '@/utils/assetCipher'
import { mediaSrc } from '@/utils/mediaSrc'
import { share } from '@/director3d/three/dispose'

const cache = new Map<string, Promise<THREE.Object3D>>()
const manager = new THREE.LoadingManager()
export const arrived = new Set<() => void>()
manager.onProgress = () => {
  for (const f of arrived) f()
}

export const formatOf = (name: string) => name.split('?')[0].split('.').pop()?.toLowerCase() ?? ''

export async function loadGltf(url: string): Promise<GLTF> {
  const res = await fetch(mediaSrc(url))
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return new GLTFLoader(manager).parseAsync(await decryptAsset(await res.arrayBuffer()), THREE.LoaderUtils.extractUrlBase(url))
}

async function parse(url: string, format: string): Promise<THREE.Object3D> {
  if (format === 'glb' || format === 'gltf') return (await loadGltf(url)).scene
  if (format === 'fbx') return new FBXLoader(manager).loadAsync(mediaSrc(url))
  if (format === 'obj') return new OBJLoader(manager).loadAsync(mediaSrc(url))
  if (format === 'dae') return (await new ColladaLoader(manager).loadAsync(mediaSrc(url)))!.scene
  if (format === 'stl') return new THREE.Mesh(await new STLLoader(manager).loadAsync(mediaSrc(url)), new THREE.MeshStandardMaterial({ color: '#d7e7ff' }))
  throw new Error(`unsupported model format: ${format}`)
}

export function loadScene(url: string, format: string): Promise<THREE.Object3D> {
  let p = cache.get(url)
  if (!p) {
    p = parse(url, format).then((scene) => {
      share(scene)
      return scene
    })
    cache.set(url, p)
    p.catch(() => cache.delete(url))
  }
  return p
}

export async function loadModel(url: string, format: string): Promise<THREE.Object3D> {
  const model = cloneSkinned(await loadScene(url, format))
  const box = new THREE.Box3().setFromObject(model)
  const size = box.getSize(new THREE.Vector3())
  const k = 1.5 / Math.max(size.x, size.y, size.z, 1e-3)
  model.scale.multiplyScalar(k)
  const center = box.getCenter(new THREE.Vector3())
  model.position.set(-center.x * k, -box.min.y * k, -center.z * k)
  const holder = new THREE.Group()
  holder.add(model)
  holder.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (mesh.isMesh) for (const m of [mesh.material].flat()) m.side = THREE.DoubleSide
  })
  return holder
}
