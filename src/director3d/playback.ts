import { create } from '@/director3d/host/zustand'

import type { DirectorEngine, ViewMode } from '@/director3d/engine'
import { mainCamera, type Composition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'

const playbacks = new WeakMap<DirectorEngine, Playback>()

const timelineCamera = (c: Composition | null) => c && mainCamera(c)?.id

export const useLookThrough = create<{ main: boolean }>(() => ({ main: false }))

export function shownView(s = useDirector.getState()): ViewMode {
  const id = timelineCamera(s.composition)
  if (id && (useTimeline.getState().playing || (s.view === 'camera' && useLookThrough.getState().main))) return { kind: 'camera', id }
  return s.view === 'camera' && s.activeCamera ? { kind: 'camera', id: s.activeCamera } : { kind: 'director' }
}

export function watchPreview(): () => void {
  const scrub = useTimeline.subscribe((s, prev) => {
    if (s.time !== prev.time && !s.playing && !prev.playing && s.exporting === null && useDirector.getState().view === 'camera') useLookThrough.setState({ main: true })
  })
  const pick = useDirector.subscribe((s, prev) => {
    if (s.view !== prev.view || s.activeCamera !== prev.activeCamera) useLookThrough.setState({ main: false })
  })
  return () => {
    scrub()
    pick()
    useLookThrough.setState({ main: false })
  }
}

export function lookThroughTimeline(): () => void {
  const { composition: c, view, engine } = useDirector.getState()
  const id = timelineCamera(c)
  if (!id) return () => {}
  if (view === 'camera') {
    useLookThrough.setState({ main: true })
    return () => useLookThrough.setState({ main: false })
  }
  if (!engine) return () => {}
  const [position, target, fov] = [engine.editorCamera.position.clone(), engine.controls.target.clone(), engine.editorCamera.fov]
  engine.setView({ kind: 'camera', id })
  return () => {
    if (useDirector.getState().view === 'camera') return useLookThrough.setState({ main: false })
    engine.setView({ kind: 'director' })
    engine.editorCamera.position.copy(position)
    engine.controls.target.copy(target)
    engine.editorCamera.fov = fov
    engine.editorCamera.updateProjectionMatrix()
    engine.controls.update()
    engine.invalidate()
  }
}

export class Playback {
  private constructor(readonly engine: DirectorEngine) {
    engine.sampler = sampleComposition
  }

  static of(engine: DirectorEngine): Playback {
    let p = playbacks.get(engine)
    if (!p) playbacks.set(engine, (p = new Playback(engine)))
    return p
  }

  seek(time: number) {
    this.engine.sampleAt(time)
  }
}
