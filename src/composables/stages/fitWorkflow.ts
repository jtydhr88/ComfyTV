import { loadWorkflowInfo } from '@/composables/stages/useWorkflowValidator'
import type { LGraphNode } from '@/lib/comfyApp'
import { getWidget, writeWidget } from '@/utils/widget'

type MediaKind = 'image' | 'video' | 'audio'

export async function fitWorkflow(node: LGraphNode, need: Partial<Record<MediaKind, number>>): Promise<void> {
  const widget = getWidget(node, 'workflow')
  if (!widget) return
  const info = await loadWorkflowInfo()
  const fits = (label: string) => {
    const entry = Object.values(info).find((labels) => labels && label in labels)?.[label]
    return !!entry && Object.entries(need).every(([kind, n]) => {
      const max = entry.max_inputs[kind as MediaKind]
      return max === null || max >= (n ?? 0)
    })
  }
  if (fits(String(widget.value ?? ''))) return
  const values = (widget.options as { values?: unknown[] } | undefined)?.values ?? []
  const label = values.map(String).find(fits)
  if (label) writeWidget(node, 'workflow', label)
}
