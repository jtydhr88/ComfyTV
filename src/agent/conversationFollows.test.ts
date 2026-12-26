import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const grown: Array<() => void> = []

vi.mock('@vueuse/core', async (original) => ({
  ...(await original<object>()),
  useIntersectionObserver: () => {},
  useResizeObserver: (_: unknown, run: () => void) => { grown.push(run) }
}))

import { i18n } from '@/i18n'

import ConversationView from './native/components/agent/ConversationView.vue'

const said = (id: string) => ({ id, role: 'user', text: id })

function render() {
  const wrapper = mount(ConversationView, {
    props: { entries: [said('one')] as any },
    global: { plugins: [i18n], stubs: { UserMessage: true, AgentMessage: true }, directives: { tooltip: {} } }
  })
  const box = wrapper.element.firstElementChild as HTMLElement
  const at = { scrollTop: 0, scrollHeight: 3000, clientHeight: 600 }
  for (const key of Object.keys(at) as (keyof typeof at)[]) Object.defineProperty(box, key, { get: () => at[key], configurable: true })
  const scrollTo = (top: number) => {
    at.scrollTop = top
    box.dispatchEvent(new Event('scroll'))
  }
  return { wrapper, at, scrollTo, grow: () => grown.forEach((run) => run()) }
}

describe('the conversation', () => {
  const scrolled = vi.fn()
  beforeEach(() => {
    grown.length = 0
    scrolled.mockClear()
    Element.prototype.scrollIntoView = scrolled
  })

  it('opens at its last message and follows what is written', () => {
    const { grow } = render()
    grow()
    grow()
    expect(scrolled).toHaveBeenCalledTimes(2)
  })

  it('goes on following when the end of a turn folds its steps away and adds its reply', () => {
    for (const height of [1200, 3400]) {
      const { at, scrollTo, grow } = render()
      grow()
      scrollTo(2400)
      scrolled.mockClear()
      at.scrollHeight = height
      scrollTo(540)
      grow()
      expect(scrolled).toHaveBeenCalled()
    }
  })

  it('stays where the user scrolled up to until the user is back at the end or sends a message', async () => {
    const { wrapper, scrollTo, grow } = render()
    grow()
    scrolled.mockClear()
    scrollTo(2400)
    scrollTo(900)
    grow()
    expect(scrolled).not.toHaveBeenCalled()
    scrollTo(2390)
    grow()
    expect(scrolled).toHaveBeenCalledTimes(1)
    scrollTo(900)
    await wrapper.setProps({ entries: [said('one'), said('two')] as any })
    expect(scrolled).toHaveBeenCalledTimes(2)
  })
})
