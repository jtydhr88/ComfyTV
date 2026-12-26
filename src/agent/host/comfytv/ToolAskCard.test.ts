import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'

import { i18n } from '@/i18n'

import { isApproval, toolAskOf } from './toolAsk'
import ToolAskCard from './ToolAskCard.vue'

const OPTIONS = [{ id: 'once', label: 'Allow once' }, { id: 'chat', label: 'Allow in this chat' }, { id: 'deny', label: 'No' }]

function render(data: Parameters<typeof toolAskOf>[0]) {
  return mount(ToolAskCard, { props: { askId: 'a1', ask: toolAskOf(data)! }, global: { plugins: [i18n] } })
}

afterEach(() => {
  i18n.global.locale.value = 'en'
})

describe('ToolAskCard', () => {
  it('takes the approvals of shared tools and leaves the run approval to its own card', () => {
    expect(['run_approval', 'app_access', 'app_effect', 'app_save_op', 'question', undefined].map(isApproval))
      .toEqual([true, true, true, true, false, false])
    expect(toolAskOf({ kind: 'run_approval', prompt: 'Run', options: [] })).toBeUndefined()
  })

  it('shows what is asked in the user language and answers by option id', async () => {
    i18n.global.locale.value = 'zh'
    const wrapper = render({
      kind: 'app_effect', prompt: 'Pack: run?', options: OPTIONS,
      context: { app: 'Pack', effect: 'run', title: { en: 'Run', zh: '运行' }, code: 'print(1)', target: { name: 'a.psd', documents: ['b.psd'] } },
    })
    expect(wrapper.text()).toContain('ComfyTV Bot 想在 Pack 里运行脚本：运行')
    expect(wrapper.get('[data-testid="tool-ask-code"]').text()).toBe('print(1)')
    expect(wrapper.get('[data-testid="tool-ask-target"]').text()).toContain('b.psd')
    const buttons = wrapper.findAll('button')
    expect(buttons.map(b => b.text())).toEqual(['不允许', '允许本次对话', '只允许这一次'])
    await buttons[0].trigger('click')
    await buttons[2].trigger('click')
    expect(wrapper.emitted('answer')).toEqual([['a1', 'deny'], ['a1', 'once']])
  })

  it('falls back to the words of the tool for an effect and an option it does not know', () => {
    const wrapper = render({
      kind: 'app_effect', prompt: 'Publish the page?', options: [{ id: 'go', label: 'Publish' }], context: { effect: 'publish' },
    })
    expect(wrapper.text()).toContain('Publish the page?')
    expect(wrapper.get('button').text()).toBe('Publish')
  })
})
