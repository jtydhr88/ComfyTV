import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useStageStore } from '@/stores/stageStore'

const created: any[] = []
const load = vi.fn(async () => ({}))

vi.mock('@/stores/customIoStore', () => ({ useCustomIoStore: () => ({ load }) }))
vi.mock('@/composables/stages/workflowCombo', () => ({ addOptionEverywhere: vi.fn() }))
vi.mock('@/composables/stages/mediaOrderSync', () => ({ syncMediaTable: vi.fn() }))
vi.mock('@/composables/stages/spawnFollowUp', async (original) => ({
  ...(await original<object>()),
  createNodeAt: vi.fn((cls: string, pos: number[]) => {
    const node = card(50, 'new-card', '')
    node.pos = pos
    created.push(node)
    return node
  }),
}))

import { earlierWorkflows } from './workflowSuccession'
import { annotatedName, handleFilmCard } from './mcpFilmCanvas'
import { handlePlaceStage, handleStagesOfFiles } from './mcpPlaceStage'

const URL_A = '/view?filename=a.mp4&subfolder=shots&type=output'
const FILE_A = 'shots/a.mp4 [output]'

function shot(id: number, uid: string, output: string | null) {
  const node: any = {
    id, comfyClass: 'ComfyTV.VideoStage', title: `Shot ${id}`, pos: [100, 40], size: [300, 300],
    properties: { comfytv_stage_uid: uid }, connect: vi.fn(() => ({ id: 1 })),
  }
  const state = useStageStore().registerStage(node, 'video')
  state.output = output
  state.outputs = [output]
  return node
}

function card(id: number, uid: string, workflow: string): any {
  return {
    id, comfyClass: 'ComfyTV.CustomStage', title: 'Custom Stage', properties: { comfytv_stage_uid: uid },
    widgets: [{ name: 'workflow', value: workflow }, { name: 'custom_params', value: '{"items":[]}' }],
    inputs: [{ name: 'videos.video0' }, { name: 'videos.video1' }], disconnectInput: vi.fn(),
  }
}

function host(nodes: any[], selected: any[] = []) {
  return { graph: { _nodes: nodes, getNodeById: () => null, setDirtyCanvas: vi.fn() }, canvas: { selectedItems: new Set(selected) } }
}

