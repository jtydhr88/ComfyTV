import { fitWorkflow } from '@/composables/stages/fitWorkflow'
import { app, type LGraphNode } from '@/lib/comfyApp'
import { useStageStore } from '@/stores/stageStore'
import { writeWidget } from '@/utils/widget'

export const VIDEO_DURATIONS = [5, 8, 10, 15]
export const AUTO_RATIO = 'auto'

export const toolPrompt = (_key: string, fallback: string) => fallback

export const defaultSettings = (_kind: 'image' | 'video'): Record<string, unknown> => ({})

interface Seed { prompt?: string; settings?: Record<string, unknown>; aspect?: number }

function ratioLabel(node: LGraphNode, aspect: number): string | undefined {
  const values = (node.widgets?.find((w) => w.name === 'aspect_ratio')?.options as { values?: unknown[] } | undefined)?.values ?? []
  return values.map(String).find((label) => {
    const [w, h] = label.split(':').map(Number)
    return w > 0 && h > 0 && Math.abs(w / h - aspect) < 0.01
  })
}

export function fitGeneration(id: string, need: Parameters<typeof fitWorkflow>[1]) {
  const node = app.graph?.getNodeById(id) as LGraphNode | null | undefined
  if (node) void fitWorkflow(node, need)
}

export function seedGeneration(node: LGraphNode, { prompt, settings, aspect }: Seed) {
  if (prompt !== undefined) {
    writeWidget(node, 'main_prompt', prompt)
    const state = useStageStore().getStage(node)
    if (state) state.mainPrompt = prompt
  }
  if (typeof settings?.duration === 'number') writeWidget(node, 'duration_s', Math.round(settings.duration))
  const ratio = aspect ? ratioLabel(node, aspect) : undefined
  if (ratio) writeWidget(node, 'aspect_ratio', ratio)
}
