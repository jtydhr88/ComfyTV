import { MAX_DURATION, mainCamera, type CameraKey, type CameraTrack, type Composition, type Interpolation, type Vec3 } from '@/director3d/model'
import { joinPaths, keyPath } from '@/director3d/cameraPath'
import { sampleComposition, trackPath, upsertKey } from '@/director3d/timeline'
import { ensureTrack, replaceTrack, withTimeline } from '@/director3d/trackEdit'

const MOVE_LENGTH = 2

export const CAMERA_MOVES = ['orbit', 'halfArc', 'pushIn', 'pullOut', 'pedestalUp', 'truckRight', 'spiralUp'] as const
export type CameraMove = (typeof CAMERA_MOVES)[number]

const CURVED: CameraMove[] = ['orbit', 'halfArc', 'spiralUp']

export interface CameraPose { position: Vec3; lookAt: Vec3; fov: number }

const r3 = (n: number) => (Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0)
const rv = (v: Vec3): Vec3 => ({ x: r3(v.x), y: r3(v.y), z: r3(v.z) })
const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z })
const add = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z })
const mul = (a: Vec3, k: number): Vec3 => ({ x: a.x * k, y: a.y * k, z: a.z * k })

const key = (time: number, position: Vec3, lookAt: Vec3, fov: number): CameraKey => ({ time: r3(time), position: rv(position), lookAt: rv(lookAt), fov: r3(fov) })
const lift = (pose: CameraPose) => Math.max(0.75, 0.35 * Math.hypot(...Object.values(sub(pose.position, pose.lookAt))))
const steps = (n: number) => Array.from({ length: n }, (_, i) => i / Math.max(1, n - 1))

function around(pose: CameraPose, angle: number, rise = 0): Vec3 {
  const d = sub(pose.position, pose.lookAt)
  const r = Math.hypot(d.x, d.z)
  if (r <= 1e-6) return rv({ ...pose.position, y: pose.position.y + rise })
  const a = Math.atan2(d.z, d.x) + angle
  return rv({ x: pose.lookAt.x + Math.cos(a) * r, y: pose.position.y + rise, z: pose.lookAt.z + Math.sin(a) * r })
}

const along = (pose: CameraPose, k: number) => add(pose.lookAt, mul(sub(pose.position, pose.lookAt), k))

export function cameraMove(move: CameraMove, pose: CameraPose, start: number, duration: number): { keyframes: CameraKey[]; interpolation: Interpolation; end: number } {
  const h = Math.max(0, duration)
  const p = { position: rv(pose.position), lookAt: rv(pose.lookAt), fov: r3(pose.fov) }
  const pair = (end: Vec3) => [key(start, p.position, p.lookAt, p.fov), key(start + h, end, p.lookAt, p.fov)]
  const orbit = (n: number, sweep: number, rise: number) => steps(n).map((k) => key(start + h * k, around(p, sweep * k, rise * k), p.lookAt, p.fov))
  const keyframes = (() => {
    switch (move) {
      case 'orbit': return orbit(5, 2 * Math.PI, 0)
      case 'halfArc': return orbit(4, Math.PI, 0)
      case 'pushIn': return pair(along(p, 0.65))
      case 'pullOut': return pair(along(p, 1.35))
      case 'pedestalUp': return pair({ ...p.position, y: p.position.y + lift(p) })
      case 'truckRight': {
        const f = sub(p.lookAt, p.position)
        const len = Math.hypot(f.x, f.z)
        const dir = len <= 1e-6 ? { x: 0, y: 0, z: -1 } : { x: f.x / len, y: 0, z: f.z / len }
        return pair(add(p.position, mul({ x: dir.z, y: 0, z: -dir.x }, lift(p))))
      }
      case 'spiralUp': return orbit(5, 2 * Math.PI, lift(p))
    }
  })()
  return { keyframes, interpolation: CURVED.includes(move) ? 'catmullRom' : 'linear', end: r3(start + h) }
}

export function applyCameraMove(c: Composition, move: CameraMove, append: boolean, time: number, cameraName: string, pathName: string): [Composition, number] | null {
  const cameraId = mainCamera(c)!.id
  const made = ensureTrack(c, cameraId, cameraName)
  if (!made) return null
  const [base, { track }] = made
  const tr = track as CameraTrack
  const last = tr.keyframes.at(-1)
  const start = r3(append && last ? last.time : Math.max(0, time))
  const end = r3(Math.min(MAX_DURATION, start + MOVE_LENGTH))
  if (end - start < 0.1) return null
  const tl = base.animation
  const cam = sampleComposition(base, start).cameras.find((e) => e.id === cameraId)!
  const result = cameraMove(move, { position: cam.position, lookAt: cam.lookAt, fov: cam.fov }, start, end - start)
  const keyframes = append && last ? result.keyframes.slice(1).reduce(upsertKey, tr.keyframes) : result.keyframes
  const bound = trackPath(tr, tl.motionPaths)
  const before = append ? (bound && bound.points.length >= 2 ? bound : keyPath(tr.keyframes, true, pathName)) : undefined
  const added = keyPath(result.keyframes, CURVED.includes(move), pathName, before && before === bound ? bound.offset : undefined)!
  const path = before ? joinPaths(before, added) : added
  const segments = tr.speedCurveSegments?.filter((s) => !['position', 'lookAt', 'fov'].includes(s.propertyKey))
  const timed = withTimeline(base, { duration: Math.max(tl.duration, end), motionPaths: [...tl.motionPaths.filter((p) => p.id !== tr.motionPathId), path] })
  return [replaceTrack(timed, 'camera', {
    ...tr, keyframes, interpolation: result.interpolation, motionPathId: path.id, motionPath: undefined, speedCurveSegments: segments?.length ? segments : undefined,
    motionPathStart: undefined, motionPathEnd: undefined, motionPathOffset: undefined,
  }), start]
}
