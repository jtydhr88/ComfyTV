import { pickPath } from '@/director3d/picked'
import { scene, useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { trackFor } from '@/director3d/trackEdit'

export const useMotionTab = () => useDirector((s) => s.selected.length === 1)

export function openTab(id: string, tab: string) {
  const pathId = tab === 'motion' ? trackFor(scene().animation, id)?.track.motionPathId : undefined
  if (pathId) pickPath(pathId)
  else if (useDirector.getState().tab === 'motion' && tab !== 'motion') useTimeline.getState().set({ picked: null })
  useDirector.setState({ tab })
}
