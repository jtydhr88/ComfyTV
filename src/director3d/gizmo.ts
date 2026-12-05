import * as THREE from 'three'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'

import { HELPER_LAYER, onHelperLayer } from '@/director3d/markers'
import type { Vec3 } from '@/director3d/model'

export type TransformMode = 'translate' | 'rotate' | 'scale'

export interface TransformChange { id: string; position?: Vec3; rotation?: Vec3; quaternion?: [number, number, number, number]; scale?: Vec3; uniform?: boolean }

const R2D = THREE.MathUtils.RAD2DEG
const GIZMO_SIZE = 0.49
const r3 = (n: number) => Math.round(n * 1000) / 1000
const vec = (v: THREE.Vector3): Vec3 => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) })
const deg = (e: THREE.Euler): Vec3 => ({ x: r3(e.x * R2D), y: r3(e.y * R2D), z: r3(e.z * R2D) })

interface Member { id: string; object: THREE.Object3D; start: THREE.Matrix4 }

const spreadXZ = (p: THREE.Vector3, pivot: THREE.Vector3, s: THREE.Vector3) => new THREE.Vector3(pivot.x + (p.x - pivot.x) * s.x, p.y, pivot.z + (p.z - pivot.z) * s.z)

export function axisRatio(scale: THREE.Vector3, start: THREE.Vector3, axis: string) {
  let ratio = 1
  let most = -Infinity
  for (const k of ['x', 'y', 'z'] as const) {
    if (!axis.includes(k.toUpperCase()) || start[k] === 0) continue
    const r = scale[k] / start[k]
    const d = Math.abs(Math.log(Math.max(Math.abs(r), 1e-6)))
    if (d > most) [most, ratio] = [d, r]
  }
  return ratio
}

export class Gizmo {
  readonly controls: TransformControls
  private pivot = new THREE.Object3D()
  private members: Member[] = []
  private pivotStart = new THREE.Matrix4()
  private mode: TransformMode = 'translate'
  dragging = false
  private moved = false
  private shift = false
  private uniform = false
  private startScale = new THREE.Vector3()
  private trackShift = (e: PointerEvent) => { this.shift = e.shiftKey }

  constructor(camera: THREE.Camera, private dom: HTMLElement, root: THREE.Object3D, private emit: (changes: TransformChange[], transient: boolean) => void, onDragging: (on: boolean) => void) {
    dom.addEventListener('pointerdown', this.trackShift)
    dom.addEventListener('pointermove', this.trackShift)
    this.controls = new TransformControls(camera, dom)
    this.controls.setSize(GIZMO_SIZE)
    onHelperLayer(this.controls.getHelper())
    this.controls.getRaycaster().layers.enable(HELPER_LAYER)
    root.add(this.pivot)
    this.controls.addEventListener('dragging-changed', (e) => {
      this.dragging = !!e.value
      onDragging(this.dragging)
      if (this.dragging) this.begin()
      else if (this.moved) this.emit(this.changes(), false)
    })
    this.controls.addEventListener('objectChange', () => {
      this.moved = true
      const axis = this.controls.axis
      const object = this.members.length === 1 ? this.members[0].object : null
      this.uniform = !!object && this.mode === 'scale' && this.shift && !!axis && axis !== 'XYZ' && axis !== 'XYZE'
      if (object && this.uniform) {
        const k = axisRatio(object.scale, this.startScale, axis!)
        object.scale.copy(this.startScale).multiplyScalar(k)
      }
      this.emit(this.changes(), true)
    })
  }

  get helper() {
    return this.controls.getHelper()
  }

  setCamera(camera: THREE.Camera) {
    this.controls.camera = camera
  }

  setMode(mode: TransformMode) {
    this.mode = mode
    this.controls.setMode(mode)
    this.controls.showY = !(mode === 'scale' && this.members.length > 1)
  }

  setSnap(on: boolean) {
    this.controls.setTranslationSnap(on ? 1 : null)
  }

  setEnabled(on: boolean) {
    if (this.controls.enabled === on) return
    this.controls.enabled = on
    this.attach(this.members)
    this.controls.dispatchEvent({ type: 'change' })
  }

  attach(objects: { id: string; object: THREE.Object3D }[]) {
    if (this.dragging) return
    this.members = objects.map((o) => ({ id: o.id, object: o.object, start: new THREE.Matrix4() }))
    this.controls.showY = !(this.mode === 'scale' && objects.length > 1)
    if (!objects.length || !this.controls.enabled) return void this.controls.detach()
    if (objects.length === 1) return void this.controls.attach(objects[0].object)
    const box = new THREE.Box3()
    for (const o of objects) box.expandByObject(o.object)
    this.pivot.position.copy(box.isEmpty()
      ? objects.reduce((sum, o) => sum.add(o.object.position), new THREE.Vector3()).divideScalar(objects.length)
      : this.pivot.parent!.worldToLocal(box.getCenter(new THREE.Vector3())))
    this.pivot.rotation.set(0, 0, 0)
    this.pivot.scale.set(1, 1, 1)
    this.controls.attach(this.pivot)
  }

  private begin() {
    this.moved = false
    this.uniform = false
    if (this.members.length === 1) this.startScale.copy(this.members[0].object.scale)
    this.pivot.updateMatrix()
    this.pivotStart.copy(this.pivot.matrix)
    for (const m of this.members) {
      m.object.updateMatrix()
      m.start.copy(m.object.matrix)
    }
  }

  private changes(): TransformChange[] {
    const several = this.members.length > 1
    if (several) {
      this.pivot.updateMatrix()
      const delta = this.pivot.matrix.clone().multiply(this.pivotStart.clone().invert())
      const pivot = new THREE.Vector3().setFromMatrixPosition(this.pivotStart)
      for (const m of this.members) {
        if (this.mode !== 'scale') delta.clone().multiply(m.start).decompose(m.object.position, m.object.quaternion, m.object.scale)
        else {
          m.start.decompose(m.object.position, m.object.quaternion, m.object.scale)
          m.object.position.copy(spreadXZ(m.object.position, pivot, this.pivot.scale))
        }
      }
    }
    return this.members.map(({ id, object }) => {
      const position = vec(object.position)
      if (this.mode === 'translate' || (several && this.mode === 'scale')) return { id, position }
      if (this.mode === 'rotate') return { id, rotation: deg(object.rotation), quaternion: object.quaternion.toArray() as [number, number, number, number], ...(several && { position }) }
      return { id, scale: vec(object.scale), ...(this.uniform && { uniform: true }) }
    })
  }

  dispose() {
    this.dom.removeEventListener('pointerdown', this.trackShift)
    this.dom.removeEventListener('pointermove', this.trackShift)
    this.controls.detach()
    this.controls.dispose()
    this.pivot.removeFromParent()
  }
}
