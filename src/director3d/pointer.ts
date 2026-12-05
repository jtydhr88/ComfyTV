import * as THREE from 'three'

import type { DirectorEngine, EngineEvents } from '@/director3d/engine'
import { HELPER_LAYER } from '@/director3d/markers'
import type { Vec3 } from '@/director3d/model'
import { pickable } from '@/director3d/selection'

const r3 = (n: number) => Math.round(n * 1000) / 1000

export class ScenePointer {
  private down: { x: number; y: number } | null = null

  constructor(private engine: DirectorEngine, private events: Partial<EngineEvents>) {
    const canvas = engine.canvas
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('dblclick', this.onDouble)
  }

  ndc(clientX: number, clientY: number): THREE.Vector2 {
    const box = this.engine.canvas.getBoundingClientRect()
    return new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, -((clientY - box.top) / box.height) * 2 + 1)
  }

  groundPoint(clientX: number, clientY: number): Vec3 | null {
    const e = this.engine
    const ray = new THREE.Raycaster()
    ray.setFromCamera(this.ndc(clientX, clientY), e.editorCamera)
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0).applyMatrix4(e.stage.ground.matrixWorld)
    const hit = ray.ray.intersectPlane(plane, new THREE.Vector3())
    if (!hit) return null
    const p = e.toLocal(hit)
    const y = e.composition?.environment.space?.groundSnap ? e.groundAt(p.x, p.z, p.y) : null
    return y === null ? p : { ...p, y: r3(y) }
  }

  centerPoint(): Vec3 {
    const rect = this.engine.canvas.getBoundingClientRect()
    return this.groundPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) ?? { x: 0, y: 0, z: 0 }
  }

  private pick(clientX: number, clientY: number): string | null {
    const e = this.engine
    const ray = new THREE.Raycaster()
    ray.near = 0.5
    ray.layers.enable(HELPER_LAYER)
    ray.setFromCamera(this.ndc(clientX, clientY), e.editorCamera)
    const c = e.composition
    const inCamera = e.view.kind === 'camera'
    const hits = ray.intersectObjects(e.root.children.filter((o) => o.userData.entityId && o.visible && c && pickable(c, o.userData.entityId, inCamera)), true)
    for (const hit of hits) {
      if (hit.object instanceof THREE.Sprite || !hit.object.visible) continue
      let o: THREE.Object3D | null = hit.object
      while (o && !o.userData.entityId) o = o.parent
      if (o) return o.userData.entityId
    }
    return null
  }

  private onDown = (e: PointerEvent) => {
    this.down = { x: e.clientX, y: e.clientY }
  }

  private onUp = (e: PointerEvent) => {
    const d = this.down
    this.down = null
    if (!d || this.engine.gizmo.dragging || e.button !== 0 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 4) return
    this.events.pick?.(this.pick(e.clientX, e.clientY), e.shiftKey || e.ctrlKey || e.metaKey)
  }

  private onDouble = (e: MouseEvent) => {
    const id = this.engine.gizmo.dragging ? null : this.pick(e.clientX, e.clientY)
    if (id) this.events.pickMember?.(id)
  }

  dispose() {
    const canvas = this.engine.canvas
    canvas.removeEventListener('pointerdown', this.onDown)
    canvas.removeEventListener('pointerup', this.onUp)
    canvas.removeEventListener('dblclick', this.onDouble)
  }
}
