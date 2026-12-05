import * as THREE from 'three'
import { expect, it, vi } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { DirectorEngine } from '@/director3d/engine'
import { MAIN_CAMERA_ID, newComposition } from '@/director3d/model'
import { updateEntity } from '@/director3d/ops'

const gl = vi.hoisted(() => ({ renders: [] as { width: number; height: number; grid: boolean }[], seen: [] as string[], released: 0 }))

vi.mock('@/director3d/three/renderer', () => ({
  acquireRenderer: () => {
    const domElement = document.createElement('canvas')
    const own = {
      domElement,
      shadowMap: {},
      setSize: (width: number, height: number) => Object.assign(domElement, { width, height }),
      render: (scene: THREE.Scene, camera: THREE.Camera) => {
        gl.renders.push({ width: domElement.width, height: domElement.height, grid: scene.getObjectsByProperty('type', 'GridHelper').some((o) => o.visible) })
        gl.seen = []
        scene.traverseVisible((o) => { if ((o.name === 'GroundAxes' || o.userData.text) && o.layers.test(camera.layers)) gl.seen.push(o.userData.text ?? o.name) })
      },
    }
    const stub: object = new Proxy(own, { get: (o, k) => (k in o ? o[k as keyof typeof o] : () => stub) })
    return stub
  },
  releaseRenderer: () => { gl.released++ },
}))

const frames = vi.hoisted(() => ({ queue: [] as FrameRequestCallback[], at: 0 }))

function step() {
  const run = frames.queue.splice(0)
  frames.at += 16
  for (const f of run) f(frames.at)
  return run.length
}

function engineIn(host = document.createElement('div')) {
  frames.queue = []
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.queue.push(f))
  vi.stubGlobal('cancelAnimationFrame', () => { frames.queue = [] })
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never)
  return new DirectorEngine(host)
}

it('going back to director view leaves the editor camera where the camera was, with its FOV', () => {
  const engine = engineIn()
  const c = updateEntity(newComposition('Main'), { kind: 'camera', id: MAIN_CAMERA_ID }, { position: { x: 3, y: 2, z: 7 }, lookAt: { x: 0, y: 1, z: 0 }, fov: 30 })
  engine.applyComposition(c)
  engine.setView({ kind: 'camera', id: MAIN_CAMERA_ID })
  const there = engine.viewCamera()
  engine.setView({ kind: 'director' })
  expect(engine.viewCamera()).toEqual(there)
  expect(engine.editorCamera.fov).toBe(30)
  engine.dispose()
  vi.unstubAllGlobals()
})

it('renders a shot on the one renderer at its own size, without helpers, and hands back a copy', () => {
  const host = document.createElement('div')
  const engine = engineIn(host)
  engine.applyComposition(newComposition('Main'))
  gl.renders = []
  const shot = engine.shots.render(MAIN_CAMERA_ID, 640, 360)
  expect(gl.renders).toEqual([{ width: 640, height: 360, grid: false }])
  expect(shot).not.toBe(engine.renderer.domElement)
  expect([shot.width, shot.height]).toEqual([640, 360])
  expect(host.contains(engine.canvas)).toBe(true)
  expect(host.contains(engine.renderer.domElement)).toBe(false)
  const released = gl.released
  engine.dispose()
  expect(gl.released).toBe(released + 1)
  expect(host.contains(engine.canvas)).toBe(false)
  vi.unstubAllGlobals()
})

it('keeps the name labels in shots and the labels, grid and ground axes in the film', () => {
  const engine = engineIn()
  engine.applyComposition(compile(validate({ commands: [{ op: 'add_character', ref: 'hero', at: { x: 0, z: 0.5 } }] }), newComposition('Main'), {}).composition)
  const name = engine.sync.characters.values().next().value!.label!.userData.text
  engine.shots.render(MAIN_CAMERA_ID, 640, 360)
  expect([gl.renders.at(-1)!.grid, gl.seen]).toEqual([false, [name]])
  engine.shots.render(MAIN_CAMERA_ID, 640, 360, 'film')
  expect([gl.renders.at(-1)!.grid, new Set(gl.seen)]).toEqual([true, new Set(['GroundAxes', name])])
  engine.shots.render(MAIN_CAMERA_ID, 640, 360, 'none')
  expect([gl.renders.at(-1)!.grid, gl.seen]).toEqual([false, []])
  engine.setLabels(false)
  engine.shots.render(MAIN_CAMERA_ID, 640, 360, 'film')
  expect(gl.seen).toEqual(['GroundAxes'])
  engine.dispose()
  vi.unstubAllGlobals()
})

it('draws only while something changes', () => {
  const engine = engineIn()
  engine.applyComposition(newComposition('Main'))
  for (let i = 0; i < 60 && step(); i++);
  gl.renders = []
  expect(step()).toBe(0)
  engine.setLabels(false)
  expect(step()).toBe(1)
  expect(gl.renders).toHaveLength(1)
  const times: number[] = []
  const hook = (dt: number) => times.push(dt)
  engine.frameHooks.add(hook)
  for (let i = 0; i < 3; i++) step()
  expect(times).toEqual([0, 0.016, 0.016])
  engine.frameHooks.delete(hook)
  step()
  expect(step()).toBe(0)
  engine.keys.add('w')
  step()
  expect(frames.queue).toHaveLength(1)
  engine.keys.delete('w')
  step()
  expect(step()).toBe(0)
  engine.dispose()
  vi.unstubAllGlobals()
})
