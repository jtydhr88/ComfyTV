import * as THREE from 'three'

import type { DirectorEngine } from '@/director3d/engine'

const VERTEX = `
#include <common>
#include <skinning_pars_vertex>
varying float vDepth;
void main() {
  #include <skinbase_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  #include <project_vertex>
  vDepth = -mvPosition.z;
}`

const FRAGMENT = `
uniform float uNear;
uniform float uFar;
varying float vDepth;
void main() {
  float d = clamp((uFar - vDepth) / (uFar - uNear), 0.0, 1.0);
  gl_FragColor = vec4(vec3(d * d * (3.0 - 2.0 * d) * 0.25 + d * 0.75), 1.0);
}`

const BLACK = new THREE.Color('#000000')

export function depthRange(camera: THREE.Vector3, bounds: THREE.Sphere, floor: number): { near: number; far: number } {
  const radius = Math.max(bounds.radius, floor)
  const center = camera.distanceTo(bounds.center)
  const near = Math.max(0, center - radius * 1.1)
  return { near, far: Math.max(near + floor, center + radius * 1.6) }
}

export class DepthPass {
  private material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { uNear: { value: 0 }, uFar: { value: 10 } } })

  constructor(private engine: DirectorEngine) {}

  private bounds(): THREE.Sphere {
    const box = new THREE.Box3()
    const { sync } = this.engine
    for (const map of [sync.characters, sync.props]) for (const entry of map.values()) if (entry.group.visible) box.expandByObject(entry.group)
    if (box.isEmpty()) box.setFromCenterAndSize(this.engine.root.getWorldPosition(new THREE.Vector3()), new THREE.Vector3(6, 3, 6).multiplyScalar(this.engine.root.scale.x))
    return box.getBoundingSphere(new THREE.Sphere())
  }

  render(cameraId: string, width: number, height: number): HTMLCanvasElement {
    const { scene, sync } = this.engine
    const source = sync.cameras.get(cameraId)?.camera ?? this.engine.editorCamera
    const range = depthRange(source.getWorldPosition(new THREE.Vector3()), this.bounds(), 4 * this.engine.root.scale.x)
    this.material.uniforms.uNear.value = range.near
    this.material.uniforms.uFar.value = range.far
    const background = scene.background
    scene.background = BLACK
    scene.overrideMaterial = this.material
    try {
      return this.engine.shots.render(cameraId, width, height, 'none')
    } finally {
      scene.overrideMaterial = null
      scene.background = background
    }
  }

  dispose() {
    this.material.dispose()
  }
}
