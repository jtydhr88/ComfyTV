import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import type { DirectorEngine, ViewMode } from '@/director3d/engine'
import { newComposition } from '@/director3d/model'
import { lookThroughTimeline, shownView, watchPreview } from '@/director3d/playback'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { ensureTrack } from '@/director3d/trackEdit'

const base = () => compile(validate({ commands: [{ op: 'add_camera', ref: 'side', shot_size: 'full', side: 'left' }] }), newComposition('Main'), {}).composition

function fakeEngine() {
  const views: ViewMode[] = []
  const editorCamera = new THREE.PerspectiveCamera(50)
  const controls = { target: new THREE.Vector3(), update: () => {} }
  const engine = {
    editorCamera,
    controls,
    invalidate: () => {},
    setView: (v: ViewMode) => {
      views.push(v)
      if (v.kind !== 'camera') return
      editorCamera.fov = 30
      editorCamera.position.set(9, 9, 9)
    },
  } as unknown as DirectorEngine
  return { engine, views }
}

describe('lookThroughTimeline', () => {
  it('plays camera view through the main camera, keeps the picked camera on the switch, and goes back to it after', () => {
    const c = base()
    const side = c.cameras[1].id
    useDirector.getState().open('node', ensureTrack(c, c.cameras[0].id, 'Camera')![0])
    useDirector.setState({ view: 'camera', activeCamera: side })
    useTimeline.getState().set({ playing: true })
    const restore = lookThroughTimeline()
    expect(useDirector.getState()).toMatchObject({ view: 'camera', activeCamera: side })
    expect(shownView()).toEqual({ kind: 'camera', id: c.cameras[0].id })
    useTimeline.getState().set({ playing: false })
    restore()
    expect(shownView()).toEqual({ kind: 'camera', id: side })
  })

  it('borrows the camera picture in director view, keeps the switch, and puts the director view back on pause', () => {
    const c = base()
    const { engine, views } = fakeEngine()
    engine.editorCamera.position.set(1, 2, 3)
    engine.controls.target.set(0, 1, 0)
    useDirector.getState().open('node', c)
    useDirector.setState({ engine })
    useTimeline.getState().set({ playing: true })
    const restore = lookThroughTimeline()
    expect(views).toEqual([{ kind: 'camera', id: c.cameras[0].id }])
    expect(useDirector.getState().view).toBe('director')
    expect(shownView()).toEqual({ kind: 'camera', id: c.cameras[0].id })
    useTimeline.getState().set({ playing: false })
    restore()
    expect(views.at(-1)).toEqual({ kind: 'director' })
    expect([engine.editorCamera.position.toArray(), engine.controls.target.toArray(), engine.editorCamera.fov]).toEqual([[1, 2, 3], [0, 1, 0], 50])
    expect(shownView()).toEqual({ kind: 'director' })
    useDirector.setState({ engine: null })
  })
})

describe('watchPreview', () => {
  it('looks through the main camera in camera view once the playhead moves, until a camera or view is picked', () => {
    const c = base()
    const [main, side] = c.cameras.map((e) => e.id)
    useDirector.getState().open('node', c)
    useTimeline.getState().set({ time: 0, playing: false, exporting: null })
    const stop = watchPreview()
    useTimeline.getState().set({ time: 1 })
    expect(shownView()).toEqual({ kind: 'director' })
    useDirector.setState({ view: 'camera', activeCamera: side })
    useTimeline.getState().set({ time: 2 })
    expect(shownView()).toEqual({ kind: 'camera', id: main })
    expect(useDirector.getState().activeCamera).toBe(side)
    useDirector.setState({ activeCamera: main })
    useDirector.setState({ activeCamera: side })
    expect(shownView()).toEqual({ kind: 'camera', id: side })
    useTimeline.getState().set({ time: 3 })
    useDirector.setState({ view: 'director' })
    useDirector.setState({ view: 'camera' })
    expect(shownView()).toEqual({ kind: 'camera', id: side })
    useTimeline.getState().set({ exporting: 0 })
    useTimeline.getState().set({ time: 4 })
    expect(shownView()).toEqual({ kind: 'camera', id: side })
    useTimeline.getState().set({ exporting: null })
    stop()
  })
})
