import { beforeAll, describe, expect, it, vi } from 'vitest'

const { CAPS } = vi.hoisted(() => ({
  CAPS: {
    caps_by_kind: {
      image:    { upstream_kinds: ['image', 'text'],          option_keys: ['option:seed', 'option:batch_size'], computed_keys: ['computed:width', 'computed:height'], option_labels: { 'option:seed': 'Stage seed', 'option:batch_size': 'Stage batch size' } },
      video:    { upstream_kinds: ['image', 'video', 'text'], option_keys: ['option:seed', 'option:duration_s', 'option:generate_audio'], computed_keys: ['computed:width', 'computed:height', 'computed:length'], option_labels: { 'option:seed': 'Stage seed', 'option:duration_s': 'Stage duration (s)', 'option:generate_audio': 'Stage generate audio' } },
      audio:    { upstream_kinds: ['text', 'audio'],          option_keys: ['option:seed', 'option:duration_s', 'option:lyrics'], computed_keys: ['computed:length'], option_labels: { 'option:seed': 'Stage seed', 'option:duration_s': 'Stage duration (s)', 'option:lyrics': 'Stage lyrics' } },
      inpaint:  { upstream_kinds: ['image'],                  option_keys: ['option:seed', 'option:mask_data'], computed_keys: [], option_labels: { 'option:seed': 'Stage seed', 'option:mask_data': 'Stage mask (painter output)' } },
      erase:    { upstream_kinds: ['image'],                  option_keys: ['option:seed', 'option:mask_data'], computed_keys: [], option_labels: { 'option:seed': 'Stage seed', 'option:mask_data': 'Stage mask (painter output)' } },
      outpaint: { upstream_kinds: ['image'],                  option_keys: ['option:seed', 'option:pad_left'], computed_keys: [], option_labels: { 'option:seed': 'Stage seed', 'option:pad_left': 'Stage pad left' } },
      'image-edit': { upstream_kinds: ['image'],              option_keys: ['option:seed', 'option:custom_size'], computed_keys: [], option_labels: { 'option:seed': 'Stage seed', 'option:custom_size': 'Use custom size' } },
      speech:   { upstream_kinds: ['text'],                   option_keys: ['option:seed', 'option:custom_size'], computed_keys: [], option_labels: { 'option:seed': 'Stage seed', 'option:custom_size': 'Emotion' } },
    },
    fallback_caps: { upstream_kinds: ['image', 'video', 'audio', 'text'], option_keys: ['option:seed', 'option:batch_size'], computed_keys: ['computed:width', 'computed:height', 'computed:length'], option_labels: {} },
  },
}))

vi.mock('@/api', () => ({
  fetchCaps: vi.fn(() => Promise.resolve(CAPS)),
}))

import { fetchCaps } from '@/api'

import {
  ALL_GROUPS,
  AUTO_RESULT_NODE,
  buildBindingOptions,
  buildResultNodeOptions,
  filterWidgetGroups,
  groupExposedWidgets,
  isResultNodeCandidate,
  loadCaps,
  resultTypesForKind,
  type ExposedWidget,
} from './workflowConfigCatalog'

function widget(over: Partial<ExposedWidget> = {}): ExposedWidget {
  return {
    node_id: '1', node_title: 'n', node_type: 'X',
    group_title: null, widget_name: 'w', widget_type: 'STRING',
    widget_props: {}, current_value: '',
    stage_binding: null, override_value: null, cast: null,
    ...over,
  }
}

beforeAll(async () => {
  await loadCaps()  // populate caps from the (mocked) API before reading synchronously
})

