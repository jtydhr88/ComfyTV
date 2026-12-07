import { describe, expect, it, vi } from 'vitest'

import { registerJobOwner } from './jobOwner'

function hostApp(activeWorkflow: unknown) {
  const execution = { registerJobOwner: vi.fn() }
  const stores = new Map<string, unknown>([['workflow', { activeWorkflow }], ['execution', execution]])
  return { app: { extensionManager: { _p: { _s: stores } } }, execution }
}

describe('registerJobOwner', () => {
  it('hands the job to the workflow open in the tab, so the frontend routes its outputs to the nodes', () => {
    const workflow = { path: 'workflows/shots.json' }
    const { app, execution } = hostApp(workflow)
    registerJobOwner(app, 'p-1')
    expect(execution.registerJobOwner).toHaveBeenCalledWith('p-1', workflow)
  })

  it('leaves the job alone when no workflow is open', () => {
    const { app, execution } = hostApp(null)
    registerJobOwner(app, 'p-1')
    expect(execution.registerJobOwner).not.toHaveBeenCalled()
  })
})
