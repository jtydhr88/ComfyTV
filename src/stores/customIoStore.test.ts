import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computed, nextTick, watch } from 'vue'

import { fetchWorkflowConfig } from '@/api'
import { useCustomIoStore } from './customIoStore'

vi.mock('@/api', () => ({
  duplicateWorkflow: vi.fn(),
  saveCustomIo: vi.fn(),
  fetchWorkflowConfig: vi.fn(async () => ({ id: 1, label: 'wf', meta: {}, exposed_widgets: [] })),
}))
vi.mock('@/composables/stages/useWorkflowPrep', () => ({ prepareWorkflow: vi.fn(async () => {}) }))

describe('customIoStore', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('a panel opened while a first load runs sees it finish', async () => {
    const store = useCustomIoStore()
    const pending = store.load('wf')
    const entry = computed(() => store.entry('wf'))
    const seen: boolean[] = []
    watch(() => entry.value.loading, (v) => seen.push(v), { immediate: true })
    await pending
    await nextTick()
    expect(seen).toEqual([true, false])
    expect(entry.value.config?.id).toBe(1)
  })

  it('refresh reads again only a workflow that is in use', async () => {
    const store = useCustomIoStore()
    await store.load('wf')
    vi.mocked(fetchWorkflowConfig).mockClear()
    store.refresh('other')
    store.refresh('wf')
    await vi.waitFor(() => expect(store.entry('wf').version).toBe(2))
    expect(vi.mocked(fetchWorkflowConfig).mock.calls).toEqual([['custom', 'wf']])
  })
})
