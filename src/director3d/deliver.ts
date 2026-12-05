import { t } from '@/director3d/host/i18n'
import { kindNode, useReel } from '@/director3d/host/reel'
import { normalizeComposition, type Composition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'

export function deliver(nodeId: string, update: (c: Composition) => Composition) {
  const editor = useDirector.getState()
  if (editor.nodeId === nodeId && editor.composition) return editor.commit(update(editor.composition))
  const node = kindNode(nodeId, 'director3d')
  if (node) useReel.getState().patch(nodeId, { composition: update(normalizeComposition(node.data.composition, t('d3.cameraLabel', 1))) })
}
