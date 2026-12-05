import { expect, it, vi } from 'vitest'

const made = vi.hoisted(() => [] as { forceContextLoss: () => void; dispose: () => void }[])
const lut = vi.hoisted(() => ({ dispose: vi.fn<() => void>() }))

vi.mock('three', async (original) => ({
  ...(await original<typeof import('three')>()),
  WebGLRenderer: class {
    shadowMap = { enabled: false }
    forceContextLoss = vi.fn<() => void>()
    dispose = vi.fn<() => void>()
    render = vi.fn<() => void>()
    properties = { get: () => ({ uniforms: { dfgLUT: { value: lut } } }) }
    constructor() { made.push(this) }
  },
}))

const { acquireRenderer, releaseRenderer } = await import('@/director3d/three/renderer')

it('shares one renderer and gives its context back when the last user lets go', () => {
  const a = acquireRenderer()
  const b = acquireRenderer()
  expect(b).toBe(a)
  expect(made).toHaveLength(1)
  expect(a.shadowMap.enabled).toBe(true)
  const [gl] = made
  releaseRenderer(a)
  expect(gl.forceContextLoss).not.toHaveBeenCalled()
  releaseRenderer(b)
  expect(gl.forceContextLoss).toHaveBeenCalledOnce()
  expect(gl.dispose).toHaveBeenCalledOnce()
  expect(lut.dispose).toHaveBeenCalledOnce()
  expect(acquireRenderer()).not.toBe(a)
  expect(made).toHaveLength(2)
})