describe('placing a film as a stage', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    created.length = 0
    load.mockClear()
  })

  it('reads the annotated name out of a result url', () => {
    expect(annotatedName(URL_A)).toBe(FILE_A)
    expect(annotatedName('/view?filename=b.mp4&type=input')).toBe('b.mp4 [input]')
    expect(annotatedName('hello')).toBeNull()
  })

  it('finds the stage a file came from, the selected one first', async () => {
    const a = shot(1, 'uid-a', URL_A)
    const b = shot(2, 'uid-b', URL_A)
    expect(await handleStagesOfFiles(host([a, b]), { files: [FILE_A, 'x.png [input]'] }))
      .toEqual({ found: { [FILE_A]: { node: 'uid-a', slot: 0 } } })
    expect((await handleStagesOfFiles(host([a, b], [b]), { files: [FILE_A] })).found[FILE_A].node).toBe('uid-b')
  })

  it('reads what the card of a film holds, its values and the files linked to it', async () => {
    const node = card(9, 'card', 'Lower')
    node.widgets[1].value = '{"items":[{"key":"k","value":"Grace","base":"Ada"}]}'
    useStageStore().registerStage(node, 'video').inputs = [
      { slot: 'videos.video0', content: URL_A }, { slot: 'texts.text0', content: 'Hello' }, { slot: 'videos.video1', content: null }] as any
    const { card: held } = await handleFilmCard(host([node]), { workflows: ['Lower'] })
    expect(JSON.parse(held!.custom_params).items).toEqual([{ key: 'k', value: 'Grace', base: 'Ada' }])
    expect(held!.linked).toEqual({ 'videos.video0': FILE_A, 'texts.text0': 'Hello' })
    expect(await handleFilmCard(host([node]), { workflows: ['Other'] })).toEqual({ card: null })
    const saved = { type: 'ComfyTV.CustomStage', widgets_values: ['0', 'Other', '{"items":[{"key":"k","value":1}]}'] }
    const tab = { path: 'other', load: async () => ({ activeState: { nodes: [saved] } }) }
    const app = { ...host([node]), extensionManager: { workflow: { openWorkflows: [tab], isActive: () => false } } }
    expect(JSON.parse((await handleFilmCard(app, { workflows: ['Other'] })).card!.custom_params).items).toEqual([{ key: 'k', value: 1 }])
  })

  it('adds a card right of the shot and connects it', async () => {
    const a = shot(1, 'uid-a', URL_A)
    const out = await handlePlaceStage(host([a]), {
      workflows: [], workflow: 'Lower', title: 'Lower', drop: [],
      connect: [{ node: 'uid-a', slot: 0, to_slot: 'videos.video0', added: true }],
    })
    expect(created[0].pos).toEqual([460, 40])
    expect(created[0].widgets[0].value).toBe('Lower')
    expect(a.connect).toHaveBeenCalledWith(0, created[0], 0)
    expect(out).toMatchObject({ new: true, uid: 'new-card', connected: ['Shot 1 -> videos.video0'] })
    expect(load).toHaveBeenCalledWith('Lower', true)
  })

  it('puts an overlay without a source right of the last stage, not under it', async () => {
    const a = shot(1, 'uid-a', URL_A)
    a.pos = [200, 200]
    await handlePlaceStage(host([a]), { workflows: [], workflow: 'Overlay', title: 'Overlay', connect: [] })
    expect(created[0].pos).toEqual([580, 200])
  })

  it('gives the card the height of the film before it chooses the place', async () => {
    const a = shot(1, 'uid-a', URL_A)
    const below = shot(2, 'uid-b', null)
    below.pos = [460, 700]
    const app = host([a, below], [a])
    load.mockImplementationOnce(async () => {
      created[0].size = [400, 480]
      created[0].__comfytvFitMedia = async (w: number, h: number) => { created[0].size = [400, Math.round(400 * h / w)] }
      return {}
    })
    await handlePlaceStage(app, { workflows: [], workflow: 'Bar', title: 'Bar', size: [704, 1280] })
    expect(created[0].size).toEqual([400, 727])
    expect(created[0].pos).toEqual([460, 1070])
  })

  it('renames the card with the film unless the user named it', async () => {
    const mine = { ...card(3, 'a', 'Lower'), title: 'Lower' }
    const theirs = { ...card(4, 'b', 'Lower'), title: 'Opening' }
    await handlePlaceStage(host([mine, theirs]), {
      workflows: ['Lower', 'Package'], workflow: 'Package', title: 'Package', title_was: 'Lower',
    })
    expect([mine.title, theirs.title]).toEqual(['Package', 'Opening'])
    expect([mine, theirs].map(n => n.widgets[0].value)).toEqual(['Package', 'Package'])
    expect(earlierWorkflows(mine)).toEqual(['Lower'])
  })

  it('updates the card that shows an earlier version and leaves its wiring', async () => {
    const a = shot(1, 'uid-a', URL_A)
    const old = card(3, 'old-card', 'Lower')
    const out = await handlePlaceStage(host([a, old]), {
      workflows: ['Lower'], workflow: 'Lower-2', title: 'Lower', drop: ['videos.video1'],
      keep: [{ key: 'k', value: 'Joan', base: 'Ada' }],
      connect: [{ node: 'uid-a', slot: 0, to_slot: 'videos.video0', added: false }],
    })
    expect(created).toHaveLength(0)
    expect(old.widgets[0].value).toBe('Lower-2')
    expect(a.connect).not.toHaveBeenCalled()
    expect(JSON.parse(old.widgets[1].value)).toEqual({ items: [{ key: 'k', value: 'Joan', base: 'Ada' }] })
    expect(old.disconnectInput).toHaveBeenCalledWith(1)
    expect(out).toMatchObject({ new: false, uid: 'old-card', connected: ['as before'] })
    expect(earlierWorkflows(old)).toEqual(['Lower'])
  })

  it('keeps a value the user set on an input they exposed when the film changes its default', async () => {
    const old = card(3, 'old-card', 'Lower')
    old.widgets[1].value = '{"items":[{"key":"cio_11_start","value":4,"base":0.5}]}'
    await handlePlaceStage(host([old]), { workflows: ['Lower'], workflow: 'Lower', title: 'Lower', rebase: { cio_11_start: 1 } })
    expect(JSON.parse(old.widgets[1].value).items).toEqual([{ key: 'cio_11_start', value: 4, base: 1 }])
  })
})
