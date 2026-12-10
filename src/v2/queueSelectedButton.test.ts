import { afterEach, describe, expect, it, vi } from 'vitest'

import { app } from '@/lib/comfyApp'
import { attachOutputToolbar } from '@/v2/outputToolbar'
import { QUEUE_SELECTED_COMMAND } from '@/v2/queueSelectedButton'
import { syncSelectionToolbar } from '@/v2/shellChrome'

const outputNode = () => {
  class Node { static nodeData = { output_node: true } }
  return new Node() as any
}

afterEach(() => {
  delete (app as any).extensionManager
  delete (app as any).canvas
  document.body.innerHTML = ''
  document.body.removeAttribute('data-v2-toolbar')
})

describe('execute to selected output nodes on the V2 card toolbar', () => {
  it('runs the ComfyUI command from the image toolbar', () => {
    const execute = vi.fn()
    ;(app as any).extensionManager = { command: { execute } }
    const card = document.createElement('div')
    const bar = attachOutputToolbar(outputNode(), card, 'image', { output: '' } as any, () => {})!
    const btn = bar.querySelector<HTMLElement>('.v2-toolbar__run')!
    expect(btn.title).toBeTruthy()
    btn.click()
    expect(execute).toHaveBeenCalledWith(QUEUE_SELECTED_COMMAND)
  })

  it('adds the button to the video toolbar after its own actions', () => {
    const card = document.createElement('div')
    const bar = attachOutputToolbar(outputNode(), card, 'video', { output: '' } as any, () => {})!
    expect(bar.lastElementChild?.classList.contains('v2-toolbar__run')).toBe(true)
  })

  it('leaves the button off nodes that are not output nodes', () => {
    const card = document.createElement('div')
    const bar = attachOutputToolbar({} as any, card, 'image', { output: '' } as any, () => {})!
    expect(bar.querySelector('.v2-toolbar__run')).toBeNull()
  })

  it('keeps the ComfyUI selection toolbox for a selected card without a toolbar', async () => {
    ;(app as any).canvas = { selectedItems: new Set([{}]) }
    document.body.innerHTML = '<div class="lg-node" data-v2-selected><div class="v2-card"></div></div>'
    syncSelectionToolbar()
    await Promise.resolve()
    expect(document.body.hasAttribute('data-v2-toolbar')).toBe(false)
    const card = document.querySelector<HTMLElement>('.v2-card')!
    attachOutputToolbar(outputNode(), card, 'image', { output: '' } as any, () => {})
    syncSelectionToolbar()
    await Promise.resolve()
    expect(document.body.hasAttribute('data-v2-toolbar')).toBe(true)
  })
})
