import * as THREE from 'three'

import type { Vec3 } from '@/director3d/model'

export type Quat = [number, number, number, number]

export interface PhonePose { type: 'pose'; t: number; q: Quat; gyro: boolean; keepLevel: boolean; stability: number; joy: [number, number]; elev: number; look: [number, number] }

export interface RigPose { position: Vec3; quaternion: Quat; fov: number }

const SPEED = 5
const LOOK_SPEED = Math.PI / 4
const MAX_PITCH = Math.PI / 2 - 0.01
const MAX_STEP = 0.08
const FOV_TAU = 0.06

const q = (a: Quat) => new THREE.Quaternion(a[0], a[1], a[2], a[3]).normalize()
const arr = (v: THREE.Quaternion) => v.toArray() as Quat
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : 0))

function level(rot: THREE.Quaternion): THREE.Quaternion {
  const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rot)
  if (Math.abs(forward.y) > 1 - 1e-6) return rot
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), forward, new THREE.Vector3(0, 1, 0)))
}

const smoothing = (stability: number, dt: number) => {
  const s = clamp(stability, 0, 1)
  return s <= 1e-6 ? 1 : 1 - Math.exp(-dt / (s * s * 0.4))
}

export class VcamRig {
  position: THREE.Vector3
  rotation: THREE.Quaternion
  private target: THREE.Quaternion
  private focus: THREE.Vector3
  private phone: THREE.Quaternion | null = null
  private lastT = -Infinity
  fov: number
  fovTarget: number
  held = false

  constructor(start: { position: Vec3; lookAt: Vec3; fov: number }) {
    this.position = new THREE.Vector3(start.position.x, start.position.y, start.position.z)
    this.focus = new THREE.Vector3(start.lookAt.x, start.lookAt.y, start.lookAt.z)
    this.rotation = this.facing(this.focus)
    this.target = this.rotation.clone()
    this.fov = this.fovTarget = clamp(start.fov, 15, 90)
  }

  private facing(at: THREE.Vector3): THREE.Quaternion {
    if (at.distanceToSquared(this.position) < 1e-12) return new THREE.Quaternion()
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(this.position, at, new THREE.Vector3(0, 1, 0)))
  }

  handle(p: PhonePose) {
    if (p.t <= this.lastT) return
    const dt = Number.isFinite(this.lastT) ? clamp((p.t - this.lastT) / 1000, 0, MAX_STEP) : 0
    this.lastT = p.t
    if (this.held) return
    if (p.gyro) {
      const now = q(p.q)
      if (this.phone) {
        this.target.multiply(this.phone.clone().invert().multiply(now)).normalize()
        if (p.keepLevel) this.target = level(this.target)
        this.rotation.slerp(this.target, smoothing(p.stability, dt))
      }
      this.phone = now
    } else {
      this.phone = null
      const e = new THREE.Euler().setFromQuaternion(this.rotation, 'YXZ')
      e.y -= clamp(p.look[0], -1, 1) * LOOK_SPEED * dt
      e.x = clamp(e.x + clamp(p.look[1], -1, 1) * LOOK_SPEED * dt, -MAX_PITCH, MAX_PITCH)
      this.rotation.setFromEuler(e)
      if (p.keepLevel) this.rotation = level(this.rotation)
      this.target.copy(this.rotation)
    }
    const flat = (v: THREE.Vector3) => v.applyQuaternion(this.rotation).setY(0).normalize()
    this.position.addScaledVector(flat(new THREE.Vector3(1, 0, 0)), SPEED * clamp(p.joy[0], -1, 1) * dt)
    this.position.addScaledVector(flat(new THREE.Vector3(0, 0, -1)), SPEED * clamp(p.joy[1], -1, 1) * dt)
    this.position.y += SPEED * clamp(p.elev, -1, 1) * dt
  }

  hold(on: boolean) {
    this.held = on
    this.target.copy(this.rotation)
    this.phone = null
  }

  recenter() {
    this.rotation = this.facing(this.focus)
    this.target.copy(this.rotation)
    this.phone = null
  }

  setFov(v: number) {
    this.fovTarget = clamp(v, 15, 90)
  }

  advance(dt: number): boolean {
    if (this.fov === this.fovTarget) return false
    this.fov += (this.fovTarget - this.fov) * (1 - Math.exp(-dt / FOV_TAU))
    if (Math.abs(this.fovTarget - this.fov) < 1e-3) this.fov = this.fovTarget
    return true
  }

  pose(): RigPose {
    const p = this.position
    return { position: { x: p.x, y: p.y, z: p.z }, quaternion: arr(this.rotation), fov: this.fov }
  }
}
