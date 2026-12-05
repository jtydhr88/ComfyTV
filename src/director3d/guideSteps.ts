import type { Composition } from '@/director3d/model'
import { useTimeline } from '@/director3d/timelineState'
import { trackFor, trackKind } from '@/director3d/trackEdit'

const KEY = 'comfytv.director3dTimelineGuide'
let ended = false

export function guideSeen(): boolean {
  if (ended) return true
  try { return localStorage.getItem(KEY) === '1' } catch { return true }
}

export function endGuide() {
  ended = true
  try { localStorage.setItem(KEY, '1') } catch { }
  useTimeline.getState().set({ guide: null })
}

const trackable = (c: Composition, id: string | undefined) => !!id && ['character', 'prop', 'group'].includes(trackKind(c, id) ?? '')

export function guideTarget(c: Composition, selected: string[]): string | null {
  return trackable(c, selected[0]) ? selected[0] : (c.characters[0]?.id ?? c.props[0]?.id ?? null)
}

export const ownsTrack = (c: Composition, selected: string[]) => trackable(c, selected[0]) && !!trackFor(c.animation, selected[0])

export interface GuideFacts { owned: boolean; menu: boolean; bound: boolean; playing: boolean }

export function followGuide(step: number, f: GuideFacts): number | null | undefined {
  if (step === 0) return f.owned ? 1 : undefined
  if (step === 1) return f.menu ? 2 : undefined
  if (step === 2) return f.menu ? undefined : f.bound ? 3 : null
  if (step === 3) return f.playing ? 4 : undefined
  return undefined
}
