import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { i18n } from '@/i18n'

import { questionOf, spokenParts } from './questionAsk'
import QuestionAskCard from './QuestionAskCard.vue'

const ASK = {
  prompt: 'Which sound?',
  options: [{ id: 'own', label: 'My file' }, { id: 'make', label: 'Make one', description: 'takes a minute' }, { id: 'none', label: 'Leave it out' }],
  min_selections: 1,
  max_selections: 1,
  allow_other: true
}

function render(ask: Partial<typeof ASK> = {}) {
  return mount(QuestionAskCard, {
    props: { askId: 'a1', question: questionOf({ ...ASK, ...ask })! },
    global: { plugins: [i18n] }
  })
}

describe('QuestionAskCard', () => {
  it('shows the question with its choices and sends the picked one', async () => {
    const card = render()
    expect(card.text()).toContain('Which sound?')
    expect(card.text()).toContain('takes a minute')
    await card.findAll('[role=radio]')[1].trigger('click')
    await card.findAll('button').at(-1)!.trigger('click')
    expect(card.emitted('answer')).toEqual([['a1', { selected: ['make'], otherText: '' }]])
  })

  it('sends an answer in the user\'s own words in place of a choice', async () => {
    const card = render()
    await card.get('input').setValue(' a door bell ')
    await card.get('input').trigger('keydown', { key: 'Enter' })
    expect(card.emitted('answer')).toEqual([['a1', { selected: [], otherText: 'a door bell' }]])
  })

  it('takes as many choices as the question allows', async () => {
    const card = render({ max_selections: 2, min_selections: 2, allow_other: false })
    const [a, b, c] = card.findAll('[role=checkbox]')
    const submit = card.findAll('button').at(-1)!
    await a.trigger('click')
    expect(submit.attributes('disabled')).toBeDefined()
    await c.trigger('click')
    await b.trigger('click')
    await submit.trigger('click')
    expect(card.find('input').exists()).toBe(false)
    expect(card.emitted('answer')).toEqual([['a1', { selected: ['own', 'none'], otherText: '' }]])
  })
})

describe('a settled question in the history', () => {
  it('stands between what was said before and after it', () => {
    const blocks = [
      { type: 'text', text: 'Looking.' },
      { type: 'tool_call' },
      { type: 'text', text: 'One thing.' },
      { type: 'ask', status: 'answered', selected: ['none'], other_text: 'maybe later', ...ASK },
      { type: 'text', text: 'Done.' }
    ]
    expect(spokenParts('Looking.\nOne thing.\nDone.', blocks)).toEqual([
      { type: 'text', text: 'Looking.\nOne thing.', state: 'done' },
      { type: 'askRecord', prompt: 'Which sound?', status: 'answered', answer: 'Leave it out · maybe later' },
      { type: 'text', text: 'Done.', state: 'done' }
    ])
    expect(spokenParts('Hi', [{ type: 'ask', kind: 'run_approval', status: 'answered' }])).toEqual([{ type: 'text', text: 'Hi', state: 'done' }])
    expect(spokenParts('', undefined)).toEqual([])
  })
})
