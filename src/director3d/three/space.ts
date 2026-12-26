import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

import type { SpaceSettings } from '@/director3d/model'
import { mediaSrc } from '@/utils/mediaSrc'

export interface SpaceHost {
  root: THREE.Group
  editorCamera: THREE.PerspectiveCamera
  controls: OrbitControls
  canvas: HTMLCanvasElement
  setSpace: (object: THREE.Object3D | null) => void
  invalidate: () => void
}

const DOWN = new THREE.Vector3(0, -1, 0)
const EYE = 1.6
const deg = THREE.MathUtils.degToRad

function unlit(scene: THREE.Object3D) {
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return
    const old = o.material as THREE.MeshStandardMaterial
    o.material = new THREE.MeshBasicMaterial({ map: old.map, vertexColors: !old.map && !!o.geometry.attributes.color, side: THREE.DoubleSide })
    old.dispose()
  })
}

function floorBelow(scene: THREE.Object3D): number {
  const ray = new THREE.Raycaster()
  const heights: number[] = []
  const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3())
  for (const r of [0, 0.1, 0.2].map((f) => f * Math.max(size.x, size.z))) {
    for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * Math.PI * 2
      ray.set(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), DOWN)
      const hit = ray.intersectObject(scene, true)[0]
      if (hit) heights.push(hit.point.y)
    }
  }
  heights.sort((a, b) => a - b)
  const floor = heights[Math.floor(heights.length / 2)]
  return floor < 0 ? floor : -EYE
}

export class SpaceController {
  private url = ''
  private object: THREE.Object3D | null = null
  private saved: { position: THREE.Vector3; target: THREE.Vector3; fov: number; near: number; far: number; zoom: boolean; pan: boolean; speed: number } | null = null

  constructor(private host: SpaceHost) {}

  async sync(settings: SpaceSettings | undefined) {
    const url = settings?.url ?? ''
    if (url !== this.url) {
      this.url = url
      this.clear()
      if (!url) return
      const scene = (await new GLTFLoader().loadAsync(mediaSrc(url))).scene
      if (url !== this.url) return
      unlit(scene)
      scene.updateMatrixWorld(true)
      scene.scale.setScalar(EYE / -floorBelow(scene))
      scene.position.y = EYE
      const group = new THREE.Group()
      group.name = 'PanoramaSpace'
      group.add(scene)
      this.object = group
      this.host.setSpace(group)
      this.enter()
    }
    if (this.object && settings) {
      const { position: p, rotation: r, scale: s } = settings
      this.object.position.set(p.x, p.y, p.z)
      this.object.rotation.set(deg(r.x), deg(r.y), deg(r.z))
      this.object.scale.set(s.x, s.y, s.z)
    }
  }

  groundAt(x: number, z: number, y = 0): number | null {
    if (!this.object) return null
    const root = this.host.root
    root.updateMatrixWorld(true)
    const origin = root.localToWorld(new THREE.Vector3(x, y + 1.2, z))
    const below = root.localToWorld(new THREE.Vector3(x, y, z)).sub(origin).normalize()
    const hit = new THREE.Raycaster(origin, below).intersectObject(this.object, true)[0]
    return hit ? root.worldToLocal(hit.point.clone()).y : null
  }

  private wheel = (e: WheelEvent) => {
    e.preventDefault()
    const camera = this.host.editorCamera
    camera.fov = THREE.MathUtils.clamp(camera.fov * (e.deltaY > 0 ? 1.08 : 0.926), 25, 110)
    camera.updateProjectionMatrix()
    this.host.invalidate()
  }

  private enter() {
    const { editorCamera: camera, controls, root, canvas } = this.host
    this.saved ??= {
      position: camera.position.clone(), target: controls.target.clone(), fov: camera.fov, near: camera.near, far: camera.far,
      zoom: controls.enableZoom, pan: controls.enablePan, speed: controls.rotateSpeed,
    }
    root.updateMatrixWorld(true)
    camera.position.copy(root.localToWorld(new THREE.Vector3(0, EYE, 0.05)))
    controls.target.copy(root.localToWorld(new THREE.Vector3(0, EYE, 0)))
    Object.assign(camera, { fov: 75, near: 0.01, far: 1000 })
    camera.updateProjectionMatrix()
    Object.assign(controls, { enableZoom: false, enablePan: false, rotateSpeed: -0.4 })
    canvas.addEventListener('wheel', this.wheel, { passive: false })
  }

  private clear() {
    if (!this.object) return
    this.object.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      o.geometry.dispose()
      ;(o.material as THREE.MeshBasicMaterial).map?.dispose()
      ;(o.material as THREE.Material).dispose()
    })
    this.object = null
    this.host.setSpace(null)
    const { editorCamera: camera, controls, canvas } = this.host
    canvas.removeEventListener('wheel', this.wheel)
    if (!this.saved) return
    const s = this.saved
    camera.position.copy(s.position)
    controls.target.copy(s.target)
    Object.assign(camera, { fov: s.fov, near: s.near, far: s.far })
    camera.updateProjectionMatrix()
    Object.assign(controls, { enableZoom: s.zoom, enablePan: s.pan, rotateSpeed: s.speed })
    this.saved = null
  }

  dispose() {
    this.url = ''
    this.clear()
  }
}
