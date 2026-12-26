import type { SparkRenderer, SplatMesh } from '@sparkjsdev/spark'
import * as THREE from 'three'
import { create } from '@/director3d/host/zustand'

import { groundHeight, type GroundField } from '@/director3d/three/groundField'
import { mediaSrc } from '@/utils/mediaSrc'

export const SPLAT_FORMATS = ['ply', 'splat', 'spz', 'ksplat']
export type GroundStatus = 'idle' | 'building' | 'ready' | 'failed'
export type SplatView = 'view' | 'shot'

export const useSplat = create<{ loading: boolean; failed: boolean; ground: GroundStatus }>(() => ({ loading: false, failed: false, ground: 'idle' }))

const MAX_CENTERS = 300000
const spark = () => import('@sparkjsdev/spark')

export class SplatSpace {
  readonly group = new THREE.Group()
  private mesh: SplatMesh | null = null
  private sparks = new Map<SplatView, SparkRenderer>()
  private field: GroundField | null = null
  private worker: Worker | null = null
  private timers: number[] = []
  private debug: THREE.Mesh | null = null
  private key = ''

  constructor(private scene: THREE.Scene, private root: THREE.Object3D, private renderer: THREE.WebGLRenderer, private changed: () => void) {
    this.group.name = 'GaussianSplatSceneSpace'
    this.group.frustumCulled = false
  }

  async load(url: string, name: string, shDegree: number) {
    const key = `${url}:${name}:${shDegree}`
    if (key === this.key) return
    this.key = key
    this.clear()
    useSplat.setState({ loading: true, failed: false, ground: 'idle' })
    try {
      const { SplatMesh } = await spark()
      const mesh = new SplatMesh({ url: mediaSrc(url), fileName: name })
      await mesh.initialized
      if (key !== this.key) return mesh.dispose()
      mesh.maxSh = shDegree
      this.mesh = mesh
      this.group.add(mesh)
      this.root.add(this.group)
      useSplat.setState({ loading: false })
      this.changed()
      this.rebuildSoon()
    } catch {
      if (key === this.key) useSplat.setState({ loading: false, failed: true })
    }
  }

  async attach(view: SplatView) {
    if (this.sparks.has(view)) return this.sparks.get(view)!
    const { SparkRenderer } = await spark()
    const s = new SparkRenderer({ renderer: this.renderer, onDirty: this.changed })
    this.sparks.set(view, s)
    this.scene.add(s)
    return s
  }

  use(view: SplatView) {
    for (const [v, s] of this.sparks) s.visible = v === view
  }

  async settle(view: SplatView, camera: THREE.Camera) {
    if (!this.mesh) return
    const s = await this.attach(view)
    this.use(view)
    await s.update({ scene: this.scene, camera })
  }

  get active() {
    return !!this.mesh
  }

  setTransform(position: THREE.Vector3Like, rotationDeg: THREE.Vector3Like, scale: THREE.Vector3Like) {
    const d = THREE.MathUtils.degToRad
    const before = this.group.matrix.clone()
    this.group.position.copy(position)
    this.group.rotation.set(d(rotationDeg.x), d(rotationDeg.y), d(rotationDeg.z))
    this.group.scale.copy(scale)
    this.group.updateMatrix()
    if (this.mesh && !before.equals(this.group.matrix)) this.rebuildSoon()
  }

  rebuildSoon() {
    for (const t of this.timers) clearTimeout(t)
    this.timers = [window.setTimeout(() => this.rebuild(), 300), window.setTimeout(() => this.rebuild(), 2700)]
  }

  rebuild() {
    const mesh = this.mesh
    if (!mesh) return
    useSplat.setState({ ground: 'building' })
    this.root.updateMatrixWorld(true)
    const toRoot = new THREE.Matrix4().copy(this.root.matrixWorld).invert().multiply(mesh.matrixWorld)
    const total = mesh.packedSplats?.numSplats ?? MAX_CENTERS
    const step = Math.max(1, Math.ceil(total / MAX_CENTERS))
    const centers = new Float32Array(Math.ceil(total / step) * 3)
    const v = new THREE.Vector3()
    let k = 0
    mesh.forEachSplat((i, center) => {
      if (i % step || k + 3 > centers.length) return
      v.copy(center).applyMatrix4(toRoot)
      centers[k++] = v.x
      centers[k++] = v.y
      centers[k++] = v.z
    })
    this.worker?.terminate()
    const worker = new Worker(new URL('./groundWorker.ts', import.meta.url), { type: 'module' })
    this.worker = worker
    worker.onmessage = (e: MessageEvent<{ field?: GroundField; error?: string }>) => {
      worker.terminate()
      if (this.worker !== worker) return
      this.worker = null
      this.field = e.data.field ?? null
      useSplat.setState({ ground: this.field ? 'ready' : 'failed' })
      if (this.debug) this.showGround(true)
      this.changed()
    }
    const data = centers.slice(0, k)
    worker.postMessage(data, [data.buffer])
  }

  groundAt(x: number, z: number): number | null {
    return this.field ? groundHeight(this.field, x, z) : null
  }

  showGround(on: boolean) {
    if (this.debug) {
      this.debug.removeFromParent()
      this.debug.geometry.dispose()
      ;(this.debug.material as THREE.Material).dispose()
      this.debug = null
      this.changed()
    }
    const f = this.field
    if (!on || !f) return
    const geometry = new THREE.PlaneGeometry((f.cols - 1) * f.cellSize, (f.rows - 1) * f.cellSize, f.cols - 1, f.rows - 1)
    geometry.rotateX(-Math.PI / 2)
    const pos = geometry.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) pos.setY(i, f.heights[i] + 0.01)
    geometry.translate(f.originX + f.cellSize / 2 + ((f.cols - 1) * f.cellSize) / 2, 0, f.originZ + f.cellSize / 2 + ((f.rows - 1) * f.cellSize) / 2)
    this.debug = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#35d0ff', wireframe: true, transparent: true, opacity: 0.5 }))
    this.root.add(this.debug)
    this.changed()
  }

  private clear() {
    for (const t of this.timers) clearTimeout(t)
    this.worker?.terminate()
    this.worker = null
    this.field = null
    this.showGround(false)
    this.mesh?.removeFromParent()
    this.mesh?.dispose()
    this.mesh = null
    this.group.removeFromParent()
  }

  unload() {
    this.key = ''
    this.clear()
    useSplat.setState({ loading: false, failed: false, ground: 'idle' })
  }

  dispose() {
    this.unload()
    for (const s of this.sparks.values()) {
      s.removeFromParent()
      s.dispose()
    }
    this.sparks.clear()
  }
}
