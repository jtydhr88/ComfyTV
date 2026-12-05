import * as THREE from 'three'

import { NO_TARGET, rotationOf } from '@/director3d/cameraPose'
import { MAIN_CAMERA_TRACK_ID, mainCamera, MAX_DURATION, type BezierPoint, type Camera, type CameraKey, type Composition, type Vec3 } from '@/director3d/model'
import { makePath } from '@/director3d/paths'
import { newCameraTrack } from '@/director3d/timeline'
import type { Quat, RigPose } from '@/director3d/vcam/rig'

const SAMPLE_MS = 1000 / 30
const MOVE_TOLERANCE = 0.025
const TURN_TOLERANCE = 0.01
const FOV_TOLERANCE = 0.08

export interface Sample { ms: number; pose: RigPose }

export class Take {
  readonly samples: Sample[] = []
  private started = performance.now()
  private last = -Infinity

  constructor(readonly at: number) {}

  push(pose: RigPose, force = false) {
    const now = performance.now()
    if (!force && now - this.last < SAMPLE_MS) return
    this.last = now
    this.samples.push({ ms: now - this.started, pose })
  }
}

const r3 = (n: number) => Math.round(n * 1000) / 1000
const v3 = (v: Vec3) => new THREE.Vector3(v.x, v.y, v.z)
const p3 = (v: Vec3): Vec3 => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) })
const quat = (a: Quat) => new THREE.Quaternion(...a)

function split(count: number, error: (from: number, to: number, i: number) => number, tolerance: number): Set<number> {
  const keep = new Set([0, count - 1])
  const visit = (from: number, to: number) => {
    let worst = tolerance
    let at = -1
    for (let i = from + 1; i < to; i++) {
      const e = error(from, to, i)
      if (e > worst) [worst, at] = [e, i]
    }
    if (at < 0) return
    keep.add(at)
    visit(from, at)
    visit(at, to)
  }
  visit(0, count - 1)
  return keep
}

export function simplify(take: Sample[], at: number): { keys: CameraKey[]; path: BezierPoint[]; length: number } | null {
  const room = (MAX_DURATION - at) * 1000
  const samples = take.filter((s) => s.ms - take[0].ms <= room).map((s) => ({ ...s, ms: s.ms - take[0].ms }))
  const length = (samples.at(-1)?.ms ?? 0) / 1000
  if (samples.length < 2 || length < 1 / 30) return null
  const turns = samples.map((s) => quat(s.pose.quaternion).normalize())
  for (let i = 1; i < turns.length; i++) if (turns[i].dot(turns[i - 1]) < 0) turns[i].set(-turns[i].x, -turns[i].y, -turns[i].z, -turns[i].w)
  const points = samples.map((s) => v3(s.pose.position))
  const moved = split(samples.length, (a, b, i) => new THREE.Line3(points[a], points[b]).closestPointToPoint(points[i], true, new THREE.Vector3()).distanceTo(points[i]), MOVE_TOLERANCE)
  const turned = split(samples.length, (a, b, i) => turns[a].clone().slerp(turns[b], (samples[i].ms - samples[a].ms) / Math.max(samples[b].ms - samples[a].ms, 1)).angleTo(turns[i]), TURN_TOLERANCE)
  const fovs = samples.map((s) => s.pose.fov)
  const zoomed = new Set<number>()
  if (fovs.some((f) => Math.abs(f - fovs[0]) > FOV_TOLERANCE)) {
    zoomed.add(0).add(fovs.length - 1)
    for (let i = 1; i < fovs.length - 1; i++) if (Math.abs(fovs[i] - (fovs[i - 1] + fovs[i + 1]) / 2) > FOV_TOLERANCE) zoomed.add(i)
  }
  const keys = [...new Set([...moved, ...turned, ...zoomed])].sort((a, b) => a - b).map((i) => ({
    time: r3(at + samples[i].ms / 1000),
    ...(moved.has(i) && { position: p3(samples[i].pose.position) }),
    ...(turned.has(i) && { quaternion: turns[i].toArray() as Quat }),
    ...(zoomed.has(i) && { fov: r3(fovs[i]) }),
  }))
  const anchors = [...moved].sort((a, b) => a - b)
  const path = anchors.map((i, k): BezierPoint => {
    const p = p3(samples[i].pose.position)
    const d = v3(samples[anchors[k + 1] ?? i].pose.position).sub(v3(samples[anchors[k - 1] ?? i].pose.position)).multiplyScalar(1 / 6)
    return {
      anchor: p,
      in: k > 0 ? { x: p.x - d.x, y: p.y - d.y, z: p.z - d.z } : undefined,
      out: k < anchors.length - 1 ? { x: p.x + d.x, y: p.y + d.y, z: p.z + d.z } : undefined,
      handleMode: 'asymmetric',
      timeRatio: samples[i].ms / 1000 / length,
    }
  })
  return { keys, path, length }
}

export function importTake(c: Composition, take: Take, cameraId: string, trackName: string): Composition | null {
  const done = simplify(take.samples, take.at)
  if (!done) return null
  const first = take.samples[0].pose
  const rotation = quat(first.quaternion)
  const ahead = new THREE.Vector3(0, 0, -10).applyQuaternion(rotation).add(v3(first.position))
  const pose: Partial<Camera> = {
    position: p3(first.position), lookAtTarget: NO_TARGET, cameraQuaternion: first.quaternion, cameraRotation: rotationOf(rotation), fov: r3(first.fov),
    lookAt: { x: r3(ahead.x), y: r3(ahead.y), z: r3(ahead.z) },
  }
  const tl = c.animation
  const old = tl.cameraTracks[0]
  const path = { ...makePath(done.path, take.at, take.at + done.length, old?.name ?? trackName), orientToPath: false }
  const track = { ...newCameraTrack(mainCamera(c)!.id, old?.name ?? trackName, old?.id ?? MAIN_CAMERA_TRACK_ID), keyframes: done.keys, motionPathId: path.id }
  return {
    ...c,
    cameras: c.cameras.map((e) => (e.id === cameraId ? { ...e, ...pose } : e)),
    animation: {
      ...tl,
      cameraTracks: [track],
      motionPaths: [...tl.motionPaths.filter((p) => p.id !== old?.motionPathId), path],
      activeCameraTrackId: track.id,
      duration: Math.max(tl.duration, Math.min(MAX_DURATION, Math.ceil((take.at + done.length) * 10) / 10)),
    },
  }
}
