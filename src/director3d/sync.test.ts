import * as THREE from 'three'
import { expect, it, vi } from 'vitest'

import { compile } from '@/director3d/agent/compile'
import { validate } from '@/director3d/agent/validate'
import { loadModel } from '@/director3d/loaders'
import { newComposition } from '@/director3d/model'
import { addEmptyObject, addProp, removeEntities } from '@/director3d/ops'
import { SceneSync } from '@/director3d/sync'

const bare = () => ({ ...newComposition('Main'), cameras: [] })

vi.mock('@/director3d/loaders', async (original) => ({ ...(await original<typeof import('@/director3d/loaders')>()), loadModel: vi.fn<() => Promise<never>>(() => Promise.reject(new Error('bad file'))) }))

it('reports a model that cannot be read', async () => {
  const failed = vi.fn<() => void>()
  const sync = new SceneSync(new THREE.Group(), () => {}, failed)
  sync.apply(addProp(bare(), 'model', { x: 0, y: 0, z: 0 }, { modelUrl: '/view?filename=chair.glb', modelName: 'chair.glb' })[0])
  await vi.waitFor(() => expect(failed).toHaveBeenCalledOnce())
})

it('rings a selected prop and empty object, sized to the object', () => {
  const [withBox, box] = addProp(bare(), 'mesh_cube', { x: 0, y: 0, z: 0 }, { scale: { x: 3, y: 1, z: 3 } })
  const [c, empty] = addEmptyObject(withBox)
  const sync = new SceneSync(new THREE.Group(), () => {}, () => {})
  sync.apply(c)
  sync.setSelected([box, empty])
  const ring = sync.props.get(box)!.ring!
  expect(ring.visible).toBe(true)
  expect(ring.scale.x).toBeGreaterThan(0.5)
  expect(sync.empties.get(empty)!.ring!.visible).toBe(true)
  sync.setSelected([])
  expect(ring.visible).toBe(false)
})

it('camera name labels follow the show-labels switch', () => {
  const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never)
  const sync = new SceneSync(new THREE.Group(), () => {}, () => {})
  sync.setLabels(false)
  sync.apply(newComposition('Main'))
  const label = () => [...sync.cameras.values()][0].label
  expect(label().visible).toBe(false)
  sync.setLabels(true)
  expect(label().visible).toBe(true)
})

it('casts shadows only from characters that have them switched on, as the original', async () => {
  const pen = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: () => true })
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(pen as never)
  const base = compile(validate({ commands: [{ op: 'add_character', ref: 'a', at: { x: 0, z: 0 } }, { op: 'add_character', ref: 'b', at: { x: 1, z: 0 } }] }), bare(), {}).composition
  const [c, tree] = addProp({ ...base, characters: base.characters.map((ch, i) => ({ ...ch, shadowEnabled: i === 1 })) }, 'tree_small', { x: 2, y: 0, z: 0 })
  const sync = new SceneSync(new THREE.Group(), () => {}, () => {})
  sync.apply(c)
  await Promise.all(sync.loading)
  const casting = (o: THREE.Object3D) => o.getObjectsByProperty('castShadow', true).length
  expect(casting(sync.props.get(tree)!.group)).toBe(0)
  expect(sync.props.get(tree)!.group.getObjectsByProperty('receiveShadow', true)).toHaveLength(0)
  const [a, b] = c.characters.map((ch) => sync.characters.get(ch.id)!.group)
  expect(casting(a)).toBe(0)
  expect(casting(b)).toBeGreaterThan(0)
  sync.apply({ ...c, characters: c.characters.map((ch) => ({ ...ch, shadowEnabled: false })) })
  expect(casting(b)).toBe(0)
})

it('drops a prop model that finishes loading after its prop is gone', async () => {
  let done = (_: THREE.Object3D) => {}
  vi.mocked(loadModel).mockImplementationOnce(() => new Promise((resolve) => { done = resolve }))
  const changed = vi.fn<() => void>()
  const sync = new SceneSync(new THREE.Group(), changed, () => {})
  const [c, id] = addProp(bare(), 'model', { x: 0, y: 0, z: 0 }, { modelUrl: '/view?filename=chair.glb', modelName: 'chair.glb' })
  sync.apply(c)
  const group = sync.props.get(id)!.group
  const parts = group.children.length
  sync.apply(removeEntities(c, [id]))
  done(new THREE.Group())
  await Promise.resolve()
  await Promise.resolve()
  expect(group.children.length).toBe(parts)
  expect(changed).not.toHaveBeenCalled()
})
