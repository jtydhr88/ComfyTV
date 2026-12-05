import * as THREE from 'three'
import { describe, expect, it } from 'vitest'

import { buildLight, DEFAULT_LIGHTING, isLight, keyDirection, SceneLights, updateLight } from '@/director3d/lighting'
import type { Prop } from '@/director3d/model'

const prop = (patch: Partial<Prop>): Prop => ({
  id: 'l1', label: 'Light 1', assetId: 'light_spot', position: { x: 0, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 },
  uniformScale: 1, visible: true, locked: false, ...patch,
})

describe('lighting', () => {
  it('points the sun from its azimuth and height', () => {
    expect(keyDirection(0, 90).y).toBeCloseTo(1)
    const side = keyDirection(90, 0)
    expect(side.x).toBeCloseTo(1)
    expect(side.z).toBeCloseTo(0)
  })

  it('applies scene lighting to the sun, fill and ambient lights', () => {
    const scene = new THREE.Scene()
    const lights = new SceneLights(scene)
    lights.apply({ ...DEFAULT_LIGHTING, key: 2, keyColor: '#ff0000', fill: 0, ambient: 0.5 })
    const sun = scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight && o.castShadow)!
    expect(sun.intensity).toBe(2)
    expect(sun.color.getHexString()).toBe('ff0000')
    expect(scene.children.find((o): o is THREE.AmbientLight => o instanceof THREE.AmbientLight)!.intensity).toBeCloseTo(0.525)
  })

  it('places the sun and its shadow box as the original does', () => {
    const scene = new THREE.Scene()
    new SceneLights(scene)
    const sun = scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight && o.castShadow)!
    expect(sun.position.toArray().map((v) => Math.round(v * 10) / 10)).toEqual([5, 10, 5])
    expect([sun.shadow.camera.near, sun.shadow.camera.far, sun.shadow.camera.left, sun.shadow.camera.top]).toEqual([0.5, 50, -5, 5])
  })

  it('builds a spotlight aimed along the prop and scales its strength with the scene', () => {
    const group = buildLight('light_spot', new THREE.MeshBasicMaterial())
    updateLight(group, prop({ color: '#00ff00', intensity: 4, spotAngle: 20 }), 2)
    const spot = group.getObjectsByProperty('isSpotLight', true)[0] as THREE.SpotLight
    expect(spot.color.getHexString()).toBe('00ff00')
    expect(spot.angle).toBeCloseTo(THREE.MathUtils.degToRad(20))
    expect(spot.target.position.z).toBe(-1)
    const weak = buildLight('light_spot', new THREE.MeshBasicMaterial())
    updateLight(weak, prop({ intensity: 4 }), 1)
    expect(spot.intensity).toBeCloseTo((weak.getObjectsByProperty('isSpotLight', true)[0] as THREE.SpotLight).intensity * 4)
  })

  it('tells lights from other props', () => {
    expect(isLight('light_point')).toBe(true)
    expect(isLight('chair')).toBe(false)
    expect(buildLight('light_point', new THREE.MeshBasicMaterial()).getObjectsByProperty('isPointLight', true)).toHaveLength(1)
  })
})
