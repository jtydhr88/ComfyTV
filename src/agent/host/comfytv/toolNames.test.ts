import { describe, expect, it } from 'vitest'

import { i18n } from '../i18n'

import { comfyToolLabel } from './toolNames'

describe('comfyToolLabel', () => {
  it('names ComfyTV tools in the user language and cleans up unknown ones', () => {
    i18n.global.locale.value = 'zh'
    expect(comfyToolLabel('mcp__comfytv__server_info')).toBe('查看 ComfyTV 状态')
    expect(comfyToolLabel('mcp__comfytv__run_stage')).toBe('运行节点')
    expect(comfyToolLabel('ToolSearch')).toBe('查找工具')
    expect(comfyToolLabel('mcp__other__send_image')).toBe('Send image')
    i18n.global.locale.value = 'en'
    expect(comfyToolLabel('mcp__comfytv__add_stage')).toBe('Add a stage')
  })
})
