import * as THREE from 'three'

import { releaseShared } from '@/director3d/three/dispose'
import { GpuUnavailableError, markUnavailable } from '@/director3d/three/gpu'

const CONTEXT_ERRORS = ['Error creating WebGL context.', 'Error creating WebGL context with your selected attributes.']

export function createRenderer(options: THREE.WebGLRendererParameters = {}): THREE.WebGLRenderer {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true, ...options })
  } catch (e) {
    if (e instanceof Error && CONTEXT_ERRORS.includes(e.message)) {
      markUnavailable()
      throw new GpuUnavailableError(e.message)
    }
    throw e
  }
}
let shared: { renderer: THREE.WebGLRenderer; users: number } | null = null

function releaseLut(renderer: THREE.WebGLRenderer) {
  const probe = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshStandardMaterial())
  probe.frustumCulled = false
  renderer.render(new THREE.Scene().add(probe), new THREE.Camera())
  const drawn = renderer.properties.get(probe.material) as { uniforms?: { dfgLUT?: { value: THREE.Texture | null } } }
  drawn.uniforms?.dfgLUT?.value?.dispose()
  probe.geometry.dispose()
  probe.material.dispose()
}

export function acquireRenderer(): THREE.WebGLRenderer {
  if (!shared) {
    const renderer = createRenderer({ preserveDrawingBuffer: true })
    renderer.shadowMap.enabled = true
    shared = { renderer, users: 0 }
  }
  shared.users++
  return shared.renderer
}

export function releaseRenderer(renderer: THREE.WebGLRenderer) {
  if (shared?.renderer !== renderer || --shared.users) return
  shared = null
  releaseShared()
  releaseLut(renderer)
  renderer.forceContextLoss()
  renderer.dispose()
}
