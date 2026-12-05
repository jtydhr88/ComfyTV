import { t } from '@/director3d/host/i18n'
import { trailKeys } from '@/director3d/keyTrail'
import type { Composition } from '@/director3d/model'
import { attachPath } from '@/director3d/pathBind'
import { pickPathOf } from '@/director3d/picked'
import { useTimeline, type DrawTool } from '@/director3d/timelineState'
import { keyable, trackFor } from '@/director3d/trackEdit'

export const pathBound = (c: Composition, targetId: string) => {
  const ref = trackFor(c.animation, targetId)
  return !!ref && (!!ref.track.motionPathId || trailKeys(ref).length > 0)
}

export function pickTool(composition: Composition, targetId: string, tool: DrawTool, commit: (next: Composition) => void) {
  const { time, set } = useTimeline.getState()
  set({ drawMenu: null })
  if (!keyable(composition, targetId)) return
  if (tool === 'pencil' || tool === 'pen') return set({ drawing: { targetId, tool }, playing: false, picked: null, open: true })
  commit(attachPath(composition, targetId, tool, undefined, t('d3t.mainCamera'), t('d3t.pathNumbered', t(`d3t.draw.${tool}`), 1), time))
  set({ open: true })
  pickPathOf(targetId)
}

export function openDrawMenu(button: HTMLElement) {
  const r = button.getBoundingClientRect()
  useTimeline.getState().set({ drawMenu: { owner: button.dataset.drawOwner!, targetId: button.dataset.drawTarget!, x: r.left - 60, y: r.top } })
}
