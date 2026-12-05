import * as THREE from 'three'

import type { DirectorEngine } from '@/director3d/engine'
import type { Vec3 } from '@/director3d/model'

export type EditorView = 'start' | 'default' | 'top' | 'front'
interface Pose { position: THREE.Vector3; target: THREE.Vector3 }

const FIXED: Record<'start' | 'default', [Vec3, Vec3]> = {
  start: [{ x: 0, y: 2.2, z: 10 }, { x: 0, y: 1.2, z: 0 }],
  default: [{ x: 0, y: 1.2, z: 10 }, { x: 0, y: 0, z: 0 }],
}
const SIDES = { top: new THREE.Vector3(0, 1, 0.001).normalize(), front: new THREE.Vector3(0, 0, 1) }
const GLIDE_MS = 550

export function viewPose(view: EditorView, from: Pose, toWorld: (v: Vec3) => THREE.Vector3): Pose {
  if (view === 'start' || view === 'default') return { position: toWorld(FIXED[view][0]), target: toWorld(FIXED[view][1]) }
  return { position: from.target.clone().addScaledVector(SIDES[view], from.position.distanceTo(from.target)), target: from.target.clone() }
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export function showView(engine: DirectorEngine, view: EditorView, glide = false) {
  const camera = engine.editorCamera
  const controls = engine.controls
  const from = { position: camera.position.clone(), target: controls.target.clone() }
  const to = viewPose(view, from, (v) => engine.root.localToWorld(new THREE.Vector3(v.x, v.y, v.z)))
  let done = glide ? 0 : 1
  const step = (dt: number) => {
    done = Math.min(1, done + (dt * 1000) / GLIDE_MS)
    camera.position.lerpVectors(from.position, to.position, ease(done))
    controls.target.lerpVectors(from.target, to.target, ease(done))
    if (done === 1) engine.frameHooks.delete(step)
  }
  if (!glide) return step(0)
  engine.frameHooks.add(step)
}

export function lookThrough(engine: DirectorEngine, id: string) {
  const entry = engine.sync.cameras.get(id)
  const cam = engine.composition?.cameras.find((e) => e.id === id)
  if (!entry || !cam) return
  entry.group.updateMatrixWorld(true)
  const position = entry.group.getWorldPosition(new THREE.Vector3())
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(entry.group.getWorldQuaternion(new THREE.Quaternion()))
  const aim = engine.root.localToWorld(new THREE.Vector3(cam.lookAt.x, cam.lookAt.y, cam.lookAt.z))
  engine.editorCamera.position.copy(position)
  engine.controls.target.copy(position).addScaledVector(forward, Math.max(position.distanceTo(aim), 1))
  engine.editorCamera.fov = cam.fov
  engine.editorCamera.updateProjectionMatrix()
  engine.controls.update()
}

export interface DrivenPose { position: Vec3; quaternion: [number, number, number, number]; fov: number }

export function holdPose(engine: DirectorEngine, pose: DrivenPose) {
  const cam = engine.editorCamera
  cam.position.copy(engine.root.localToWorld(new THREE.Vector3(pose.position.x, pose.position.y, pose.position.z)))
  cam.quaternion.copy(engine.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion(...pose.quaternion))
  cam.fov = pose.fov
  cam.updateProjectionMatrix()
  engine.controls.target.copy(cam.position).add(new THREE.Vector3(0, 0, -10).applyQuaternion(cam.quaternion))
}
