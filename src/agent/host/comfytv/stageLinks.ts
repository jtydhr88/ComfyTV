import { otherTab } from '../../../composables/stages/mcpFilmCanvas'
import { handleCanvasFocus } from '../../../composables/stages/mcpGraphCommands'
import { findStageNode } from '../../../composables/stages/mcpStageLookup'
import { getStageUid } from '../../../composables/stages/stageIdentity'
import { activateExistingTab } from '../../../composables/useOpenInComfy'
import { app as hostApp } from '../../../lib/comfyApp'

export interface StageLink {
  uid: string
  title: string
}

export async function showStage(uid: string): Promise<boolean> {
  const app = hostApp as any
  if (!findStageNode(app.graph, uid)) {
    const path = await otherTab(app, (node) => getStageUid(node) === uid)
    if (path) await activateExistingTab(path)
  }
  const node = findStageNode(app.graph, uid)
  if (node) handleCanvasFocus(app, { node: String(node.id) })
  return !!node
}
