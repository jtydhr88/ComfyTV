import type { SpeedCurve } from '@/director3d/model'
import { curveOf, sameTime } from '@/director3d/timeline'
import type { CurveSegment } from '@/director3d/timelineState'
import { keyTimes, type TrackRef } from '@/director3d/trackEdit'

export const LINEAR = curveOf('linear')

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

export function parseCurve(s: string): SpeedCurve | null {
  const n = s.split(',').map((v) => Number.parseFloat(v.trim()))
  if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null
  return { preset: 'custom', x1: clamp01(n[0]), y1: n[1], x2: clamp01(n[2]), y2: n[3] }
}

export function segmentCurve(ref: TrackRef, prop: CurveSegment['prop'], span: [number, number]): SpeedCurve | undefined {
  const own = ref.track.speedCurveSegments?.find((s) => s.propertyKey === prop && sameTime(s.start, span[0]) && sameTime(s.end, span[1]))?.curve
  return own ?? (ref.track.speedCurveSegments?.length ? undefined : ref.track.speedCurve)
}

export function liveSegment(refs: TrackRef[], seg: CurveSegment, selectedId: string | undefined): TrackRef | null {
  const ref = refs.find((r) => r.track.id === seg.trackId)
  if (!ref || ref.track.targetId !== selectedId) return null
  const times = keyTimes(ref, seg.prop)
  return times.some((k, i) => i > 0 && sameTime(times[i - 1], seg.span[0]) && sameTime(k, seg.span[1])) ? ref : null
}
