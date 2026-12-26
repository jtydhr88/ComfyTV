import { describe, expect, it, vi } from 'vitest'

import { app } from '@/lib/comfyApp'
import { i18n } from '../i18n'

import { comfyToolLabel, loadToolTitles } from './toolNames'

describe('comfyToolLabel', () => {
  it('names ComfyTV tools, tools of other packs by their title and cleans up the rest', async () => {
    const fetchApi = (app as any).api.fetchApi as ReturnType<typeof vi.fn>
    fetchApi.mockImplementation(async () => new Response(JSON.stringify({ pack_render: '渲染影片' }), { status: 200 }))
    i18n.global.locale.value = 'zh'
    await loadToolTitles()
    expect(fetchApi).toHaveBeenCalledWith('/comfytv/bot/tool_titles?locale=zh')
    expect(comfyToolLabel('mcp__comfytv__server_info')).toBe('查看 ComfyTV 状态')
    expect(comfyToolLabel('mcp__comfytv__run_stage')).toBe('运行节点')
    expect(comfyToolLabel('mcp__comfytv__pack_render')).toBe('渲染影片')
    expect(comfyToolLabel('ToolSearch')).toBe('查找工具')
    expect(comfyToolLabel('mcp__other__send_image')).toBe('Send image')
    i18n.global.locale.value = 'en'
    expect(comfyToolLabel('mcp__comfytv__add_stage')).toBe('Add a stage')
  })
})
