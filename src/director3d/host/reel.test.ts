import { expect, it, vi } from 'vitest'

import { wiredStageInput } from '@/director3d/host/reel'

const director = { id: 1, inputs: [{ name: 'panorama', link: 5 }] }

vi.mock('@/lib/comfyApp', () => ({
  app: { graph: { getNodeById: (id: number | string) => (String(id) === '1' ? director : null), links: new Map([[5, { origin_id: 7, target_id: 1 }]]) } },
}))
vi.mock('@/stores/stageStore', () => ({
  useStageStore: () => ({ getStage: () => ({ inputs: [{ slot: 'panorama', source: 'upstream', content: '/view?filename=pano.png' }] }) }),
}))

it('reads a panorama wired from any stage card', () => {
  expect(wiredStageInput('1', 'panorama')).toEqual({ url: '/view?filename=pano.png', nodeId: '7' })
  expect(wiredStageInput('1', 'image')).toBeNull()
})