describe('buildBindingOptions', () => {
  it('always leads with "use this value" and stage prompt', () => {
    const opts = buildBindingOptions([], 'image')
    expect(opts[0].value).toBe('__VALUE__')
    expect(opts[1].value).toBe('main_prompt')
  })

  it('emits option/computed/upstream entries for the kind', () => {
    const opts = buildBindingOptions([], 'image')
    const vals = opts.map(o => o.value)
    expect(vals).toContain('option:seed')
    expect(vals).toContain('option:batch_size')
    expect(vals).toContain('computed:width')
    expect(vals).toContain('computed:height')
    expect(vals).toContain('upstream_image:annotated[0]')
    expect(vals).toContain('upstream_text:value[0]')
    expect(vals.some(v => v.startsWith('upstream_video:'))).toBe(false)
  })

  it('labels options from the caps option_labels map', () => {
    const opts = buildBindingOptions([], 'audio')
    const lyrics = opts.find(o => o.value === 'option:lyrics')
    expect(lyrics?.label).toBe('Stage lyrics')
  })

  it('labels a custom key with the label of the workflow kind that owns it', () => {
    const edit = buildBindingOptions([], 'image-edit').find(o => o.value === 'option:custom_size')
    const speech = buildBindingOptions([], 'speech').find(o => o.value === 'option:custom_size')
    expect(edit?.label).toBe('Use custom size')
    expect(speech?.label).toBe('Emotion')
  })

  it('text-kind upstream uses :value suffix, image uses :annotated', () => {
    const opts = buildBindingOptions([], 'video')
    expect(opts.some(o => o.value === 'upstream_text:value[0]')).toBe(true)
    expect(opts.some(o => o.value === 'upstream_image:annotated[0]')).toBe(true)
    expect(opts.some(o => o.value === 'upstream_video:annotated[0]')).toBe(true)
  })

  it('grows upstream indices up to maxUsed + 1, capped at 7', () => {
    const widgets = [
      widget({ stage_binding: 'upstream_image:annotated[2]' }),
      widget({ stage_binding: 'upstream_image:annotated[3]' }),
    ]
    const opts = buildBindingOptions(widgets, 'image')
    const idxs = opts
      .map(o => o.value.match(/^upstream_image:annotated\[(\d+)\]$/)?.[1])
      .filter(Boolean)
    expect(idxs).toEqual(['0', '1', '2', '3', '4'])
  })

  it('caps upstream indices at 8 regardless of how high stage_binding goes', () => {
    const widgets = [widget({ stage_binding: 'upstream_image:annotated[42]' })]
    const opts = buildBindingOptions(widgets, 'image')
    const max = Math.max(
      ...opts
        .map(o => Number(o.value.match(/^upstream_image:annotated\[(\d+)\]$/)?.[1]))
        .filter(n => !Number.isNaN(n)),
    )
    expect(max).toBe(8)
  })

  it('offers the masked-image source only for mask_data-capable kinds', () => {
    for (const kind of ['inpaint', 'erase']) {
      const vals = buildBindingOptions([], kind).map(o => o.value)
      expect(vals).toContain('upstream_image:masked[0]')
    }
    for (const kind of ['image', 'outpaint', 'video']) {
      const vals = buildBindingOptions([], kind).map(o => o.value)
      expect(vals).not.toContain('upstream_image:masked[0]')
    }
  })

  it('uses the permissive fallback caps when kind is unknown', () => {
    const opts = buildBindingOptions([], undefined)
    const vals = opts.map(o => o.value)
    expect(vals.some(v => v.startsWith('upstream_image:'))).toBe(true)
    expect(vals.some(v => v.startsWith('upstream_video:'))).toBe(true)
    expect(vals.some(v => v.startsWith('upstream_audio:'))).toBe(true)
    expect(vals.some(v => v.startsWith('upstream_text:'))).toBe(true)
  })

  it('every kind from caps produces a valid options list', () => {
    for (const kind of Object.keys(CAPS.caps_by_kind)) {
      const opts = buildBindingOptions([], kind)
      expect(opts[0].value).toBe('__VALUE__')
      for (const o of opts) expect(o.label.length).toBeGreaterThan(0)
    }
  })
})

describe('caps loading', () => {
  it('triggers fetchCaps when options are built', () => {
    buildBindingOptions([], 'image')
    void loadCaps()
    expect(fetchCaps).toHaveBeenCalled()
  })

  it('serves caps from the API', () => {
    const opts = buildBindingOptions([], 'audio')
    const vals = opts.map(o => o.value)
    expect(vals).toContain('option:lyrics')
    expect(vals).toContain('computed:length')
  })
})

