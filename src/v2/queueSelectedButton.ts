import { t } from '@/i18n'
import { app, type ComfyNode } from '@/lib/comfyApp'
import { I, el } from '@/v2/shellCommon'

const ICON_PLAY = I(`<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>`)

export const QUEUE_SELECTED_COMMAND = 'Comfy.QueueSelectedOutputNodes'

export function appendQueueSelectedButton(node: ComfyNode, bar: HTMLElement) {
  if (!(node.constructor as any)?.nodeData?.output_node) return
  const btn = el('div', 'v2-toolbar__btn v2-toolbar__btn--icononly v2-toolbar__run', ICON_PLAY)
  btn.title = t('v2.toolbar.queueSelected')
  btn.addEventListener('pointerdown', (e) => e.stopPropagation())
  btn.addEventListener('click', (e) => {
    e.stopPropagation()
    void (app as any).extensionManager?.command?.execute(QUEUE_SELECTED_COMMAND)
  })
  bar.append(el('div', 'v2-toolbar__sep v2-toolbar__run-sep'), btn)
}
