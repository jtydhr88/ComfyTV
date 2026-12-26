import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ComfyTVNumber from '@/components/widgets/ComfyTVNumber.vue'
import ComfyTVSelect from '@/components/widgets/ComfyTVSelect.vue'
import { i18n } from '@/i18n'
import CustomInputsV2 from '@/v2/CustomInputsV2.vue'
import { parseCustomIo } from '@/v2/customIo'

const IO = parseCustomIo({
  custom_io: {
    inputs: [
      { node: '1', input: 'a', key: 'a', kind: 'param', label: 'Look', ptype: 'COMBO', props: { values: ['day', 'night'] }, default: 'day', group: 'Opening' },
      { node: '2', input: 'b', key: 'b', kind: 'param', label: 'Share', ptype: 'FLOAT', props: { min: 0, max: 5000 }, default: 40, group: 'Numbers' },
      { node: '1', input: 'c', key: 'c', kind: 'param', label: 'Times', ptype: 'FLOAT', props: { values: [1, 2] }, default: 1, group: 'Opening' },
      { node: '3', input: 'd', key: 'd', kind: 'text', label: 'Name', ptype: 'TEXT', default: 'Ada' }
    ],
    outputs: [{ node: '9', kind: 'video' }]
  }
})

function render() {
  const node: any = { widgets: [{ name: 'custom_params', value: '{}' }], inputs: [], properties: {} }
  const wrapper = mount(CustomInputsV2, {
    props: { node, state: { inputs: [] } as any, io: IO, hasWorkflow: true },
    global: { plugins: [i18n] }
  })
  return { wrapper, items: () => JSON.parse(node.widgets[0].value).items }
}

describe('the form of a custom stage', () => {
  it('puts the fields of a section under its heading', () => {
    const { wrapper } = render()
    const lines = [...wrapper.element.querySelectorAll('.v2-cin__group, .v2-cin__label')].map((e) => e.textContent?.trim())
    expect(lines).toEqual(['Name', 'Opening', 'Look', 'Times', 'Numbers', 'Share'])
  })

  it('offers declared choices as a list and keeps the type of the picked one', async () => {
    const { wrapper, items } = render()
    const [look, times] = wrapper.findAllComponents(ComfyTVSelect)
    expect(look.props('options')).toEqual(['day', 'night'])
    look.vm.$emit('update:modelValue', 'night')
    times.vm.$emit('update:modelValue', '2')
    expect(items()).toEqual([{ key: 'a', value: 'night', base: 'day' }, { key: 'c', value: 2, base: 1 }])
  })

  it('gives a number its declared limits', () => {
    expect(render().wrapper.getComponent(ComfyTVNumber).props()).toMatchObject({ min: 0, max: 5000 })
  })
})