describe('groupExposedWidgets', () => {
  it('returns nothing for no widgets', () => {
    expect(groupExposedWidgets([])).toEqual([])
  })

  it('groups widgets by group_title, then by node, preserving first-seen order', () => {
    const ws = [
      widget({ group_title: 'A', node_id: '1', widget_name: 'a1' }),
      widget({ group_title: 'A', node_id: '1', widget_name: 'a2' }),
      widget({ group_title: 'B', node_id: '2', widget_name: 'b1' }),
      widget({ group_title: 'A', node_id: '3', widget_name: 'a3' }),
    ]
    const groups = groupExposedWidgets(ws)
    expect(groups.map(g => g.title)).toEqual(['A', 'B'])
    expect(groups[0].nodes.map(n => n.node_id)).toEqual(['1', '3'])
    expect(groups[0].nodes[0].widgets.map(w => w.widget_name)).toEqual(['a1', 'a2'])
    expect(groups[1].nodes[0].widgets.map(w => w.widget_name)).toEqual(['b1'])
  })

  it('keeps a null group_title as its own group', () => {
    const groups = groupExposedWidgets([widget({ group_title: null, node_id: '1' })])
    expect(groups).toHaveLength(1)
    expect(groups[0].title).toBeNull()
  })

  it('splits same node_id across different groups', () => {
    const ws = [
      widget({ group_title: 'A', node_id: '1', widget_name: 'x' }),
      widget({ group_title: 'B', node_id: '1', widget_name: 'y' }),
    ]
    const groups = groupExposedWidgets(ws)
    expect(groups).toHaveLength(2)
    expect(groups[0].nodes[0].widgets[0].widget_name).toBe('x')
    expect(groups[1].nodes[0].widgets[0].widget_name).toBe('y')
  })
})

describe('filterWidgetGroups', () => {
  const groups = groupExposedWidgets([
    widget({ group_title: 'Sampling', node_id: '1', node_title: 'KSampler', node_type: 'KSampler', widget_name: 'seed' }),
    widget({ group_title: 'Sampling', node_id: '1', node_title: 'KSampler', node_type: 'KSampler', widget_name: 'steps' }),
    widget({ group_title: 'Prompt',   node_id: '2', node_title: '正向提示词', node_type: 'CLIPTextEncode', widget_name: 'text' }),
    widget({ group_title: null,       node_id: '30', node_title: 'Load Image', node_type: 'LoadImage', widget_name: 'image' }),
  ])

  it('returns everything untouched for an empty query and ALL_GROUPS', () => {
    expect(filterWidgetGroups(groups, '', ALL_GROUPS)).toEqual(groups)
    expect(filterWidgetGroups(groups, '   ')).toEqual(groups)
  })

  it('restricts to the selected group by its key', () => {
    const out = filterWidgetGroups(groups, '', 'Prompt')
    expect(out).toHaveLength(1)
    expect(out[0].nodes.map(n => n.node_id)).toEqual(['2'])
  })

  it('selects the null-title group via the empty-string key', () => {
    const out = filterWidgetGroups(groups, '', '')
    expect(out).toHaveLength(1)
    expect(out[0].title).toBeNull()
  })

  it('matches node title, type, and id case-insensitively', () => {
    expect(filterWidgetGroups(groups, 'ksamp').flatMap(g => g.nodes).map(n => n.node_id)).toEqual(['1'])
    expect(filterWidgetGroups(groups, 'cliptext').flatMap(g => g.nodes).map(n => n.node_id)).toEqual(['2'])
    expect(filterWidgetGroups(groups, '30').flatMap(g => g.nodes).map(n => n.node_id)).toEqual(['30'])
    expect(filterWidgetGroups(groups, '提示词').flatMap(g => g.nodes).map(n => n.node_id)).toEqual(['2'])
  })

  it('matches widget names and keeps the whole node', () => {
    const out = filterWidgetGroups(groups, 'steps')
    expect(out.flatMap(g => g.nodes).map(n => n.node_id)).toEqual(['1'])
    expect(out[0].nodes[0].widgets.map(w => w.widget_name)).toEqual(['seed', 'steps'])
  })

  it('drops groups left empty by the search', () => {
    const out = filterWidgetGroups(groups, 'loadimage')
    expect(out.map(g => g.title)).toEqual([null])
  })

  it('combines group filter and search', () => {
    expect(filterWidgetGroups(groups, 'seed', 'Prompt')).toEqual([])
    expect(filterWidgetGroups(groups, 'seed', 'Sampling')).toHaveLength(1)
  })

  it('returns empty for a query matching nothing', () => {
    expect(filterWidgetGroups(groups, 'no-such-node')).toEqual([])
  })
})

