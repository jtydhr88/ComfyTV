import { t } from '@/director3d/host/i18n'
import { NO_TARGET } from '@/director3d/cameraPose'
import { mainCamera, type CharacterTrack, type Composition, type PropTrack, type TrackProperty, type Vec3 } from '@/director3d/model'
import { keyTimes, tracksOf, type TrackRef } from '@/director3d/trackEdit'

export interface Row { key: string; targetId: string; name: string; ref: TrackRef | null; props: TrackProperty[]; held: Partial<Record<TrackProperty, string>> }

export const LABEL_W = 400

export const PROPS: Record<TrackRef['kind'], TrackProperty[]> = {
  character: ['position', 'rotation', 'scale', 'pose'],
  prop: ['position', 'rotation', 'scale'],
  group: ['position', 'rotation', 'scale'],
  camera: ['position', 'lookAt', 'fov'],
}

function nameOf(c: Composition, ref: TrackRef): string {
  if (ref.kind === 'camera') return t('d3t.mainCamera')
  return [...c.characters, ...c.props, ...c.characterGroups].find((e) => e.id === ref.track.targetId)?.label ?? ''
}

function heldBy(c: Composition, targetId: string): Row['held'] {
  const cam = c.cameras.find((e) => e.id === targetId)
  const label = (id?: string) => (id ? [...c.characters, ...c.characterGroups, ...c.props, ...c.emptyObjects].find((e) => e.id === id)?.label : undefined)
  const follow = label(cam?.followTargetId)
  const look = cam?.lookAtTarget !== NO_TARGET ? label(cam?.lookAtTarget) : undefined
  return { ...(follow && { position: t('d3t.following', follow) }), ...(look && { lookAt: t('d3t.lookingAt', look) }) }
}

const row = (c: Composition, key: string, targetId: string, name: string, ref: TrackRef | null, kind: TrackRef['kind']): Row => {
  const held = heldBy(c, targetId)
  return { key, targetId, name, ref, held, props: PROPS[kind].filter((p) => held[p] || (ref && keyTimes(ref, p).length)) }
}

export function rowsOf(c: Composition): Row[] {
  const rows = tracksOf(c.animation).map((ref) => row(c, ref.track.id, ref.track.targetId, nameOf(c, ref), ref, ref.kind))
  const main = mainCamera(c)
  if (main && !rows.some((r) => r.targetId === main.id)) rows.push(row(c, `main-${main.id}`, main.id, t('d3t.mainCamera'), null, 'camera'))
  return rows
}

const fmt = (v: unknown): string => {
  if (typeof v === 'number') return String(Math.round(v * 100) / 100)
  if (v && typeof v === 'object' && 'x' in v) return [(v as Vec3).x, (v as Vec3).y, (v as Vec3).z].map(fmt).join(',')
  return ''
}

export function valueOf(ref: TrackRef | null, prop: TrackProperty, time: number): string {
  if (!ref || prop === 'pose') return ''
  const tr = ref.track as CharacterTrack & PropTrack
  const keys = (ref.kind === 'character' ? tr.transformKeyframes : tr.keyframes) as unknown as ({ time: number } & Record<string, unknown>)[]
  const set = keys.filter((k) => k[prop] !== undefined)
  return fmt(([...set].reverse().find((k) => k.time <= time + 0.001) ?? set[0])?.[prop])
}
