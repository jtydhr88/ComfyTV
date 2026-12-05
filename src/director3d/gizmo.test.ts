import * as THREE from 'three'
import { expect, it } from 'vitest'

import { axisRatio, Gizmo, type TransformChange } from '@/director3d/gizmo'

it('snaps moves to whole world units and leaves turning free', () => {
  const gizmo = new Gizmo(new THREE.PerspectiveCamera(), document.createElement('div'), new THREE.Group(), () => {}, () => {})
  gizmo.setSnap(true)
  expect([gizmo.controls.translationSnap, gizmo.controls.rotationSnap]).toEqual([1, null])
  gizmo.setSnap(false)
  expect([gizmo.controls.translationSnap, gizmo.controls.rotationSnap]).toEqual([null, null])
  gizmo.dispose()
})

it('takes the ratio of the dragged axis, or of the axis that changed most on a plane handle', () => {
  const start = new THREE.Vector3(1, 2, 1)
  expect(axisRatio(new THREE.Vector3(1, 3, 1), start, 'Y')).toBe(1.5)
  expect(axisRatio(new THREE.Vector3(1.2, 2, 0.25), start, 'XZ')).toBe(0.25)
})

it('scales one object uniformly while Shift is held on a single-axis handle', () => {
  const root = new THREE.Group()
  const a = new THREE.Group()
  a.scale.set(1, 2, 1)
  root.add(a)
  let out: TransformChange[] = []
  const dom = document.createElement('div')
  const gizmo = new Gizmo(new THREE.PerspectiveCamera(), dom, root, (changes) => { out = changes }, () => {})
  gizmo.setMode('scale')
  gizmo.attach([{ id: 'a', object: a }])
  gizmo.controls.dispatchEvent({ type: 'dragging-changed', value: true })
  dom.dispatchEvent(new PointerEvent('pointermove', { shiftKey: true }))
  gizmo.controls.axis = 'X'
  a.scale.set(2, 2, 1)
  gizmo.controls.dispatchEvent({ type: 'objectChange' })
  expect(out).toEqual([{ id: 'a', scale: { x: 2, y: 4, z: 2 }, uniform: true }])
  dom.dispatchEvent(new PointerEvent('pointermove', { shiftKey: false }))
  a.scale.set(2, 2, 1)
  gizmo.controls.dispatchEvent({ type: 'objectChange' })
  expect(out).toEqual([{ id: 'a', scale: { x: 2, y: 2, z: 1 } }])
  gizmo.dispose()
})

it('spreads a multi-selection on the floor when scaling, keeping each height and size', () => {
  const root = new THREE.Group()
  const a = new THREE.Group()
  const b = new THREE.Group()
  a.position.set(-1, 0.5, 0)
  b.position.set(1, 0, 2)
  b.scale.setScalar(1.5)
  root.add(a, b)
  let out: TransformChange[] = []
  const gizmo = new Gizmo(new THREE.PerspectiveCamera(), document.createElement('div'), root, (changes) => { out = changes }, () => {})
  gizmo.setMode('scale')
  gizmo.attach([{ id: 'a', object: a }, { id: 'b', object: b }])
  expect(gizmo.controls.showY).toBe(false)
  gizmo.controls.dispatchEvent({ type: 'dragging-changed', value: true })
  gizmo.controls.object!.scale.set(2, 3, 2)
  gizmo.controls.dispatchEvent({ type: 'objectChange' })
  expect(out).toEqual([{ id: 'a', position: { x: -2, y: 0.5, z: -1 } }, { id: 'b', position: { x: 2, y: 0, z: 3 } }])
  expect(b.scale.x).toBe(1.5)
  gizmo.controls.dispatchEvent({ type: 'dragging-changed', value: false })
  gizmo.attach([{ id: 'a', object: a }])
  expect(gizmo.controls.showY).toBe(true)
})

it('holds a multi-selection at the middle of the box around it, as the original does', () => {
  const root = new THREE.Group()
  root.scale.setScalar(3)
  const body = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.8, 0.3)).translateY(0.9)); return g }
  const [a, b] = [body(), body()]
  a.position.set(-1, 0, 0)
  b.position.set(1, 0, 2)
  root.add(a, b)
  root.updateMatrixWorld(true)
  const gizmo = new Gizmo(new THREE.PerspectiveCamera(), document.createElement('div'), root, () => {}, () => {})
  gizmo.attach([{ id: 'a', object: a }, { id: 'b', object: b }])
  const at = gizmo.controls.object!.position
  expect([at.x, at.y, at.z].map((n) => Math.round(n * 1000) / 1000)).toEqual([0, 0.9, 1])
  gizmo.dispose()
})

it('lets go of the selection while disabled and takes it back when enabled again', () => {
  const root = new THREE.Group()
  const a = new THREE.Group()
  root.add(a)
  const gizmo = new Gizmo(new THREE.PerspectiveCamera(), document.createElement('div'), root, () => {}, () => {})
  gizmo.attach([{ id: 'a', object: a }])
  expect(gizmo.controls.object).toBe(a)
  gizmo.setEnabled(false)
  expect(gizmo.controls.object).toBeUndefined()
  gizmo.attach([{ id: 'a', object: a }])
  expect(gizmo.controls.object).toBeUndefined()
  gizmo.setEnabled(true)
  expect(gizmo.controls.object).toBe(a)
})