describe('buildResultNodeOptions', () => {
  it('leads with a non-empty auto-detect sentinel so it stays selectable', () => {
    const opts = buildResultNodeOptions(
      [{ id: '3', type: 'PreviewAny', title: 'Global Context' }],
      '(auto-detect)',
    )
    expect(opts[0]).toEqual({ value: AUTO_RESULT_NODE, label: '(auto-detect)' })
    expect(AUTO_RESULT_NODE).not.toBe('')
    expect(opts[1]).toEqual({ value: '3', label: 'Global Context #3' })
  })

  it('falls back to the registered node title, then the type', () => {
    ;(window as any).LiteGraph = { registered_node_types: { SaveImage: { title: 'Save Image' } } }
    try {
      const opts = buildResultNodeOptions([
        { id: '9', type: 'SaveImage', title: null },
        { id: '5', type: 'SaveText', title: 'SaveText' },
      ], 'auto')
      expect(opts.slice(1).map(o => o.label)).toEqual(['Save Image #9', 'SaveText #5'])
    } finally {
      delete (window as any).LiteGraph
    }
  })

  it('handles missing gui nodes', () => {
    expect(buildResultNodeOptions(undefined, 'auto')).toEqual([{ value: AUTO_RESULT_NODE, label: 'auto' }])
  })

  it('filters out non-output nodes for a text kind', () => {
    const nodes = [
      { id: '1', type: 'TextGenerate', out_type: 'STRING', is_output: false },
      { id: '2', type: 'CLIPLoader',   out_type: 'CLIP',   is_output: false },
      { id: '3', type: 'PreviewAny',   out_type: 'STRING', is_output: true },
    ]
    const opts = buildResultNodeOptions(nodes, 'auto', 'text')
    expect(opts.map(o => o.value)).toEqual([AUTO_RESULT_NODE, '1', '3'])
  })

  it('keeps the currently-selected node even if it would be filtered', () => {
    const nodes = [{ id: '2', type: 'CLIPLoader', out_type: 'CLIP', is_output: false }]
    const opts = buildResultNodeOptions(nodes, 'auto', 'text', '2')
    expect(opts.map(o => o.value)).toEqual([AUTO_RESULT_NODE, '2'])
  })

  it('falls back to all nodes when nothing passes the filter', () => {
    const nodes = [{ id: '2', type: 'CLIPLoader', out_type: 'CLIP', is_output: false }]
    const opts = buildResultNodeOptions(nodes, 'auto', 'text')
    expect(opts.map(o => o.value)).toEqual([AUTO_RESULT_NODE, '2'])
  })
})

describe('isResultNodeCandidate', () => {
  it('keeps output nodes for any kind', () => {
    const save = { id: '9', type: 'SaveImage', is_output: true, out_type: null }
    expect(isResultNodeCandidate(save, 'image')).toBe(true)
    expect(isResultNodeCandidate(save, 'text')).toBe(true)
  })

  it('text kind keeps STRING producers, drops others', () => {
    expect(isResultNodeCandidate({ id: '1', type: 'TextGenerate', out_type: 'STRING', is_output: false }, 'text')).toBe(true)
    expect(isResultNodeCandidate({ id: '2', type: 'CLIPLoader', out_type: 'CLIP', is_output: false }, 'text')).toBe(false)
  })

  it('media kind drops non-output nodes even if they output something', () => {
    expect(isResultNodeCandidate({ id: '5', type: 'VAEDecode', out_type: 'IMAGE', is_output: false }, 'image')).toBe(false)
  })

  it('drops nodes that are not known output nodes', () => {
    expect(isResultNodeCandidate({ id: '57', type: 'f2fdebf6', title: 'Z-Image', is_output: false, out_type: null }, 'image')).toBe(false)
    expect(isResultNodeCandidate({ id: '3', type: 'Whatever', is_output: null, out_type: null }, 'image')).toBe(false)
  })
})

