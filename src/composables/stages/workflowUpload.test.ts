import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { app } from '@/lib/comfyApp'

const importWorkflow = vi.fn()
const getStageMeta = vi.fn()
const openLinkWorkflow = vi.fn()

vi.mock('@/api', () => ({ importWorkflow: (...a: any[]) => importWorkflow(...a) }))
vi.mock('@/composables/stages/stageMeta', () => ({
  getStageMeta: (...a: any[]) => getStageMeta(...a),
}))
vi.mock('@/composables/stages/openLinkWorkflow', () => ({
  openLinkWorkflow: (...a: any[]) => openLinkWorkflow(...a),
}))

// imported after the mocks are declared
import { addWorkflowUploadButton } from './workflowUpload'

function makeNode() {
  const widgets: any[] = []
  const node: any = {
    widgets,
    addWidget(type: string, name: string, value: unknown, callback: any, options: any = {}) {
      const w: any = { type, name, value, callback, options }
      widgets.push(w)
      return w
    },
  }
  return node
}

describe('addWorkflowUploadButton', () => {
  beforeEach(() => {
    importWorkflow.mockReset()
    getStageMeta.mockReset()
    openLinkWorkflow.mockReset()
    ;(app as any).graph._nodes = []
  })
  afterEach(() => {
    document.body.querySelectorAll('input[type=file]').forEach((el) => el.remove())
  })

  it('is a no-op without addWidget or wfWidget', () => {
    expect(() => addWorkflowUploadButton({}, { name: 'workflow' }, 'image')).not.toThrow()
    const node = makeNode()
    addWorkflowUploadButton(node, null, 'image')
    expect(node.widgets).toHaveLength(0)
  })

  it('adds the upload button right after the workflow widget', () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    node.addWidget('number', 'steps', 10, null) // something after wf
    addWorkflowUploadButton(node, wf, 'image')
    const names = node.widgets.map((w: any) => w.name)
    expect(names[0]).toBe('workflow')
    expect(node.widgets[1].__comfytvUpload).toBe(true)
    expect(node.widgets[1].serialize).toBe(false)
    expect(node.widgets[1].options.serialize).toBe(false)
  })

  it('adds a link button right after the upload button', () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    addWorkflowUploadButton(node, wf, 'image')
    const upIdx = node.widgets.findIndex((w: any) => w.__comfytvUpload)
    expect(node.widgets[upIdx + 1].__comfytvLink).toBe(true)
    expect(node.widgets[upIdx + 1].serialize).toBe(false)
    expect(node.widgets[upIdx + 1].options.serialize).toBe(false)
  })

  it('link button opens the native-workflow picker for this kind', () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    addWorkflowUploadButton(node, wf, 'video')
    const linkBtn = node.widgets.find((w: any) => w.__comfytvLink)
    linkBtn.callback()
    expect(openLinkWorkflow).toHaveBeenCalledWith('video', expect.any(Object))
  })

  it('linking registers the option and selects it', () => {
    getStageMeta.mockReturnValue({ workflow_kind: 'image' })
    const consumer: any = {
      comfyClass: 'ComfyTV.ImageStage',
      widgets: [{ name: 'workflow', options: { values: ['A'] } }],
    }
    ;(app as any).graph._nodes = [consumer]

    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', vi.fn())
    addWorkflowUploadButton(node, wf, 'image')
    const linkBtn = node.widgets.find((w: any) => w.__comfytvLink)
    linkBtn.callback()

    // invoke the onLinked callback the button passed to the picker
    const onLinked = openLinkWorkflow.mock.calls[0][1].onLinked
    onLinked({ label: 'LinkedWF' })

    expect(wf.value).toBe('LinkedWF')
    expect(wf.callback).toHaveBeenCalledWith('LinkedWF')
    expect(consumer.widgets[0].options.values).toContain('LinkedWF')
  })

  it('does not add a second button if one already exists', () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    addWorkflowUploadButton(node, wf, 'image')
    const count = node.widgets.length
    addWorkflowUploadButton(node, wf, 'image')
    expect(node.widgets.length).toBe(count)
  })

  function makeSizedNode(configured: boolean) {
    const node = makeNode()
    node.size = [400, 290]
    node.__comfytvConfigured = configured
    node.setSize = (s: number[]) => { node.size = [...s] }
    const addWidget = node.addWidget.bind(node)
    node.addWidget = (...args: any[]) => {
      const w = addWidget(...args)
      node.setSize([Math.max(node.size[0], 400), Math.max(node.size[1], 686)])
      return w
    }
    return node
  }

  it('keeps a restored node at its saved height', () => {
    const node = makeSizedNode(true)
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    node.setSize([400, 290]) // the saved (collapsed) height, applied by configure
    addWorkflowUploadButton(node, wf, 'image')
    expect(node.size).toEqual([400, 290])
  })

  it('lets a fresh node grow to fit the buttons', () => {
    const node = makeSizedNode(false)
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    node.setSize([400, 290])
    addWorkflowUploadButton(node, wf, 'image')
    expect(node.size).toEqual([400, 686])
  })

  it('installs a compacting onSerialize hook', () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    addWorkflowUploadButton(node, wf, 'image')
    expect(node.__comfytvCompactWidgets).toBe(true)
    const o: any = { widgets_values: [1, 2, 3] }
    node.onSerialize(o)
    expect(o.widgets_values).toEqual([1, 2, 3])
  })

  async function runUpload(node: any, fileText: string) {
    const wf = node.widgets.find((w: any) => w.name === 'workflow')
    const btn = node.widgets.find((w: any) => w.__comfytvUpload)
    btn.callback() // triggers doUpload(), which appends an <input>
    const input = document.body.querySelector('input[type=file]') as HTMLInputElement
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [{ name: 'wf.json', text: async () => fileText }],
    })
    await (input as any).onchange()
    return wf
  }

  it('imports a valid file, registers the option and selects it', async () => {
    importWorkflow.mockResolvedValueOnce({ label: 'NewWF' })
    getStageMeta.mockReturnValue({ workflow_kind: 'image' })

    const consumer: any = {
      comfyClass: 'ComfyTV.ImageStage',
      widgets: [{ name: 'workflow', options: { values: ['A'] } }],
    }
    ;(app as any).graph._nodes = [consumer]

    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', vi.fn())
    addWorkflowUploadButton(node, wf, 'image')

    await runUpload(node, '{"nodes":[]}')

    expect(importWorkflow).toHaveBeenCalledWith('image', 'wf.json', '{"nodes":[]}')
    expect(wf.value).toBe('NewWF')
    expect(wf.callback).toHaveBeenCalledWith('NewWF')
    expect(consumer.widgets[0].options.values).toContain('NewWF')
  })

  it('rejects an invalid JSON file without importing', async () => {
    const node = makeNode()
    const wf = node.addWidget('combo', 'workflow', 'A', null)
    addWorkflowUploadButton(node, wf, 'image')

    await runUpload(node, 'not-json{')

    expect(importWorkflow).not.toHaveBeenCalled()
    expect(wf.value).toBe('A')
  })
})
