import { describe, expect, it, vi } from 'vitest'

const usage = (image: number, video: number) => ({
  uses: { image: image > 0, video: video > 0, audio: false, text: true },
  requires: { image: false, video: false, audio: false, text: false },
  max_inputs: { image, video, audio: 0, text: null },
})

const info = {
  video: {
    'LTX T2V': usage(0, 0),
    'LTX I2V': usage(1, 0),
    'H3 R2V': usage(9, 2),
  },
}

async function load() {
  vi.resetModules()
  const fetchApi = vi.fn(async () => new Response(JSON.stringify(info), {
    status: 200, headers: { 'content-type': 'application/json' },
  }))
  vi.doMock('@/lib/comfyApp', () => ({ app: { api: { fetchApi } } }))
  return import('./fitWorkflow')
}

const nodeWith = (value: string) => {
  const callback = vi.fn()
  const widget = { name: 'workflow', value, options: { values: ['LTX T2V', 'LTX I2V', 'H3 R2V'] }, callback }
  return { node: { widgets: [widget] } as any, widget }
}

describe('fitWorkflow', () => {
  it('switches to the first workflow that takes the wired media', async () => {
    const { fitWorkflow } = await load()
    const { node, widget } = nodeWith('LTX T2V')
    await fitWorkflow(node, { image: 1, video: 1 })
    expect(widget.value).toBe('H3 R2V')
    expect(widget.callback).toHaveBeenCalledWith('H3 R2V')
  })

  it('keeps the current workflow when it already fits', async () => {
    const { fitWorkflow } = await load()
    const { node, widget } = nodeWith('LTX I2V')
    await fitWorkflow(node, { image: 1 })
    expect(widget.value).toBe('LTX I2V')
  })

  it('leaves the workflow alone when none fits', async () => {
    const { fitWorkflow } = await load()
    const { node, widget } = nodeWith('LTX T2V')
    await fitWorkflow(node, { audio: 1 })
    expect(widget.value).toBe('LTX T2V')
  })
})
