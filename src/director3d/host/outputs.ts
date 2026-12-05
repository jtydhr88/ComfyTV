import type { LGraphNode } from '@/lib/comfyApp'
import { useStageStore } from '@/stores/stageStore'

const SLOTS = ['cover', 'video']

export function syncDirectorOutputs(node: LGraphNode) {
  const store = useStageStore()
  const state = store.getStage(node)
  if (!state) return
  SLOTS.forEach((name, slot) => {
    const value = String(node.widgets?.find((w) => w.name === name)?.value ?? '')
    store.setOutputSlot(state, slot, value || null)
  })
}
