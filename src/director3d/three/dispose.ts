import * as THREE from 'three'

export const shared = new WeakSet<object>()
const templates = new Set<THREE.Object3D>()

const texturesOf = (m: THREE.Material) => Object.values(m).filter((v): v is THREE.Texture => v instanceof THREE.Texture)
const materialsOf = (o: THREE.Object3D) => [(o as THREE.Mesh).material ?? []].flat() as THREE.Material[]

function each(object: THREE.Object3D, visit: (r: { dispose: () => void }) => void) {
  object.traverse((o) => {
    const mesh = o as THREE.SkinnedMesh
    if (mesh.isSkinnedMesh) visit(mesh.skeleton)
    if (mesh.geometry && !(o as THREE.Sprite).isSprite) visit(mesh.geometry)
    for (const m of materialsOf(o)) for (const r of [...texturesOf(m), m]) visit(r)
  })
}

export function share(object: THREE.Object3D) {
  templates.add(object)
  each(object, (r) => shared.add(r))
}

export function disposeObject(object: THREE.Object3D) {
  object.traverse((o) => {
    if ((o as THREE.Light).isLight) (o as THREE.Light).dispose()
  })
  each(object, (r) => {
    if (!shared.has(r)) r.dispose()
  })
}

export function releaseShared() {
  for (const t of templates) each(t, (r) => r.dispose())
  new THREE.Sprite().geometry.dispose()
}
