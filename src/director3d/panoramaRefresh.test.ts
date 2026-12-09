import { effectScope } from 'vue'
import { expect, it, vi } from 'vitest'

import { usePanorama } from '@/director3d/edit'
import { newComposition } from '@/director3d/model'

const listeners = new Set<() => void>()
let linked = ''

vi.mock('@/director3d/host/i18n', () => ({ t: (key: string) => key }))
vi.mock('@/director3d/host/reel', async (importOriginal) => {
  const reel = await importOriginal<typeof import('@/director3d/host/reel')>()
  return { ...reel, useReel: { ...reel.useReel, subscribe: (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } } } }
})
vi.mock('@/director3d/canvas', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/director3d/canvas')>()),
  connectedPanorama: () => (linked ? { url: linked, nodeId: '9' } : null),
}))

it('shows a panorama wired after the panel opened', () => {
  const scope = effectScope()
  const panorama = scope.run(() => usePanorama(() => newComposition('Main'), () => '1'))!
  expect(panorama.value).toBe('')
  linked = '/view?filename=pano.png'
  listeners.forEach((l) => l())
  expect(panorama.value).toBe('/view?filename=pano.png')
  scope.stop()
  expect(listeners.size).toBe(0)
})
