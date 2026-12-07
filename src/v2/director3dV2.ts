import { useStageNode } from '@/composables/stages/useStageNode'
import Director3dNode from '@/director3d/Director3dNode.vue'
import { syncDirectorOutputs } from '@/director3d/host/outputs'
import { type ComfyNode } from '@/lib/comfyApp'
import type { StageKind, StageVariant } from '@/stores/stageStore'
import { createIslandGroup } from '@/v2/islands'
import { bindNodeDrag } from '@/v2/nodeDrag'
import { attachOutputToolbar } from '@/v2/outputToolbar'
import { V2_SHELLS } from '@/v2/registry'
import { bindShellChrome } from '@/v2/shellChrome'
import { createNodeScope, ensureMinSize, ICON_GRIP } from '@/v2/shellCommon'
import { installV2ShellCss } from '@/v2/shellCss'
import { bindWheelCapture } from '@/v2/wheelCapture'

const DIRECTOR_CSS = `
.v2-director-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  border-radius: 12px;
  overflow: hidden;
  background: #262626;
}
.v2-director-body > .d3-node { position: absolute; inset: 0; height: auto; }
`

const ICON_DIRECTOR = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10 10.5V3.5M10 10.5l-6 3.5M10 10.5l6 3.5"/><circle cx="10" cy="10.5" r="1.6"/><path d="M8 5.2l2-1.7 2 1.7M4.2 11.6l-.2 2.4 2.4.6M15.8 11.6l.2 2.4-2.4.6"/></svg>`

const BASE = 360

let extraCssInstalled = false
function installCss() {
  installV2ShellCss()
  if (extraCssInstalled) return
  extraCssInstalled = true
  const style = document.createElement('style')
  style.textContent = DIRECTOR_CSS
  document.head.appendChild(style)
}

function el(tag: string, cls: string, html?: string) {
  const e = document.createElement(tag)
  e.className = cls
  if (html != null) e.innerHTML = html
  return e
}

function attach(node: ComfyNode, kind: StageKind, variant: StageVariant) {
  installCss()
  const anyNode = node as any

  const card = el('div', 'v2-card')
  bindWheelCapture(card)
  const handle = el('div', 'v2-label v2-handle', `${ICON_GRIP}${ICON_DIRECTOR}<span></span>`)
  const title = handle.querySelector('span')!
  title.textContent = String(node.title ?? '')
  card.appendChild(handle)
  bindNodeDrag(node, handle)

  const body = el('div', 'v2-director-body')
  body.addEventListener('pointerdown', (e) => e.stopPropagation())
  card.appendChild(body)

  node.addDOMWidget('v2_shell', 'v2', card, {
    getMinHeight: () => BASE,
    hideOnZoom: false,
    serialize: false,
  })

  ensureMinSize(node, BASE, BASE + 40)

  const stageApi = useStageNode(node as any, kind, variant)
  const scope = createNodeScope(node)
  attachOutputToolbar(node, card, kind, stageApi.state, stageApi.onAction)

  const islands = createIslandGroup()
  const mountCard = () => {
    islands.unmountAll()
    title.textContent = String(node.title ?? '')
    islands.mount(body, Director3dNode, { nodeId: String(node.id) })
    syncDirectorOutputs(node)
  }
  mountCard()

  const prevConfigure = anyNode.onConfigure
  anyNode.onConfigure = function (...args: unknown[]) {
    prevConfigure?.apply(this, args)
    queueMicrotask(mountCard)
  }

  bindShellChrome(node, { scope, card, socketAnchor: body, state: stageApi.state })

  const prevRemoved = anyNode.onRemoved
  anyNode.onRemoved = function (...args: unknown[]) {
    islands.unmountAll()
    prevRemoved?.apply(this, args)
  }

  return stageApi
}

V2_SHELLS['ComfyTV.Director3DStage'] = attach
