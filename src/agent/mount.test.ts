import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'

const panel = vi.hoisted(() => ({
  enabled: true,
  isVisible: true,
  $subscribe: vi.fn(),
}))

vi.mock('./native/stores/agent/agentPanelStore', () => ({
  useAgentPanelStore: () => panel,
}))
vi.mock('./shell/AgentDock.vue', () => ({
  default: { render: () => 'Bot panel' },
}))
vi.mock('./shell/AgentEntryButton.vue', () => ({
  default: { render: () => 'Bot button' },
}))
vi.mock('@/composables/ghostPlacementInert', () => ({
  guardGhostPlacement: () => () => {},
}))
vi.mock('@/lib/comfyApp', () => ({ app: { api: { addEventListener: vi.fn() } } }))
vi.mock('@/i18n', () => ({ i18n: { install() {} } }))

import { installAgentPanel, setAgentPanelEnabled } from './mount'

afterEach(() => {
  setAgentPanelEnabled(false)
  document.body.replaceChildren()
})

describe('agent panel mounting', () => {
  it.each([
    ['explicit row direction', 'absolute z-999 flex flex-col', 'flex flex-row min-h-0 flex-1'],
    ['implicit row direction', 'absolute z-999 flex flex-col', 'pointer-events-none flex min-h-0 flex-1'],
    ['an isolated overlay', 'pointer-events-none absolute top-0 left-0 isolate flex size-full flex-col', 'pointer-events-none flex min-h-0 flex-1'],
  ])('opens in the canvas overlay with %s', (_name, overlayClass, rowClass) => {
    document.body.innerHTML = `
      <div class="absolute z-999"><div class="flex flex-1"></div></div>
      <div id="graph-canvas-container">
        <div class="absolute inset-0 isolate"><div class="flex-1"></div></div>
        <div class="${overlayClass}">
          <div data-testid="integrated-tab-bar-actions"></div>
          <div class="${rowClass}" data-testid="canvas-overlay-row"></div>
        </div>
      </div>
    `
    panel.enabled = true
    installAgentPanel(createPinia())

    const row = document.querySelector('[data-testid="canvas-overlay-row"]')!
    expect(row.querySelector('#comfytv-agent-dock')?.textContent).toBe('Bot panel')
    expect(document.querySelector('#comfytv-agent-entry')?.textContent).toBe('Bot button')
  })

  it('mounts the Bot button once the tab bar appears and again after it is re-created', async () => {
    panel.enabled = true
    panel.isVisible = false
    installAgentPanel(createPinia())
    const addBar = () => {
      const bar = document.createElement('div')
      bar.dataset.testid = 'integrated-tab-bar-actions'
      document.body.append(bar)
      return bar
    }

    const bar = addBar()
    await vi.waitFor(() => expect(bar.querySelector('#comfytv-agent-entry')).not.toBeNull())

    bar.remove()
    const next = addBar()
    await vi.waitFor(() => expect(next.querySelector('#comfytv-agent-entry')?.textContent).toBe('Bot button'))
    panel.isVisible = true
  })
})
