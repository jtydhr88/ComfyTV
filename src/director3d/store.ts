import { create } from '@/director3d/host/zustand'

import type { DirectorEngine, TransformMode } from '@/director3d/engine'
import { findEntity, type Composition, type EntityRef } from '@/director3d/model'
import { useTimeline } from '@/director3d/timelineState'

const HISTORY = 50

export type NavPanel = 'scene' | 'character' | 'camera' | 'panorama' | 'aspect' | 'code'
type ViewKind = 'director' | 'camera'

interface DirectorState {
  nodeId: string | null
  composition: Composition | null
  past: Composition[]
  future: Composition[]
  dragging: boolean
  selected: string[]
  nav: NavPanel
  navOpen: boolean
  view: ViewKind
  activeCamera: string | null
  mode: TransformMode
  labels: boolean
  snap: boolean
  tab: string
  toast: string
  toastAction: { label: string; run: () => void } | null
  rendering: number | null
  uploading: boolean
  engine: DirectorEngine | null
  open: (nodeId: string, composition: Composition) => void
  close: () => void
  commit: (next: Composition, transient?: boolean) => void
  undo: () => void
  redo: () => void
  select: (ids: string[]) => void
  setMode: (mode: TransformMode) => void
  notify: (text: string, action?: { label: string; run: () => void }) => void
}

let toastTimer = 0

export const leadOf = (ids: string[]) => ids[ids.length - 1]

const emptyFirst = (c: Composition | null, ids: string[]) => !!c && c.emptyObjects.some((e) => e.id === leadOf(ids))

const onCamera = (c: Composition, s: DirectorState) =>
  c.cameras.some((e) => e.id === s.activeCamera) ? {} : { activeCamera: c.cameras[0]?.id ?? null, view: c.cameras.length ? s.view : ('director' as const) }

export const useDirector = create<DirectorState>((set, get) => ({
  nodeId: null,
  composition: null,
  past: [],
  future: [],
  dragging: false,
  selected: [],
  nav: 'scene',
  navOpen: true,
  view: 'director',
  activeCamera: null,
  mode: 'translate',
  labels: true,
  snap: false,
  tab: 'attrs',
  toast: '',
  toastAction: null,
  rendering: null,
  uploading: false,
  engine: null,
  open: (nodeId, composition) => set({ nodeId, composition, past: [], future: [], dragging: false, selected: [], view: 'director', activeCamera: composition.cameras[0]?.id ?? null, tab: 'attrs' }),
  close: () => set({ nodeId: null, composition: null, past: [], future: [], selected: [], engine: null }),
  commit: (next, transient = false) => {
    const { composition, dragging, past } = get()
    if (!composition || next === composition) return
    set({ composition: next, past: dragging ? past : [...past, composition].slice(-HISTORY), future: [], dragging: transient, ...onCamera(next, get()) })
  },
  undo: () => {
    const { past, composition, future } = get()
    if (!past.length || !composition) return
    set({ composition: past[past.length - 1], past: past.slice(0, -1), future: [composition, ...future], dragging: false, ...onCamera(past[past.length - 1], get()) })
  },
  redo: () => {
    const { past, composition, future } = get()
    if (!future.length || !composition) return
    set({ composition: future[0], past: [...past, composition], future: future.slice(1), dragging: false, ...onCamera(future[0], get()) })
  },
  select: (selected) => {
    useTimeline.getState().set({ picked: null })
    set({ selected, tab: 'attrs', ...(emptyFirst(get().composition, selected) && { mode: 'translate' as const }) })
  },
  setMode: (mode) => set({ mode: emptyFirst(get().composition, get().selected) ? 'translate' : mode }),
  notify: (toast, action) => {
    clearTimeout(toastTimer)
    set({ toast, toastAction: action ?? null })
    toastTimer = window.setTimeout(() => set({ toast: '', toastAction: null }), action ? 8000 : 2000)
  },
}))

export function selectedRefs(): EntityRef[] {
  const { composition, selected } = useDirector.getState()
  return composition ? selected.map((id) => findEntity(composition, id)).filter((r): r is EntityRef => !!r) : []
}

export const scene = () => useDirector.getState().composition!

export function switchView(kind: ViewKind) {
  const { composition, selected, activeCamera, select } = useDirector.getState()
  const cameras = composition?.cameras ?? []
  const lead = cameras.find((c) => c.id === leadOf(selected))?.id
  const pick = lead ?? (cameras.some((c) => c.id === activeCamera) ? activeCamera : cameras[0]?.id)
  if (kind === 'camera' && !pick) return
  if (kind === 'camera') select([pick!])
  else if (lead) select([])
  useDirector.setState({ view: kind, activeCamera: pick ?? null })
}
