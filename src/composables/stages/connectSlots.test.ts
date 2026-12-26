import { beforeEach, describe, expect, it, vi } from 'vitest'

import { OUTPUT_SLOTS } from '@/v2/customIo'

const io = { inputs: [] as any[], outputs: [] as any[] }
vi.mock('@/stores/customIoStore', () => ({ useCustomIoStore: () => ({ load: async () => ({ io }) }) }))

import { pickSlots } from './connectSlots'

const TYPES = ['COMFYTV_IMAGE', 'COMFYTV_IMAGES', 'COMFYTV_VIDEO', 'COMFYTV_AUDIO', 'COMFYTV_TEXT', 'COMFYTV_MODEL']
const custom = {
  comfyClass: 'ComfyTV.CustomStage', widgets: [{ name: 'workflow', value: 'Lower' }],
  outputs: OUTPUT_SLOTS.map((name, i) => ({ name, type: TYPES[i] })),
}
const composite = {
  inputs: [{ name: 'background', type: 'COMFYTV_VIDEO', link: 4 }, { name: 'foreground', type: 'COMFYTV_VIDEO', link: null }],
}
const mixed = {
  inputs: [{ name: 'images.image0', type: 'COMFYTV_IMAGE', link: null }, { name: 'videos.video0', type: 'COMFYTV_VIDEO', link: null }],
}

describe('picking the slots of a connection', () => {
  beforeEach(() => { io.outputs = [{ node: '3', kind: 'video', label: 'Lower' }] })

  it('takes the output a custom stage offers when none is named', async () => {
    expect(await pickSlots(custom, composite, undefined, 'foreground')).toEqual([2, 1])
    expect(await pickSlots(custom, composite, undefined, undefined)).toEqual([2, 1])
    expect(await pickSlots(custom, mixed, undefined, undefined)).toEqual([2, 1])
  })

  it('takes the offered output that fits the named input', async () => {
    io.outputs = [{ node: '3', kind: 'video', label: 'a' }, { node: '4', kind: 'image', label: 'b' }]
    expect(await pickSlots(custom, mixed, undefined, 'images')).toEqual([0, 0])
    expect(await pickSlots(custom, mixed, undefined, undefined)).toEqual([2, 1])
  })

  it('does not link an output the workflow never fills', async () => {
    const images = { inputs: [mixed.inputs[0]] }
    await expect(pickSlots(custom, images, undefined, undefined)).rejects.toThrow('no free input')
  })

  it('keeps the slot the caller names', async () => {
    expect(await pickSlots(custom, mixed, 0, undefined)).toEqual([0, 0])
    await expect(pickSlots(custom, mixed, 9, undefined)).rejects.toThrow('no output slot 9')
  })

  it('takes the fitting output of an ordinary stage', async () => {
    const image = { comfyClass: 'ComfyTV.ImageStage', outputs: [{ type: 'COMFYTV_IMAGE' }, { type: 'COMFYTV_IMAGES' }] }
    const picker = { inputs: [{ name: 'batch', type: 'COMFYTV_IMAGES', link: null }] }
    expect(await pickSlots(image, picker, undefined, 'batch')).toEqual([1, 0])
  })
})
