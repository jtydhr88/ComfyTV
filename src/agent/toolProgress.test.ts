import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it } from 'vitest'
import { createI18n } from 'vue-i18n'

import zh from './locales/zh.json'
import ActivityTrace from './native/components/agent/message/ActivityTrace.vue'
import { toTurnId } from './native/schemas/agentApiSchema'
import type { ActivityPart } from './native/services/agent/agentMessageParts'
import { useAgentConversationStore } from './native/stores/agent/agentConversationStore'

const at = { thread_id: 't', message_id: 'm' }

function turn() {
  const store = useAgentConversationStore()
  store.setThreadId('t')
  store.startTurn(toTurnId('m'))
  const tell = (tool_call_id: string, tool_name: string, status: 'running' | 'success' | 'error', progress?: string) =>
    store.ingest({ type: 'agent_tool_call', data: { ...at, tool_call_id, tool_name, status, progress } })
  const text = () => mount(ActivityTrace, {
    props: { parts: store.messages[0].parts as ActivityPart[], live: true },
    global: { plugins: [createI18n({ legacy: false, locale: 'zh', messages: { zh: zh as any } })] }
  }).text()
  return { store, tell, text }
}

describe('the steps of a turn', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('say which frame a running render is at', () => {
    const { tell, text } = turn()
    tell('1', 'mcp__comfytv__c2v_render', 'success')
    tell('2', 'mcp__comfytv__c2v_render', 'running')
    tell('2', 'mcp__comfytv__c2v_render', 'running', 'render of intro: node 19, frame 541 of 1026')
    expect(text()).toContain('第 541 帧，共 1026 帧')
    tell('2', 'mcp__comfytv__c2v_render', 'running', "render of intro: waiting in ComfyUI's queue, 1 ahead")
    expect(text()).not.toContain('帧')
    tell('2', 'mcp__comfytv__c2v_render', 'running', 'render of intro: node 19, frame 3 of 9')
    tell('2', 'mcp__comfytv__c2v_render', 'success')
    expect(text()).not.toContain('帧')
  })

  it('leave out a tool of the agent program that was refused, and keep the failures of ComfyTV and its packs', () => {
    const { store, tell } = turn()
    for (const [id, name] of [['1', 'PowerShell'], ['2', 'mcp__comfytv__c2v_render'], ['3', 'run_stage']]) {
      tell(id, name, 'running')
      tell(id, name, 'error')
    }
    expect(store.messages[0].parts.map(p => (p as { name: string }).name)).toEqual(['mcp__comfytv__c2v_render', 'run_stage'])
  })
})
