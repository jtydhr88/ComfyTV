import { afterEach, describe, expect, it, vi } from 'vitest'

import { encryptAsset } from '@/utils/assetCipher'
import { assets, loadHuman } from '@/director3d/rig'

const GLTF = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: 'pelvis' }] }))

const serve = (files: Record<string, Uint8Array>) => vi.stubGlobal('fetch', vi.fn(async (url: string) => {
  const body = files[url]
  return body ? new Response(body.slice().buffer) : new Response('', { status: 404 })
}))

afterEach(() => {
  vi.unstubAllGlobals()
  assets.missing = false
})

describe('bundled character models', () => {
  it('fetch, decrypt and parse the encrypted file', async () => {
    serve({ '/comfytv/director3d/scene3d/models/sealed.glb': await encryptAsset(GLTF) })
    const model = await loadHuman('sealed')
    expect(model?.getObjectByName('pelvis')).toBeTruthy()
    expect(assets.missing).toBe(false)
  })

  it('read a plaintext file as it is', async () => {
    serve({ '/comfytv/director3d/scene3d/models/plain.glb': GLTF })
    expect((await loadHuman('plain'))?.getObjectByName('pelvis')).toBeTruthy()
  })

  it('fall back to mannequins when the file is missing', async () => {
    serve({})
    expect(await loadHuman('gone')).toBeNull()
    expect(assets.missing).toBe(true)
  })
})
