import { create } from '@/director3d/host/zustand'

import type { TrackProperty } from '@/director3d/model'
import type { PathShape } from '@/director3d/paths'

export type DrawTool = PathShape | 'pencil' | 'pen'

export type Picked =
  | { kind: 'path'; pathId: string; editing: boolean }
  | { kind: 'point'; pathId: string; index: number }
  | { kind: 'key'; trackId: string; prop: TrackProperty | null; time: number }

export interface CurveSegment { trackId: string; prop: TrackProperty; span: [number, number] }

interface TimelineState {
  time: number
  playing: boolean
  loop: boolean
  autoKey: boolean
  ms: boolean
  fps: 30 | 60
  scale: number
  height: number
  open: boolean
  collapsed: boolean
  expanded: string[]
  drawing: { targetId: string; tool: 'pencil' | 'pen' } | null
  picked: Picked | null
  curve: CurveSegment | null
  drawMenu: { owner: string; targetId: string; x: number; y: number } | null
  guide: number | null
  exporting: number | null
  exportDuration: number | null
  exportAspect: number | null
  exportSide: number | null
  set: (patch: Partial<Omit<TimelineState, 'set'>>) => void
}

const MIN_DOCK = 130

export const dockHeight = (h: number, viewport: number) => Math.min(Math.max(MIN_DOCK, viewport * 0.68), Math.max(MIN_DOCK, Math.round(h)))

export const useTimeline = create<TimelineState>((set) => ({
  time: 0,
  playing: false,
  loop: true,
  autoKey: false,
  ms: false,
  fps: 30,
  scale: 220,
  height: MIN_DOCK,
  open: false,
  collapsed: false,
  expanded: [],
  drawing: null,
  picked: null,
  curve: null,
  drawMenu: null,
  guide: null,
  exporting: null,
  exportDuration: null,
  exportAspect: null,
  exportSide: null,
  set,
}))
