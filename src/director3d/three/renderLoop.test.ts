import { expect, it, vi } from 'vitest'

import { RenderLoop, WatchedSet } from '@/director3d/three/renderLoop'

function fakeFrames() {
  let queue: FrameRequestCallback[] = []
  let at = 1000
  return {
    request: (f: FrameRequestCallback) => queue.push(f),
    cancel: () => { queue = [] },
    step: (ms = 16) => {
      const run = queue
      queue = []
      at += ms
      for (const f of run) f(at)
      return run.length
    },
  }
}

it('draws once per wake and then waits', () => {
  const f = fakeFrames()
  const tick = vi.fn<(dt: number) => boolean>(() => false)
  const loop = new RenderLoop(tick, f.request, f.cancel)
  loop.wake()
  loop.wake()
  expect(f.step()).toBe(1)
  expect(f.step()).toBe(0)
  expect(tick).toHaveBeenCalledOnce()
})

it('keeps going while busy, with the time since the last frame, capped at a tenth of a second', () => {
  const f = fakeFrames()
  let busy = 3
  const times: number[] = []
  const loop = new RenderLoop((dt) => { times.push(dt); return --busy > 0 }, f.request, f.cancel)
  loop.wake()
  f.step()
  f.step(20)
  f.step(500)
  expect(f.step()).toBe(0)
  expect(times).toEqual([0, 0.02, 0.1])
})

it('starts again from a zero step after waiting', () => {
  const f = fakeFrames()
  const times: number[] = []
  const loop = new RenderLoop((dt) => { times.push(dt); return times.length === 1 }, f.request, f.cancel)
  loop.wake()
  f.step()
  f.step()
  f.step(5000)
  loop.wake()
  f.step()
  expect(times).toEqual([0, 0.016, 0])
})

it('a wake during a frame asks for the next one', () => {
  const f = fakeFrames()
  let loop: RenderLoop | null = null
  let n = 0
  loop = new RenderLoop(() => { if (++n === 1) loop!.wake(); return false }, f.request, f.cancel)
  loop.wake()
  f.step()
  expect(f.step()).toBe(1)
  expect(f.step()).toBe(0)
})

it('stops for good', () => {
  const f = fakeFrames()
  const tick = vi.fn<(dt: number) => boolean>(() => true)
  const loop = new RenderLoop(tick, f.request, f.cancel)
  loop.wake()
  loop.stop()
  expect(f.step()).toBe(0)
  loop.wake()
  expect(f.step()).toBe(0)
  expect(tick).not.toHaveBeenCalled()
})

it('a watched set wakes on every add', () => {
  const added = vi.fn<() => void>()
  const hooks = new WatchedSet<string>(added)
  hooks.add('a').add('b')
  expect(added).toHaveBeenCalledTimes(2)
  expect([...hooks]).toEqual(['a', 'b'])
})
