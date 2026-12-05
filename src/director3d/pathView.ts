import type { Composition } from '@/director3d/model'
import { trackPath } from '@/director3d/timeline'
import type { Picked } from '@/director3d/timelineState'
import { trackFor, tracksOf, type TrackRef } from '@/director3d/trackEdit'

type Kind = TrackRef['kind']

export const LINE_COLOR: Record<Kind, string> = { character: '#65c8ff', prop: '#ffc857', camera: '#d98cff', group: '#d98cff' }
export const ANCHOR_COLOR: Record<Kind, string> = { character: '#3b82f6', prop: '#f59e0b', camera: '#d946ef', group: '#d946ef' }
export const KEY_COLOR: Record<Kind, string> ={ character: '#91dcff', prop: '#ffd98f', camera: '#ecb6ff', group: '#ecb6ff' }

export const editing = (picked: Picked | null, pathId: string) =>
  (picked?.kind === 'point' || (picked?.kind === 'path' && picked.editing)) && picked.pathId === pathId

export function yawLocked(c: Composition, id: string): boolean {
  const ref = trackFor(c.animation, id)
  const path = ref && (ref.kind === 'character' || ref.kind === 'prop') ? trackPath(ref.track, c.animation.motionPaths) : undefined
  return !!path?.enabled && path.orientToPath
}

export function shownTracks(c: Composition, selected: string[], picked: Picked | null): TrackRef[] {
  const refs = tracksOf(c.animation)
  const pickedTrack = picked?.kind === 'key' ? picked.trackId : picked && refs.find((r) => r.track.motionPathId === picked.pathId)?.track.id
  const mine = refs.filter((r) => selected.includes(r.track.targetId))
  return refs.filter((r) => r.track.id === pickedTrack || (mine.length ? mine.includes(r) : r.track.id === c.animation.activeCameraTrackId))
}
