import { isStageNode } from '@/composables/stages/mcpStageLookup'
import { parseParamItems, serializeParamItems } from '@/composables/stages/useCustomParams'
import { activateExistingTab } from '@/composables/useOpenInComfy'
import { useCustomIoStore } from '@/stores/customIoStore'
import { useStageStore } from '@/stores/stageStore'
import { readWidgetStr } from '@/utils/widget'

export const CUSTOM_STAGE = 'ComfyTV.CustomStage'

export function stageNodes(graph: any): any[] {
  return (graph?._nodes ?? []).filter(isStageNode)
}

export function filmCards(graph: any, workflows: Set<string>): any[] {
  return stageNodes(graph).filter(n => n.comfyClass === CUSTOM_STAGE && workflows.has(readWidgetStr(n, 'workflow', '')))
}

function savedCard(node: any, workflows: Set<string>): boolean {
  return node?.type === CUSTOM_STAGE && Object.values(node.widgets_values ?? {}).some(v => workflows.has(String(v)))
}

async function inOtherTab(app: any, holds: (node: any) => boolean): Promise<{ path: string, node: any } | null> {
  const tabs = app.extensionManager?.workflow
  for (const tab of tabs?.openWorkflows ?? []) {
    if (tabs.isActive(tab)) continue
    const loaded = await tab.load().catch(() => null)
    const node = loaded?.activeState?.nodes?.find(holds)
    if (node) return { path: tab.path, node }
  }
  return null
}

export async function otherTab(app: any, holds: (node: any) => boolean): Promise<string | null> {
  return (await inOtherTab(app, holds))?.path ?? null
}

function savedParams(node: any): string {
  const texts = Object.values(node.widgets_values ?? {}).filter((v): v is string => typeof v === 'string')
  return serializeParamItems(texts.map(parseParamItems).find(items => items.length) ?? [])
}

export function annotatedName(url: unknown): string | null {
  if (typeof url !== 'string' || !url.startsWith('/view?')) return null
  const q = new URLSearchParams(url.slice(url.indexOf('?') + 1))
  const name = q.get('filename')
  if (!name) return null
  const folder = (q.get('subfolder') ?? '').replace(/\\/g, '/')
  return `${folder ? `${folder}/` : ''}${name} [${q.get('type') || 'output'}]`
}

interface FilmCard {
  custom_params: string
  linked: Record<string, string>
}

export async function handleFilmCard(app: any, cmd: any): Promise<{ card: FilmCard | null }> {
  const workflows = new Set<string>((cmd.workflows ?? []).map(String))
  const cards = filmCards(app?.graph, workflows)
  const node = cards.find(n => app.canvas?.selectedItems?.has(n)) ?? cards[0]
  if (!node) {
    const saved = await inOtherTab(app, n => savedCard(n, workflows))
    return { card: saved && { custom_params: savedParams(saved.node), linked: {} } }
  }
  await Promise.all(stageNodes(app.graph).map(n => n.__comfytvRestored))
  const linked: Record<string, string> = {}
  for (const input of useStageStore().getStage(node)?.inputs ?? []) {
    if (input.content) linked[input.slot] = annotatedName(input.content) ?? input.content
  }
  return { card: { custom_params: readWidgetStr(node, 'custom_params', '{}'), linked } }
}

export async function showFilmCanvas(app: any, workflows: Set<string>): Promise<void> {
  if (!filmCards(app.graph, workflows).length) {
    const isCanvas = !app.graph?._nodes?.length || stageNodes(app.graph).length > 0
    const path = (workflows.size ? await otherTab(app, n => savedCard(n, workflows)) : null)
      ?? (isCanvas ? null : await otherTab(app, isStageNode))
    if (path) await activateExistingTab(path)
    else if (!isCanvas) await app.extensionManager.command.execute('Comfy.NewBlankWorkflow')
  }
  await Promise.all([
    ...stageNodes(app.graph).map(n => n.__comfytvRestored),
    ...filmCards(app.graph, workflows).map(n => useCustomIoStore().load(readWidgetStr(n, 'workflow', ''))),
  ])
}
