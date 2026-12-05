import * as THREE from 'three'

const axis = (to: THREE.Vector3, color: number) =>
  new THREE.Line(new THREE.BufferGeometry().setFromPoints([to.clone().negate(), to]), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.5 }))

export function groundSet() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: '#0d1829', roughness: 0.9, transparent: true, opacity: 0.4 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  ground.name = 'Ground'
  const grid = new THREE.GridHelper(20, 20, '#3b7a9e', '#1e4d6a')
  ;(grid.material as THREE.Material).transparent = true
  ;(grid.material as THREE.Material).opacity = 0.8
  const axes = new THREE.Group().add(axis(new THREE.Vector3(30, 0, 0), 0xcc2233), axis(new THREE.Vector3(0, 0, 30), 0x2255cc))
  axes.name = 'GroundAxes'
  return { ground, grid, axes }
}
