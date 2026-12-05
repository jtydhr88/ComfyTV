import * as THREE from 'three'

const FLY_KEYS = new Set(['w', 'a', 's', 'd', 'q', 'e'])

export const flying = (keys: Iterable<string>) => [...keys].some((k) => FLY_KEYS.has(k))

export function fly(camera: THREE.Camera, target: THREE.Vector3, keys: Set<string>, distance: number) {
  const forward = camera.getWorldDirection(new THREE.Vector3())
  const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize()
  const move = new THREE.Vector3()
  if (keys.has('w')) move.add(forward)
  if (keys.has('s')) move.sub(forward)
  if (keys.has('d')) move.add(right)
  if (keys.has('a')) move.sub(right)
  if (keys.has('e')) move.y += 1
  if (keys.has('q')) move.y -= 1
  move.multiplyScalar(distance)
  camera.position.add(move)
  target.add(move)
}
