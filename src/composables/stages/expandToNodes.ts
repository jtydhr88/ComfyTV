import { expandWorkflow, fetchWorkflowConfig, LINK_TYPE_NATIVE } from '@/api'
import { findStageNode } from '@/composables/stages/mcpStageLookup'
import { getStageUid } from '@/composables/stages/stageIdentity'
import { parseParamItems } from '@/composables/stages/useCustomParams'
import { addOptionEverywhere } from '@/composables/stages/workflowCombo'
import { succeedWorkflow } from '@/composables/stages/workflowSuccession'
import { openNativeWorkflowInComfy, openWorkflowInComfy } from '@/composables/useOpenInComfy'
import { app } from '@/lib/comfyApp'
import { getWidget, readWidgetStr, writeWidget } from '@/utils/widget'
import { type CustomIo, parseCustomIo } from '@/v2/customIo'
import { jsonInputWith, splitJsonInput } from '@/v2/jsonInput'

const KIND = 'custom'
const comfy = () => app as any
const tabs = () => comfy().extensionManager.workflow

function nodeAt(graph: any, id: string): any | null {
  const direct = graph.getNodeById(Number(id)) ?? graph.getNodeById(id) ?? graph.getNodeById(id.replaceAll(':', '_'))
  if (direct || !id.includes(':')) return direct ?? null
  const [outer, ...inner] = id.split(':')
  const sub = graph.getNodeById(Number(outer))?.subgraph
  return sub ? nodeAt(sub, inner.join(':')) : null
}

export function writeCardValues(graph: any, io: CustomIo, values: Map<string, unknown>): void {
  for (const it of io.inputs) {
    if (!it.key || !values.has(it.key)) continue
    const node = nodeAt(graph, it.node)
    const { name, path } = splitJsonInput(it.input)
    const value = values.get(it.key)
    writeWidget(node, name, path.length ? jsonInputWith(String(getWidget(node, name)?.value ?? ''), path, value) : value)
  }
}

async function show(tab: any): Promise<void> {
  const loaded = await tab.load()
  await comfy().loadGraphData(loaded.activeState, true, true, tab)
}

async function graphWithValues(label: string, json: any, io: CustomIo, values: Map<string, unknown>): Promise<unknown> {
  const home = tabs().activeWorkflow
  const name = `comfytv/${KIND}/${label}`
  if (Array.isArray(json.nodes)) await comfy().loadGraphData(json, true, true, name)
  else await comfy().loadApiJson(json, name)
  const temporary = tabs().activeWorkflow
  try {
    writeCardValues(comfy().graph, io, values)
    return comfy().graph.serialize()
  } finally {
    await show(home)
    await tabs().closeWorkflow(temporary)
  }
}

export async function expandToNodes(card: any): Promise<void> {
  const label = readWidgetStr(card, 'workflow', '')
  const cfg = await fetchWorkflowConfig(KIND, label)
  if (cfg.link_type === LINK_TYPE_NATIVE) {
    await openWorkflowInComfy({ kind: KIND, label, link_type: cfg.link_type, file_path: cfg.file_path })
    return
  }
  const uid = getStageUid(card)
  const resp = await comfy().api.fetchApi(
    `/comfytv/workflows/file?kind=${KIND}&label=${encodeURIComponent(label)}`)
  if (!resp.ok) throw new Error(`${resp.status} ${resp.statusText}`)
  const json = await resp.json()
  const values = new Map(parseParamItems(readWidgetStr(card, 'custom_params', '{}')).map(i => [i.key, i.value]))
  const graph = Array.isArray(json.nodes) && !values.size
    ? json
    : await graphWithValues(label, json, parseCustomIo(cfg.meta), values)
  const { config } = await expandWorkflow(cfg.id, graph)
  addOptionEverywhere(KIND, config.label)
  succeedWorkflow(findStageNode(comfy().graph, uid), config.label)
  comfy().graph.setDirtyCanvas?.(true, true)
  await tabs().syncWorkflows()
  await openNativeWorkflowInComfy(String(config.library_path))
}
