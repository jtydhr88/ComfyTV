import type { CharacterTrack, Composition, LibraryMotion } from '@/director3d/model'
import { ensureTrack, replaceTrack } from '@/director3d/trackEdit'

export function clipped(c: Composition, id: string, motion: LibraryMotion, start: number): Composition {
  const [base, ref] = ensureTrack(c, id, 'Camera')!
  const tr = ref.track as CharacterTrack
  const end = Math.min(base.animation.duration, ...tr.motionClips.filter((m) => m.start > start).map((m) => m.start))
  const clips = [...tr.motionClips.filter((m) => m.end <= start || m.start >= end), { id: `${motion}-${start}`, motion, start, end }].sort((a, b) => a.start - b.start)
  return replaceTrack(base, 'character', { ...tr, motionClips: clips })
}
