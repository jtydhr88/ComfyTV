import * as THREE from 'three'

export const HELPER_LAYER = 1
export const CAMERA_COLOR = '#ff9f0a'

export function onHelperLayer<T extends THREE.Object3D>(object: T): T {
  object.traverse((o) => o.layers.set(HELPER_LAYER))
  return object
}

const LABEL_FONT = 44

export function makeLabel(text: string, height = 0.18, ink = '#fff'): THREE.Sprite {
  const canvas = document.createElement('canvas')
  const g = canvas.getContext('2d')!
  const font = `bold ${LABEL_FONT}px "PingFang SC", "Microsoft YaHei", sans-serif`
  g.font = font
  canvas.width = Math.ceil(g.measureText(text).width + 0.8 * LABEL_FONT)
  canvas.height = Math.ceil(1.5 * LABEL_FONT)
  g.font = font
  g.fillStyle = 'rgba(0, 0, 0, 0.55)'
  g.beginPath()
  g.roundRect(0, 0, canvas.width, canvas.height, 0.3 * LABEL_FONT)
  g.fill()
  g.fillStyle = ink
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, canvas.width / 2, canvas.height / 2)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true }))
  sprite.scale.set((height * canvas.width) / canvas.height, height, 1)
  sprite.renderOrder = 10
  sprite.userData.text = text
  return sprite
}

export function cameraMarker(): THREE.Group {
  const group = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ color: CAMERA_COLOR })
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.2), material)
  body.position.z = 0.1
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.08, 16), material)
  lens.rotation.x = Math.PI / 2
  lens.position.z = -0.04
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#5ddcff', transparent: true, opacity: 0.55 }))
  lines.name = 'frustum'
  lines.raycast = () => {}
  group.add(body, lens, lines)
  return onHelperLayer(group)
}

export function updateFrustum(marker: THREE.Object3D, fov: number, aspect: number, depth = 0.8) {
  const lines = marker.getObjectByName('frustum') as THREE.LineSegments
  const h = Math.tan(THREE.MathUtils.degToRad(fov / 2)) * depth
  const w = h * aspect
  const c = [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => [x, y, -depth])
  const pts = c.flatMap((p, i) => [0, 0, 0, ...p, ...p, ...c[(i + 1) % 4]])
  lines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3))
}

export function selectionRing(radius = 0.5): THREE.Mesh {
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.9, radius, 48),
    new THREE.MeshBasicMaterial({ color: '#5b8cff', transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.01
  return onHelperLayer(ring)
}

export function ringAround(group: THREE.Object3D, ring = selectionRing(1)): THREE.Mesh {
  ring.removeFromParent()
  const size = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()).divide(group.getWorldScale(new THREE.Vector3()))
  const r = Math.max(0.3, Math.hypot(size.x, size.z) / 2 + 0.05)
  ring.scale.set(r, r, 1)
  ring.visible = true
  group.add(ring)
  return ring
}

export function jointDot(): THREE.Mesh {
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: '#5ddcff', depthTest: false, transparent: true, opacity: 0.9 }))
  dot.renderOrder = 11
  return onHelperLayer(dot)
}

export function emptyMarker(): THREE.Object3D {
  const group = new THREE.Group()
  const axes = new THREE.AxesHelper(0.4)
  axes.raycast = () => {}
  group.add(axes, new THREE.Mesh(new THREE.OctahedronGeometry(0.08), new THREE.MeshBasicMaterial({ color: '#f5c542', wireframe: true })))
  return onHelperLayer(group)
}
