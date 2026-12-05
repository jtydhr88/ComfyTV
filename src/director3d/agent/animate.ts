import { cameraMove, type CameraMove } from '@/director3d/cameraMoves'
import { t } from '@/director3d/host/i18n'
import { MAIN_CAMERA_TRACK_ID, mainCamera, newId, type CameraKey, type CameraTrack, type Character, type Composition, type TransformKey } from '@/director3d/model'
import { shapePoints, type PathShape } from '@/director3d/paths'
import { newCameraTrack, sampleComposition, upsertKey } from '@/director3d/timeline'
import { facingRotation, mainCameraPos, placeCamera, poseAngles, r3, rv, stageToWorld, type Scope } from '@/director3d/agent/placement'
import type { CameraKeyCmd, CharacterKey, Command } from '@/director3d/agent/validate'

const MOVE_IDS: Record<string, CameraMove> = {
  orbit: 'orbit',
  half_arc: 'halfArc',
  push_in: 'pushIn',
  pull_out: 'pullOut',
  pedestal_up: 'pedestalUp',
  truck_right: 'truckRight',
  spiral_up: 'spiralUp',
}

export function animateCharacter(scope: Scope, cmd: Command, i: number) {
  const c = scope.c
  const id = scope.resolve(cmd.ref!, i, 'character').id
  const ch = c.characters.find((e) => e.id === id)!
  const tl = c.animation
  const existing = tl.characterTracks.find((tr) => tr.targetId === id)
  const keys = cmd.keyframes as CharacterKey[]
  let transform: TransformKey[] = []
  const poses: { time: number; jointAngles: Character['jointAngles'] }[] = []
  for (const k of keys) {
    scope.timed.push({ time: k.at_sec, index: i })
    const position = k.at ? stageToWorld(k.at) : undefined
    const rotation = k.facing ? facingRotation(position ?? ch.position, k.facing, mainCameraPos(c)) : undefined
    if (position || rotation) transform = upsertKey(transform, { time: k.at_sec, position, rotation })
    if (k.pose) poses.push({ time: k.at_sec, jointAngles: poseAngles(k.pose) })
  }
  let [start, end] = [Math.min(...keys.map((k) => k.at_sec)), Math.max(...keys.map((k) => k.at_sec))]
  if (end <= start) [start, end] = [0, tl.duration]
  if (cmd.path) {
    const placed = transform.filter((k) => k.position)
    const origin = placed[0]?.position ?? ch.position
    const second = placed[1]?.position
    const yaw = (ch.rotation.y * Math.PI) / 180
    const dir = second ? { x: second.x - origin.x, y: 0, z: second.z - origin.z } : { x: Math.sin(yaw), y: 0, z: Math.cos(yaw) }
    const anchors = shapePoints(cmd.path as PathShape, origin, origin, dir).map((p) => p.anchor)
    anchors.forEach((p, j) => {
      const time = r3(start + ((end - start) * j) / Math.max(1, anchors.length - 1))
      transform = upsertKey(transform, { time, position: rv(p) })
      scope.timed.push({ time, index: i })
    })
  }
  const track = {
    id: existing?.id ?? newId(), targetId: id, transformKeyframes: transform, poseKeyframes: poses.sort((a, b) => a.time - b.time),
    motionClips: cmd.walk_cycle ? [{ id: newId(), motion: 'walk' as const, start, end }] : [], autoWalk: cmd.walk_cycle === true,
    interpolation: cmd.path === 'ring' ? ('catmullRom' as const) : ('linear' as const),
  }
  tl.characterTracks = existing ? tl.characterTracks.map((tr) => (tr.id === existing.id ? track : tr)) : [...tl.characterTracks, track]
}

function cameraTrack(c: Composition): CameraTrack {
  const [tl, main] = [c.animation, mainCamera(c)!.id]
  const track = tl.cameraTracks.find((tr) => tr.id === tl.activeCameraTrackId) ?? tl.cameraTracks[0] ?? newCameraTrack(main, t('d3t.mainCamera'), MAIN_CAMERA_TRACK_ID)
  track.targetId = main
  tl.cameraTracks = [track]
  tl.activeCameraTrackId = track.id
  return track
}

export function animateCamera(scope: Scope, cmd: Command, i: number) {
  const c = scope.c
  const camId = scope.resolve(cmd.ref!, i, 'camera').id
  const cam = c.cameras.find((e) => e.id === camId)!
  const track = cameraTrack(c)
  let keys: CameraKey[] = cmd.keyframes?.length ? [] : [...track.keyframes]
  let interpolation = track.interpolation
  const poseAt = (time: number) => {
    const before = keys.filter((k) => k.time <= time).sort((a, b) => b.time - a.time)
    return {
      position: { ...(before.find((k) => k.position)?.position ?? cam.position) },
      lookAt: { ...(before.find((k) => k.lookAt)?.lookAt ?? cam.lookAt) },
      fov: before.find((k) => k.fov !== undefined)?.fov ?? cam.fov,
    }
  }
  for (const k of (cmd.keyframes ?? []) as CameraKeyCmd[]) {
    scope.timed.push({ time: k.at_sec, index: i })
    const placed = placeCamera(scope, { shot_size: k.shot_size, angle: k.angle, look_at: k.look_at, fov: k.fov }, i, { ...cam, ...poseAt(k.at_sec) })
    keys = upsertKey(keys, { time: k.at_sec, position: placed.position, lookAt: placed.lookAt, fov: placed.fov })
  }
  for (const m of cmd.moves ?? []) {
    scope.timed.push({ time: m.from_sec, index: i }, { time: m.to_sec, index: i })
    const start = poseAt(m.from_sec)
    const followId = m.follow ? scope.resolve(m.follow, i, 'character').id : undefined
    const head = (time: number) => {
      const sampled = sampleComposition(c, time).characters.find((e) => e.id === followId)!
      return { x: sampled.position.x, y: sampled.position.y + 1.2, z: sampled.position.z }
    }
    const anchor = followId ? head(m.from_sec) : undefined
    if (anchor) start.lookAt = anchor
    const move = cameraMove(MOVE_IDS[m.preset], start, m.from_sec, m.to_sec - m.from_sec)
    for (const k of move.keyframes) {
      if (!anchor) keys = upsertKey(keys, k)
      else {
        const h = head(k.time)
        keys = upsertKey(keys, { ...k, position: rv({ x: k.position!.x + h.x - anchor.x, y: k.position!.y + h.y - anchor.y, z: k.position!.z + h.z - anchor.z }), lookAt: rv(h) })
      }
    }
    interpolation = move.interpolation
  }
  track.keyframes = keys
  track.interpolation = interpolation
}
