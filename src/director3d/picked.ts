import type { Composition } from '@/director3d/model'
import { anchorRatio, bezierPointsOf } from '@/director3d/paths'
import { scene, useDirector } from '@/director3d/store'
import { editing } from '@/director3d/pathView'
import { trackPath } from '@/director3d/timeline'
import { useTimeline, type Picked } from '@/director3d/timelineState'
import { detachPath, patchPath } from '@/director3d/pathBind'
import { deleteKey, deleteKeysAt, trackFor, tracksOf } from '@/director3d/trackEdit'

export function removePicked(c: Composition, picked: Picked): Composition {
  const tracks = tracksOf(c.animation)
  if (picked.kind === 'key') {
    const ref = tracks.find((r) => r.track.id === picked.trackId)
    if (!ref) return c
    return picked.prop ? deleteKey(c, ref, picked.prop, picked.time) : deleteKeysAt(c, ref, picked.time)
  }
  const ref = tracks.find((r) => r.track.motionPathId === picked.pathId)
  const path = c.animation.motionPaths.find((p) => p.id === picked.pathId)
  if (!ref || !path) return c
  const points = bezierPointsOf(path)
  if (picked.kind === 'path' || points.length <= 2) return detachPath(c, ref)
  return patchPath(c, { ...path, bezierPoints: points.filter((_, i) => i !== picked.index) })
}

export function pickPath(pathId: string, index?: number) {
  const c = scene()
  const ref = tracksOf(c.animation).find((r) => r.track.motionPathId === pathId)
  const path = ref && trackPath(ref.track, c.animation.motionPaths)
  if (!ref || !path) return
  useDirector.getState().select([ref.track.targetId])
  useDirector.setState({ tab: 'motion' })
  if (index === undefined) return useTimeline.getState().set({ picked: { kind: 'path', pathId, editing: true } })
  const time = path.start + (path.end - path.start) * anchorRatio(bezierPointsOf(path), index)
  useTimeline.getState().set({ picked: { kind: 'point', pathId, index }, time: Math.round(time * 100) / 100, playing: false })
}

export function pickPathOf(targetId: string) {
  const id = trackFor(scene().animation, targetId)?.track.motionPathId
  if (id) pickPath(id)
}

export function escapePicked(): boolean {
  const { picked, curve, set } = useTimeline.getState()
  if (curve) {
    set({ curve: null })
    return true
  }
  if (!picked) return false
  set({ picked: picked.kind !== 'key' && editing(picked, picked.pathId) ? { kind: 'path', pathId: picked.pathId, editing: false } : null })
  return true
}

export function deletePicked(): boolean {
  const { picked, set } = useTimeline.getState()
  if (!picked) return false
  useDirector.getState().commit(removePicked(scene(), picked))
  set({ picked: null })
  return true
}
