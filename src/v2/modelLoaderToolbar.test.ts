import { afterEach, describe, expect, it, vi } from 'vitest'

const { attachFxShell } = vi.hoisted(() => ({ attachFxShell: vi.fn() }))
vi.mock('@/v2/fxShell', () => ({ attachFxShell }))

import { mounts } from '@/composables/stages/widgetMounts'
import { app } from '@/lib/comfyApp'
import { V2_SHELLS } from '@/v2/registry'
import LoaderActionsV2 from '@/v2/LoaderActionsV2.vue'
import { attachModelLoaderToolbar } from '@/v2/outputToolbar'
import { syncSelectionToolbar } from '@/v2/shellChrome'
import '@/v2/richV2'

afterEach(() => attachFxShell.mockReset())

describe('3D model loader toolbar', () => {
  it('mounts the product-shot actions on the card and unmounts them with the node', () => {
    const node: Record<string, any> = {}
    const card = document.createElement('div')
    attachModelLoaderToolbar(node as any, card, { output: '' } as any, () => {})
    expect(card.querySelector('.v2-toolbar')).toBeTruthy()
    expect(mounts.some(m => m.component === LoaderActionsV2)).toBe(true)
    node.onRemoved()
    expect(mounts.some(m => m.component === LoaderActionsV2)).toBe(false)
  })

  it('gives the Load 3D Model V2 card the loader toolbar', () => {
    V2_SHELLS['ComfyTV.ModelLoaderStage']({} as any, 'model', 'loader')
    expect(attachFxShell.mock.calls[0][3].modelLoaderToolbar).toBe(true)
  })

  it('shows the toolbar when the selected card gets its output', async () => {
    ;(app as any).canvas = { selectedItems: new Set([{}]) }
    document.body.innerHTML = '<div class="lg-node" data-v2-selected><div class="v2-card"></div></div>'
    const node: Record<string, any> = {}
    attachModelLoaderToolbar(node as any, document.querySelector<HTMLElement>('.v2-card')!, { output: '' } as any, () => {})
    syncSelectionToolbar()
    await new Promise(r => setTimeout(r, 0))
    expect(document.body.hasAttribute('data-v2-toolbar')).toBe(false)
    const btn = document.createElement('button')
    btn.className = 'v2-toolbar__btn'
    document.querySelector('.v2-toolbar__island')!.append(btn)
    await new Promise(r => setTimeout(r, 0))
    expect(document.body.hasAttribute('data-v2-toolbar')).toBe(true)
    node.onRemoved()
    delete (app as any).canvas
    document.body.innerHTML = ''
    document.body.removeAttribute('data-v2-toolbar')
  })
})
