import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useAgentConversationStore } from '@/agent/native/stores/agent/agentConversationStore'
import { applyAutoPickerSetting } from '@/composables/stages/autoPicker'
import { useStageStore } from '@/stores/stageStore'
import { emptyCustomIo, type OutputKind } from '@/v2/customIo'

const io = vi.hoisted(() => ({ outputs: [] as string[] }))
const spawn = vi.hoisted(() => vi.fn(() => ({ size: [300, 360], setSize: vi.fn() })))

vi.mock('@/stores/customIoStore', () => ({
  useCustomIoStore: () => ({
    load: async () => ({
      io: { ...emptyCustomIo(), outputs: io.outputs.map((kind, i) => ({ node: String(i), kind: kind as OutputKind, label: kind })) },
    }),
  }),
}))
vi.mock('@/composables/stages/spawnFollowUp', async (original) => ({
  ...(await original<object>()),
  spawnConsumingNode: spawn,
}))
vi.mock('@/composables/stages/stagePromptBuild', () => ({ buildRunPrompt: async () => null }))

import { createStageRun } from './stageRun'

async function run(comfyClass: string, links: Array<number[] | null>) {
  const node: any = {
    id: 1, comfyClass, size: [400, 400], graph: {},
    widgets: [{ name: 'workflow', value: 'Film' }], outputs: links.map(l => ({ links: l })),
  }
  const store = useStageStore()
  const state = store.registerStage(node, 'custom')
  await createStageRun({ node, state, store, kind: 'custom', variant: 'generator', refresh: () => {} }).onRunRequest()
  await flushPromises()
  return spawn.mock.calls.map(([, ...rest]: any[]) => rest)
}

const FREE = [null, null, null, null, null, null]

describe('the picker a run attaches', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    spawn.mockClear()
    applyAutoPickerSetting([{ key: 'auto-picker', value: true }])
  })

  it.each([
    [['video'], [['ComfyTV.VideoPickerStage', 'batch', 2]]],
    [['image'], [['ComfyTV.ImagePickerStage', 'batch', 0]]],
    [['images', 'image'], [['ComfyTV.ImagePickerStage', 'batch', 1]]],
    [['audio'], []],
    [['text', 'video'], []],
    [['model'], []],
    [[], []],
  ])('fits the first output of a custom stage: %j', async (outputs, picker) => {
    io.outputs = outputs as string[]
    expect(await run('ComfyTV.CustomStage', FREE)).toEqual(picker)
  })

  it('leaves a custom stage with any linked output alone', async () => {
    io.outputs = ['video']
    expect(await run('ComfyTV.CustomStage', [null, null, [7], null, null, null])).toEqual([])
  })

  it('waits for the bot turn that runs the card, which may still link it', async () => {
    io.outputs = ['video']
    const chat = useAgentConversationStore()
    chat.startTurn('m' as any)
    expect(await run('ComfyTV.CustomStage', FREE)).toEqual([])
    chat.ingest({ type: 'agent_message_done', data: { thread_id: 't', message_id: 'm' } })
    await flushPromises()
    expect(spawn).toHaveBeenCalledTimes(1)
  })

  it('attaches nothing with the setting off', async () => {
    applyAutoPickerSetting([{ key: 'auto-picker', value: false }])
    io.outputs = ['video']
    expect(await run('ComfyTV.CustomStage', FREE)).toEqual([])
    expect(await run('ComfyTV.VideoStage', [null])).toEqual([])
  })

  it('keeps the pickers of the image, image edit and video stages', async () => {
    expect(await run('ComfyTV.ImageStage', [null, null])).toEqual([['ComfyTV.ImagePickerStage', 'batch', 0]])
    spawn.mockClear()
    expect(await run('ComfyTV.ImageStage', [null, [3]])).toEqual([])
    expect(await run('ComfyTV.ImageEditStage', [null])).toEqual([['ComfyTV.ImagePickerStage', 'batch', 0]])
    spawn.mockClear()
    expect(await run('ComfyTV.VideoStage', [null])).toEqual([['ComfyTV.VideoPickerStage', 'batch', 0]])
  })
})