describe('resultTypesForKind', () => {
  it('text-producing kinds get only slot-0 output', () => {
    expect(resultTypesForKind('text')).toEqual(['graph_output_first'])
    expect(resultTypesForKind('storyboard')).toEqual(['graph_output_first'])
  })

  it('batch kinds get batch + single file', () => {
    expect(resultTypesForKind('image')).toEqual(['ui_save_batch', 'ui_save_url'])
    expect(resultTypesForKind('multiview')).toEqual(['ui_save_batch', 'ui_save_url'])
    expect(resultTypesForKind('sequence')).toEqual(['ui_save_batch', 'ui_save_url'])
  })

  it('other media kinds get a single file only', () => {
    expect(resultTypesForKind('video')).toEqual(['ui_save_url'])
    expect(resultTypesForKind('audio')).toEqual(['ui_save_url'])
    expect(resultTypesForKind('inpaint')).toEqual(['ui_save_url'])
    expect(resultTypesForKind('panorama')).toEqual(['ui_save_url'])
  })

  it('falls back to all types for unknown/empty kind', () => {
    expect(resultTypesForKind(undefined)).toEqual(
      ['graph_output_first', 'ui_save_batch', 'ui_save_url'],
    )
    expect(resultTypesForKind('')).toHaveLength(3)
  })
})

import { customExposedOutputs, customExposureIndex } from '@/composables/sidebar/workflowConfigCatalog'

describe('custom exposure index', () => {
  const meta = { custom_io: {
    inputs: [{ node: '1', input: 'image', kind: 'image', label: 'Source' }, { node: '7', input: 'value', kind: 'text', label: 'Caption', prompt: true }],
    outputs: [{ node: '3', kind: 'image', label: 'Original' }],
  } }
  it('indexes exposed widgets for custom workflows only', () => {
    const idx = customExposureIndex({ kind: 'custom', meta })
    expect(idx.get('1/image')).toEqual({ kind: 'image', label: 'Source', prompt: false })
    expect(idx.get('7/value')?.prompt).toBe(true)
    expect(customExposureIndex({ kind: 'image', meta }).size).toBe(0)
    expect(customExposureIndex(null).size).toBe(0)
  })
  it('lists exposed outputs', () => {
    expect(customExposedOutputs({ kind: 'custom', meta })).toEqual([{ kind: 'image', label: 'Original' }])
    expect(customExposedOutputs({ kind: 'video', meta })).toEqual([])
  })
})

import { outputBindingOptions, outputsTakenOver } from '@/composables/sidebar/workflowConfigCatalog'

describe('output bindings', () => {
  const out = (slot: number, binding: string | null = null) => widget({
    widget_name: `output:${slot}`, widget_type: 'OUTPUT',
    widget_props: { output_type: 'INT', output_name: slot ? 'height' : 'width' },
    current_value: null, stage_binding: binding,
  })

  it('offers only stage values for numeric outputs', () => {
    const vals = outputBindingOptions(buildBindingOptions([], 'image'), 'INT').map(o => o.value)
    expect(vals).toContain('computed:width')
    expect(vals).toContain('option:seed')
    expect(vals).not.toContain('__VALUE__')
    expect(vals).not.toContain('main_prompt')
    expect(vals.some(v => v.startsWith('upstream_'))).toBe(false)
  })

  it('adds the prompt and upstream text for string outputs', () => {
    const vals = outputBindingOptions(buildBindingOptions([], 'image'), 'STRING').map(o => o.value)
    expect(vals).toContain('main_prompt')
    expect(vals).toContain('upstream_text:value[0]')
    expect(vals).not.toContain('upstream_image:annotated[0]')
  })

  it('takes over the node only when every output is bound', () => {
    const node = (widgets: ExposedWidget[]) => ({ node_id: '115', node_title: 'RS', node_type: 'ResolutionSelector', widgets })
    expect(outputsTakenOver(node([widget(), out(0, 'computed:width'), out(1)]))).toBe(false)
    expect(outputsTakenOver(node([widget(), out(0, 'computed:width'), out(1, 'computed:height')]))).toBe(true)
    expect(outputsTakenOver(node([widget({ stage_binding: 'option:seed' })]))).toBe(false)
  })
})
