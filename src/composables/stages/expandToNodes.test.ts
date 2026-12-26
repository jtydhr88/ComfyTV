import { describe, expect, it } from 'vitest'

import type { CustomIo } from '@/v2/customIo'
import { currentItems, inputKey, parseCustomIo, toggleInput } from '@/v2/customIo'
import { jsonInputWith, splitJsonInput } from '@/v2/jsonInput'

import { writeCardValues } from './expandToNodes'

const io: CustomIo = {
  inputs: [
    { node: '1', input: 'params#/姓名/default', kind: 'text', label: '姓名', key: 'k1', default: 'Ada' },
    { node: '5:12', input: 'speed', kind: 'param', label: 'Speed', key: 'k2', default: 1 },
    { node: '7', input: 'text', kind: 'text', label: 'Text', key: 'k3', default: 'x' },
  ],
  outputs: [],
}

function node(name: string, value: unknown): any {
  return { widgets: [{ name, value }] }
}

describe('card values written into the nodes', () => {
  it('reaches a value inside a JSON text widget and a node inside a subgraph', () => {
    const params = node('params', '{"姓名":{"type":"string","default":"Ada"}}')
    const inner = node('speed', 1)
    const plain = node('text', 'x')
    const graph = {
      getNodeById: (id: any) => ({ 1: params, 5: { subgraph: { getNodeById: (i: any) => (Number(i) === 12 ? inner : null) } }, 7: plain } as any)[id] ?? null,
    }
    writeCardValues(graph, io, new Map<string, unknown>([['k1', 'Grace'], ['k2', 2]]))
    expect(JSON.parse(params.widgets[0].value)).toEqual({ 姓名: { type: 'string', default: 'Grace' } })
    expect(inner.widgets[0].value).toBe(2)
    expect(plain.widgets[0].value).toBe('x')
  })

  it('splits and writes a JSON pointer', () => {
    expect(splitJsonInput('params#/a~1b~0c/default')).toEqual({ name: 'params', path: ['a/b~c', 'default'] })
    expect(splitJsonInput('text')).toEqual({ name: 'text', path: [] })
    expect(jsonInputWith('', ['a', 'b'], 1)).toBe('{"a":{"b":1}}')
  })
})

describe('values changed on the card', () => {
  it('give way when the workflow itself got a new value', () => {
    const items = [{ key: 'k1', value: 'Grace', base: 'Ada' }, { key: 'k2', value: 2, base: 3 }, { key: 'k3', value: 'by tool' }]
    expect(currentItems(items, io).map(i => i.key)).toEqual(['k1', 'k3'])
  })

  it('keep separate keys for names in Chinese, and the key a workflow was saved with', () => {
    expect(inputKey('1', 'params#/姓名/default')).toBe('cio_1_params_姓名_default')
    const saved = parseCustomIo({ custom_io: { inputs: [
      { node: '1', input: '宽度', kind: 'param', key: 'cio_1' }, { node: '1', input: '标签', kind: 'text', key: 'cio_1' }] } })
    expect(saved.inputs.map(i => i.key)).toEqual(['cio_1', 'cio_1'])
  })

  it('exposes a text widget that holds a colour as a colour', () => {
    const w: any = { node_id: '4', widget_name: 'fill', widget_type: 'STRING', current_value: '#1c273b', widget_props: {}, node_title: 'Bar', node_type: 'Shape' }
    expect(toggleInput({ inputs: [], outputs: [] }, w, 'param').inputs[0]).toMatchObject({ kind: 'param', ptype: 'COLOR', default: '#1c273b' })
  })
})
