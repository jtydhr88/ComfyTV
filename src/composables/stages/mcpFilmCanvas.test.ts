import { beforeEach, describe, expect, it, vi } from 'vitest'

const activate = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useOpenInComfy', () => ({ activateExistingTab: activate }))
vi.mock('@/stores/customIoStore', () => ({ useCustomIoStore: () => ({ load: vi.fn() }) }))

import { showFilmCanvas } from './mcpFilmCanvas'

const plain = { type: 'C2V_TextLayer', comfyClass: 'C2V_TextLayer' }
const shot = { type: 'ComfyTV.VideoStage', comfyClass: 'ComfyTV.VideoStage' }
const card = {
  type: 'ComfyTV.CustomStage', comfyClass: 'ComfyTV.CustomStage',
  widgets_values: ['0', 'Lower'], widgets: [{ name: 'workflow', value: 'Lower' }],
}

function host(front: any[], others: Record<string, any[]> = {}) {
  const execute = vi.fn()
  const active = { path: 'front' }
  const openWorkflows = [active, ...Object.entries(others).map(([path, nodes]) => (
    { path, load: vi.fn(async () => ({ activeState: { nodes } })) }))]
  return {
    execute,
    app: { graph: { _nodes: front }, extensionManager: { command: { execute }, workflow: { openWorkflows, isActive: (w: any) => w === active } } },
  }
}

describe('the canvas a film belongs to', () => {
  beforeEach(() => activate.mockClear())

  it('is the one that holds its card, wherever the user is', async () => {
    const { app, execute } = host([plain], { other: [shot], canvas: [shot, card] })
    await showFilmCanvas(app, new Set(['Lower']))
    expect(activate).toHaveBeenCalledWith('canvas')
    const second = host([shot], { canvas: [card] })
    await showFilmCanvas(second.app, new Set(['Lower']))
    expect(activate).toHaveBeenCalledTimes(2)
    expect(execute).not.toHaveBeenCalled()
  })

  it('stays the tab in front when it holds the card or is a canvas', async () => {
    for (const front of [[card], [shot], []]) await showFilmCanvas(host(front, { other: [shot] }).app, new Set(['Lower']))
    expect(activate).not.toHaveBeenCalled()
  })

  it('is another canvas or a new tab when a plain workflow is in front', async () => {
    await showFilmCanvas(host([plain], { nodes: [plain], other: [shot] }).app, new Set())
    expect(activate).toHaveBeenCalledWith('other')
    const { app, execute } = host([plain], { nodes: [plain] })
    await showFilmCanvas(app, new Set(['Lower']))
    expect(execute).toHaveBeenCalledWith('Comfy.NewBlankWorkflow')
  })
})
