import { nextTick } from 'vue'

import { annotatedName, CUSTOM_STAGE, filmCards, showFilmCanvas, stageNodes } from '@/composables/stages/mcpFilmCanvas'
import { autoPos, findStageNode, isStageNode } from '@/composables/stages/mcpStageLookup'
import { syncMediaTable } from '@/composables/stages/mediaOrderSync'
import { findFreePos } from '@/composables/stages/placeFree'
import { createNodeAt, findNamedSlot } from '@/composables/stages/spawnFollowUp'
import { claimStageUid, getStageUid } from '@/composables/stages/stageIdentity'
import { type ParamItem, parseParamItems, serializeParamItems } from '@/composables/stages/useCustomParams'
import { addOptionEverywhere } from '@/composables/stages/workflowCombo'
import { succeedWorkflow } from '@/composables/stages/workflowSuccession'
import { useCustomIoStore } from '@/stores/customIoStore'
import { useStageStore } from '@/stores/stageStore'
import { readWidgetStr, writeWidget } from '@/utils/widget'

interface OutputOf {
  node: string
  slot: number
}

function selectedStage(app: any): any | null {
  return [...(app?.canvas?.selectedItems ?? [])].find(isStageNode) ?? null
}

export async function handleStagesOfFiles(app: any, cmd: any): Promise<{ found: Record<string, OutputOf> }> {
  await showFilmCanvas(app, new Set((cmd.workflows ?? []).map(String)))
  const store = useStageStore()
  const chosen = selectedStage(app)
  const nodes = stageNodes(app?.graph).sort((a, b) => Number(b === chosen) - Number(a === chosen))
  const found: Record<string, OutputOf> = {}
  for (const file of (cmd.files ?? []).map(String)) {
    for (const node of nodes) {
      const state = store.getStage(node)
      const urls = state?.outputs?.some(Boolean) ? state.outputs : [state?.output]
      const slot = urls.findIndex((u: unknown) => annotatedName(u) === file)
      if (slot < 0) continue
      found[file] = { node: getStageUid(node), slot }
      break
    }
  }
  return { found }
}

function rightOf(node: any): [number, number] {
  return [node.pos[0] + node.size[0] + 60, node.pos[1]]
}

export async function handlePlaceStage(app: any, cmd: any): Promise<Record<string, unknown>> {
  const graph = app?.graph
  const label = String(cmd.workflow)
  addOptionEverywhere('custom', label)
  const cards = filmCards(graph, new Set((cmd.workflows ?? []).map(String)))
  const isNew = !cards.length
  if (isNew) {
    const first = cmd.connect?.[0] ? findStageNode(graph, String(cmd.connect[0].node)) : null
    const beside = first ?? selectedStage(app)
    const node = createNodeAt(CUSTOM_STAGE, beside ? rightOf(beside) : autoPos(graph))
    if (!node) throw new Error(`could not create node ${CUSTOM_STAGE}`)
    claimStageUid(node)
    node.title = String(cmd.title)
    writeWidget(node, 'workflow', label)
    cards.push(node)
  }
  const connected: string[] = []
  for (const node of cards) {
    succeedWorkflow(node, label)
    if (node.title === cmd.title_was) node.title = String(cmd.title)
    const items = parseParamItems(readWidgetStr(node, 'custom_params', '{}'))
      .map(it => (it.key in (cmd.rebase ?? {}) ? { ...it, base: cmd.rebase[it.key] } : it))
    const kept = (cmd.keep ?? []).filter((k: ParamItem) => !items.some(it => it.key === k.key))
    if (items.length + kept.length) writeWidget(node, 'custom_params', serializeParamItems([...items, ...kept]))
    for (const slot of [...(cmd.drop ?? [])].reverse()) {
      const at = findNamedSlot(node, String(slot))
      if (at >= 0) node.disconnectInput(at)
    }
    for (const c of cmd.connect ?? []) {
      if (!isNew && !c.added) continue
      const source = findStageNode(graph, String(c.node))
      const at = findNamedSlot(node, String(c.to_slot))
      if (!source || source === node || at < 0 || !source.connect(Number(c.slot), node, at)) {
        throw new Error(`could not connect ${c.node} to ${c.to_slot} of the stage`)
      }
      connected.push(`${source.title} -> ${c.to_slot}`)
    }
    syncMediaTable(node, graph)
  }
  graph?.setDirtyCanvas?.(true, true)
  await useCustomIoStore().load(label, true)
  if (isNew && cmd.size) {
    const [node] = cards
    await nextTick()
    await node.__comfytvFitMedia?.(...cmd.size)
    node.pos = findFreePos(graph, node.pos, node.size, node)
  }
  return {
    new: isNew,
    graph_node_id: String(cards[0].id),
    uid: getStageUid(cards[0]),
    connected: isNew || connected.length ? connected : ['as before'],
    custom_params: readWidgetStr(cards[0], 'custom_params', '{}'),
  }
}
