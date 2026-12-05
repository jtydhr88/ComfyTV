import * as THREE from 'three'

import { onHelperLayer } from '@/director3d/markers'
import type { Lighting, Prop, PropAssetId } from '@/director3d/model'

export const DEFAULT_LIGHTING: Lighting = { key: 1.2, keyColor: '#ffffff', keyAzimuth: 45, keyElevation: 55, fill: 0.75, ambient: 1 }

export const LIGHT_ASSETS = ['light_point', 'light_spot'] as const satisfies PropAssetId[]

export const LIGHT_DEFAULTS: Record<(typeof LIGHT_ASSETS)[number], Partial<Prop>> = {
  light_point: { color: '#ffe2b8', intensity: 5, position: { x: 0, y: 2.6, z: 1 } },
  light_spot: { color: '#ffffff', intensity: 6, spotAngle: 35, position: { x: 0, y: 3, z: 2.5 }, rotation: { x: -40, y: 0, z: 0 } },
}

export const isLight = (id: PropAssetId) => id === 'light_point' || id === 'light_spot'

const SUN_DISTANCE = Math.hypot(5, 10, 5)
const AMBIENT = 1.05
const HEMI = 0.85
const STRENGTH = 2.5

export function keyDirection(azimuth: number, elevation: number): THREE.Vector3 {
  const az = THREE.MathUtils.degToRad(azimuth)
  const el = THREE.MathUtils.degToRad(elevation)
  return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
}

export class SceneLights {
  private ambient = new THREE.AmbientLight('#ffffff', AMBIENT)
  private hemi = new THREE.HemisphereLight('#ffffff', '#2c3140', HEMI)
  private sun = new THREE.DirectionalLight('#ffffff', DEFAULT_LIGHTING.key)
  private fill = new THREE.DirectionalLight('#f5f8ff', DEFAULT_LIGHTING.fill)

  constructor(scene: THREE.Scene) {
    this.sun.castShadow = true
    this.sun.shadow.mapSize.set(1024, 1024)
    Object.assign(this.sun.shadow.camera, { near: 0.5, far: 50 })
    this.fill.position.set(-5, 3, -5)
    scene.add(this.ambient, this.hemi, this.sun, this.fill)
    this.apply(DEFAULT_LIGHTING)
  }

  apply(l: Lighting = DEFAULT_LIGHTING) {
    this.sun.intensity = l.key
    this.sun.color.set(l.keyColor)
    this.sun.position.copy(keyDirection(l.keyAzimuth, l.keyElevation).multiplyScalar(SUN_DISTANCE))
    this.fill.intensity = l.fill
    this.ambient.intensity = AMBIENT * l.ambient
    this.hemi.intensity = HEMI * l.ambient
  }
}

function bulb(spot: boolean, material: THREE.Material): THREE.Object3D {
  const group = new THREE.Group()
  group.add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), material))
  if (spot) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.7, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd27a', wireframe: true, transparent: true, opacity: 0.5 }))
    cone.rotation.x = Math.PI / 2
    cone.position.z = -0.35
    group.add(cone)
  }
  return onHelperLayer(group)
}

export function buildLight(assetId: PropAssetId, material: THREE.Material): THREE.Group {
  const group = new THREE.Group()
  const spot = assetId === 'light_spot'
  const light = spot ? new THREE.SpotLight('#ffffff', 1, 0, Math.PI / 5, 0.4, 2) : new THREE.PointLight('#ffffff', 1, 0, 2)
  if (light instanceof THREE.SpotLight) {
    light.castShadow = true
    light.shadow.mapSize.set(1024, 1024)
    light.target.position.set(0, 0, -1)
    group.add(light.target)
  }
  group.add(light, bulb(spot, material))
  return group
}

export function updateLight(group: THREE.Object3D, prop: Prop, sceneScale: number) {
  const light = group.getObjectsByProperty('isLight', true)[0] as THREE.PointLight | THREE.SpotLight | undefined
  if (!light) return
  light.color.set(prop.color ?? '#ffffff')
  light.intensity = (prop.intensity ?? 5) * STRENGTH * (2 * sceneScale) ** 2
  if (light instanceof THREE.SpotLight) light.angle = THREE.MathUtils.degToRad(Math.min(80, Math.max(5, prop.spotAngle ?? 35)))
}
