import * as THREE from 'three'
import { mediaSrc } from '@/utils/mediaSrc'

const BASE_RADIUS = 500

export class PanoramaSky {
  readonly mesh: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>
  private url = ''
  pending = 0

  constructor(parent: THREE.Object3D, private loaded: () => void) {
    const geometry = new THREE.SphereGeometry(BASE_RADIUS, 60, 30)
    geometry.scale(-1, 1, 1)
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ depthWrite: false }))
    this.mesh.name = 'PanoramaSky'
    this.mesh.renderOrder = -1
    this.mesh.visible = false
    parent.add(this.mesh)
  }

  set(url: string, rotationY: number, radius: number) {
    this.mesh.rotation.y = THREE.MathUtils.degToRad(rotationY)
    this.mesh.scale.setScalar(THREE.MathUtils.clamp(radius, 10, 500) / BASE_RADIUS)
    if (url === this.url) return
    this.url = url
    this.mesh.material.map?.dispose()
    this.mesh.material.map = null
    this.mesh.visible = false
    if (!url) return
    this.pending++
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    loader.load(mediaSrc(url), (texture) => {
      this.pending--
      if (url !== this.url) return texture.dispose()
      texture.colorSpace = THREE.SRGBColorSpace
      this.mesh.material.map = texture
      this.mesh.material.needsUpdate = true
      this.mesh.visible = true
      this.loaded()
    }, undefined, () => { this.pending-- })
  }

  dispose() {
    this.mesh.material.map?.dispose()
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
    this.mesh.removeFromParent()
  }
}
