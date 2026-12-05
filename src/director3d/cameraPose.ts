import * as THREE from 'three'

import type { Camera, Composition, Vec3 } from '@/director3d/model'
import { targetPoint } from '@/director3d/revision'

const D2R = THREE.MathUtils.DEG2RAD
const R2D = THREE.MathUtils.RAD2DEG

export const NO_TARGET = '__none__'
const EYE: Vec3 = { x: 0, y: 1.2, z: 0 }
const ZERO: Vec3 = { x: 0, y: 0, z: 0 }

export interface CameraPose { position: THREE.Vector3; quaternion: THREE.Quaternion; lookAt: THREE.Vector3 | null }

const v3 = (v: Vec3) => new THREE.Vector3(v.x, v.y, v.z)
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })

export function followAnchor(c: Composition, id: string): Vec3 | null {
  const e = [...c.characters, ...c.props, ...c.emptyObjects].find((x) => x.id === id)
  if (e) return e.position
  const points = (c.characterGroups.find((g) => g.id === id)?.members ?? []).map((m) => followAnchor(c, m.id)).filter((p): p is Vec3 => !!p)
  if (!points.length) return null
  const sum = points.reduce(add)
  return { x: sum.x / points.length, y: sum.y / points.length, z: sum.z / points.length }
}

export const followOffsetFor = (cam: Camera, mode: Camera['followViewMode'], anchor: Vec3, character: boolean): Vec3 =>
  mode === 'firstPerson' ? (character ? { ...EYE } : { ...ZERO }) : sub(cam.position, anchor)

export function followPlace(cam: Camera, anchor: Vec3, facing: number | undefined): { position: Vec3; lookAt?: Vec3 } {
  const position = add(anchor, cam.followOffset ?? followOffsetFor(cam, cam.followViewMode, anchor, facing !== undefined))
  if (cam.followViewMode !== 'firstPerson' || facing === undefined) return { position }
  const yaw = facing * D2R
  return { position, lookAt: { x: position.x + Math.sin(yaw), y: position.y, z: position.z + Math.cos(yaw) } }
}

function follow(c: Composition, cam: Camera) {
  const anchor = cam.followTargetId ? followAnchor(c, cam.followTargetId) : null
  return anchor && followPlace(cam, anchor, c.characters.find((e) => e.id === cam.followTargetId)?.rotation.y)
}

export const resolvedPosition = (c: Composition, cam: Camera): Vec3 => follow(c, cam)?.position ?? cam.position

export function cameraPose(c: Composition, cam: Camera): CameraPose {
  const placed = follow(c, cam)
  const position = v3(placed?.position ?? cam.position)
  const o = new THREE.Object3D()
  o.position.copy(position)
  if (cam.lookAtTarget === NO_TARGET && !placed?.lookAt) {
    if (cam.cameraQuaternion) o.quaternion.fromArray(cam.cameraQuaternion)
    else o.rotation.set(-cam.cameraRotation.x * D2R, (cam.cameraRotation.y - 180) * D2R, cam.cameraRotation.z * D2R, 'YXZ')
    return { position, quaternion: o.quaternion.clone(), lookAt: null }
  }
  const target = placed?.lookAt ?? ((cam.lookAtTarget && targetPoint(c, cam.lookAtTarget)) || cam.lookAt)
  const lookAt = v3(target)
  const cameraObject = new THREE.PerspectiveCamera()
  cameraObject.position.copy(position)
  cameraObject.lookAt(lookAt)
  return { position, quaternion: cameraObject.quaternion.clone(), lookAt }
}

export function rotationOf(q: THREE.Quaternion): Vec3 {
  const e = new THREE.Euler().setFromQuaternion(q, 'YXZ')
  const r = (n: number) => Math.round(n * 100) / 100 + 0
  const yaw = e.y * R2D + 180
  return { x: r(-e.x * R2D), y: r(yaw > 180 ? yaw - 360 : yaw), z: r(e.z * R2D) }
}

export type ScenePose = { position: Vec3; fov: number } & ({ lookAt: Vec3 } | { quaternion: [number, number, number, number] })

export function cameraAt(from: ScenePose, root: THREE.Object3D): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(from.fov, 1, 0.05, 2000)
  camera.position.copy(v3(from.position))
  if ('lookAt' in from) camera.lookAt(v3(from.lookAt))
  else camera.quaternion.fromArray(from.quaternion)
  camera.position.copy(root.localToWorld(v3(from.position)))
  camera.quaternion.premultiply(root.getWorldQuaternion(new THREE.Quaternion()))
  return camera
}