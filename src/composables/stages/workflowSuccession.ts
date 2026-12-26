import { readWidgetStr, writeWidget } from '@/utils/widget'

const PROP = 'comfytv_workflow_was'

export function earlierWorkflows(node: any): string[] {
  const kept = node?.properties?.[PROP]
  return kept?.label === readWidgetStr(node, 'workflow', '') && Array.isArray(kept?.was) ? kept.was : []
}

export function succeedWorkflow(node: any, label: string): void {
  const was = readWidgetStr(node, 'workflow', '')
  if (!node || was === label) return
  if (was) node.properties = { ...node.properties, [PROP]: { label, was: [...earlierWorkflows(node), was] } }
  writeWidget(node, 'workflow', label)
}
