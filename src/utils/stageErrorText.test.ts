import { afterEach, describe, expect, it } from 'vitest'

import { i18n } from '@/i18n'
import { codedErrorText } from '@/utils/stageErrorText'

afterEach(() => { i18n.global.locale.value = 'en' })

describe('codedErrorText', () => {
  it('tells which model file is missing and the folder to put it in, in the UI language', () => {
    const err = { code: 'missing_model', params: { file: 'z.safetensors', folder: 'diffusion_models', node: 'Load Diffusion Model' }, detail: "Value not in list: unet_name: 'z.safetensors' not in []" }
    expect(codedErrorText(err)).toBe('Load Diffusion Model needs the model file "z.safetensors", which is missing. Put it in the models/diffusion_models folder of ComfyUI, then Run again.')
    i18n.global.locale.value = 'zh'
    expect(codedErrorText(err)).toBe('「Load Diffusion Model」要用的模型文件「z.safetensors」找不到。把它放进 ComfyUI 的 models/diffusion_models 文件夹，再点运行。')
  })

  it('falls back to the models folder when the model folder is unknown', () => {
    i18n.global.locale.value = 'zh'
    expect(codedErrorText({ code: 'missing_model', params: { file: 'a.gguf', folder: '', node: 'X' } }))
      .toContain('models 下对应的文件夹')
  })

  it('names the missing nodes and the pack to install', () => {
    expect(codedErrorText({ code: 'missing_nodes', params: { label: 'LaMa', nodes: 'A, B', pack: 'inpaint-nodes' } }))
      .toContain('Install inpaint-nodes')
    expect(codedErrorText({ code: 'missing_nodes', params: { label: 'LaMa', nodes: 'A, B', pack: '' } }))
      .toContain('custom node pack')
  })

  it('appends the raw node error after the translated headline', () => {
    i18n.global.locale.value = 'zh'
    expect(codedErrorText({ code: 'node_failed', params: { node: 'KSampler' }, detail: ' CUDA out of memory \n' }))
      .toBe('「KSampler」运行出错：\nCUDA out of memory')
    expect(codedErrorText({ code: 'score_parse', detail: 'not well-formed (invalid token): line 1, column 0' }))
      .toBe('输入的文本不是有效的 MusicXML，乐谱显示不出来。\nnot well-formed (invalid token): line 1, column 0')
  })

  it('names the node with its title from the ComfyUI frontend, which follows the UI language', () => {
    ;(window as any).LiteGraph = { registered_node_types: { UNETLoader: { title: 'UNet加载器' } } }
    i18n.global.locale.value = 'zh'
    expect(codedErrorText({ code: 'node_failed', params: { node: 'Load Diffusion Model', node_type: 'UNETLoader' }, detail: 'x' }))
      .toBe('「UNet加载器」运行出错：\nx')
    delete (window as any).LiteGraph
  })

  it('returns null for codes it does not know', () => {
    expect(codedErrorText({ code: 'something_new' })).toBeNull()
  })
})
