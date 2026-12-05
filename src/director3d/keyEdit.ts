import * as THREE from 'three'

import { cameraPose, NO_TARGET } from '@/director3d/cameraPose'
import type { Composition, TrackProperty, Vec3 } from '@/director3d/model'
import { movePathAt } from '@/director3d/pathBind'
import { sampleComposition } from '@/director3d/timeline'
import { keyable, keyTimes, setKey, trackFor } from '@/director3d/trackEdit'

type Entities = 'characters' | 'props' | 'cameras' | 'emptyObjects'

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const mean = (ps: Vec3[]): Vec3 => ({ x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length })

export function keyEdit(before: Composition, after: Composition, time: number, auto: boolean, cameraName: string, groups: string[] = []): Composition {
  const shown = sampleComposition(before, time)
  const keyed = (id: string, prop: TrackProperty) => {
    const ref = trackFor(before.animation, id)
    return keyable(before, id) && (auto || (!!ref && keyTimes(ref, prop).length > 0))
  }
  let out = after
  const place = (list: Entities, id: string, patch: Record<string, unknown>) => {
    out = { ...out, [list]: (out[list] as { id: string }[]).map((e) => (e.id === id ? { ...e, ...patch } : e)) }
  }
  const key = (id: string, values: Record<string, unknown>) => {
    const { position, ...rest } = values
    const onPath = position ? movePathAt(out, id, time, position as Vec3) : null
    if (onPath) out = onPath
    if (!onPath || Object.keys(rest).length) out = setKey(out, id, [], time, cameraName, onPath ? rest : values)
  }
  const write = (list: Entities, id: string, restore: Record<string, unknown>, values: Record<string, unknown>) => {
    if (!Object.keys(values).length) return
    place(list, id, restore)
    key(id, values)
  }
  const inGroup = new Set<string>()
  for (const group of after.characterGroups.filter((g) => groups.includes(g.id) && keyed(g.id, 'position'))) {
    const members = group.members.flatMap((m) => {
      const list: Entities = m.kind === 'character' ? 'characters' : m.kind === 'prop' ? 'props' : 'emptyObjects'
      const pick = (c: Composition) => (c[list] as { id: string; position: Vec3 }[]).find((e) => e.id === m.id)
      const [old, now, seen] = [pick(before), pick(after), pick(shown)]
      if (!old || !now || !seen) return []
      const moved = !same(old.position, now.position)
      return [{ id: m.id, list, old: old.position, now: moved ? now.position : seen.position, moved }]
    })
    if (!members.some((m) => m.moved)) continue
    const [center, base] = [mean(members.map((m) => m.now)), mean(members.map((m) => m.old))]
    for (const m of members.filter((x) => x.moved)) {
      inGroup.add(m.id)
      place(m.list, m.id, { position: { x: m.now.x - center.x + base.x, y: m.now.y - center.y + base.y, z: m.now.z - center.z + base.z } })
    }
    key(group.id, { position: center })
  }
  for (const list of ['characters', 'props'] as const) {
    for (const e of after[list]) {
      const old = before[list].find((x) => x.id === e.id)
      if (!old) continue
      const restore: Record<string, unknown> = {}
      const values: Record<string, unknown> = {}
      for (const p of ['position', 'rotation', 'scale'] as const) {
        if ((p !== 'position' || !inGroup.has(e.id)) && !same(old[p], e[p]) && keyed(e.id, p)) [restore[p], values[p]] = [old[p], e[p]]
      }
      if (old.uniformScale !== e.uniformScale && keyed(e.id, 'scale')) {
        const s = (values.scale as Vec3 | undefined) ?? shown[list].find((x) => x.id === e.id)!.scale
        const k = e.uniformScale / old.uniformScale
        ;[restore.uniformScale, values.scale] = [old.uniformScale, { x: s.x * k, y: s.y * k, z: s.z * k }]
      }
      if ('jointAngles' in e && 'jointAngles' in old && !same(old.jointAngles, e.jointAngles) && keyed(e.id, 'pose')) [restore.jointAngles, values.jointAngles] = [old.jointAngles, e.jointAngles]
      write(list, e.id, restore, values)
    }
  }
  for (const cam of after.cameras) {
    const old = before.cameras.find((x) => x.id === cam.id)
    const seen = shown.cameras.find((x) => x.id === cam.id)
    if (!old || !seen) continue
    const restore: Record<string, unknown> = {}
    const values: Record<string, unknown> = {}
    for (const p of ['position', 'lookAt', 'fov'] as const) {
      if (!same(old[p], cam[p]) && keyed(cam.id, p)) [restore[p], values[p]] = [old[p], cam[p]]
    }
    if (cam.followTargetId && !same(old.followOffset, cam.followOffset) && keyed(cam.id, 'position')) [restore.followOffset, values.position] = [old.followOffset, cam.followOffset]
    const turned = !same(old.cameraQuaternion, cam.cameraQuaternion) || !same(old.cameraRotation, cam.cameraRotation)
    if (turned && cam.lookAtTarget === NO_TARGET && keyed(cam.id, 'lookAt')) {
      const at = (values.position as Vec3 | undefined) ?? seen.position
      const distance = Math.hypot(seen.lookAt.x - seen.position.x, seen.lookAt.y - seen.position.y, seen.lookAt.z - seen.position.z) || 5
      const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(cameraPose(after, { ...cam, position: at }).quaternion).multiplyScalar(distance)
      Object.assign(restore, { cameraQuaternion: old.cameraQuaternion, cameraRotation: old.cameraRotation, lookAtTarget: '' })
      values.lookAt = { x: at.x + dir.x, y: at.y + dir.y, z: at.z + dir.z }
    }
    write('cameras', cam.id, restore, values)
  }
  return out
}
