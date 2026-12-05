import { create } from '@/director3d/host/zustand'

export type GpuState = 'available' | 'software-only' | 'unavailable'
export type GpuFeature = 'director' | 'panorama' | 'lighting'

const STRICT = { failIfMajorPerformanceCaveat: true, powerPreference: 'high-performance' } as const
const APIS = ['webgl2', 'webgl'] as const

let cached: GpuState | null = null

export class GpuUnavailableError extends Error {}

function tryContext(options?: WebGLContextAttributes): boolean {
  for (const api of APIS) {
    const gl = document.createElement('canvas').getContext(api, options) as WebGLRenderingContext | null
    if (gl) {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return true
    }
  }
  return false
}

export function probeGpu(): GpuState {
  cached ??= tryContext(STRICT) ? 'available' : tryContext() ? 'software-only' : 'unavailable'
  return cached
}

export function markUnavailable() {
  cached = 'unavailable'
}

export const useGpuNotice = create<{ feature: GpuFeature | null }>(() => ({ feature: null }))

export function ensureGpu(feature: GpuFeature): boolean {
  if (probeGpu() === 'available') return true
  useGpuNotice.setState({ feature })
  return false
}