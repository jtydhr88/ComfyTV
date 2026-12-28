import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createI18n } from 'vue-i18n'

import zh from './locales/zh.json'
import ActivityTrace from './native/components/agent/message/ActivityTrace.vue'

const global = { plugins: [createI18n({ legacy: false, locale: 'zh', messages: { zh: zh as any } })], directives: { tooltip: {} } }

async function open() {
  vi.resetModules()
  const { default: SubagentsButton } = await import('./shell/SubagentsButton.vue')
  return mount(SubagentsButton, { global }).get('button')
}

async function sentSwitch() {
  const { app } = await import('@/lib/comfyApp')
  const { createAgentRestClient } = await import('./native/services/agent/agentRestClient')
  const fetchApi = (app as any).api.fetchApi as ReturnType<typeof vi.fn>
  fetchApi.mockImplementation(async () => new Response(JSON.stringify({ thread_id: 't', message_id: 'm' })))
  await createAgentRestClient().postMessage('t', { content: 'hi' })
  return JSON.parse(fetchApi.mock.lastCall![1].body).subagents
}

describe('the sub-agents switch', () => {
  beforeEach(() => {
    const stored = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('is off at first, goes out with each message and is remembered', async () => {
    const box = await open()
    expect(box.attributes('aria-pressed')).toBe('false')
    expect(await sentSwitch()).toBe(false)
    await box.trigger('click')
    expect(box.attributes('aria-pressed')).toBe('true')
    expect(await sentSwitch()).toBe(true)
    await nextTick()
    expect((await open()).attributes('aria-pressed')).toBe('true')
  })

  it('lists what each sub-agent does under the step', () => {
    const step = (name: string) => mount(ActivityTrace, {
      props: { parts: [{ type: 'tool', callId: '1', name, state: 'streaming', progress: 'Poster A: draw the red shoes\ndraw the blue shoes' }] },
      global,
    }).findAll('li').map((line) => line.text())
    expect(step('mcp__comfytv__run_subagents')).toEqual(['Poster A: draw the red shoes', 'draw the blue shoes'])
    expect(step('mcp__comfytv__c2v_render')).toEqual([])
  })
})
