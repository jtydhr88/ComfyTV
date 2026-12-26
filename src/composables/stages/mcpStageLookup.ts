import { getStageUid } from '@/composables/stages/stageIdentity'

export function isStageNode(node: any): boolean {
  return String(node?.comfyClass ?? node?.type ?? '').startsWith('ComfyTV.')
}

export function findStageNode(graph: any, ref: string): any | null {
  for (const node of graph?._nodes ?? []) {
    if (isStageNode(node) && getStageUid(node) === ref) return node
  }
  const byId = graph?.getNodeById?.(Number(ref)) ?? graph?.getNodeById?.(ref)
  return byId && isStageNode(byId) ? byId : null
}

export function autoPos(graph: any): [number, number] {
  let anchor: any = null
  for (const node of graph?._nodes ?? []) {
    if (!isStageNode(node)) continue
    if (!anchor || (node.pos?.[0] ?? 0) > (anchor.pos?.[0] ?? 0)) anchor = node
  }
  if (!anchor) return [200, 200]
  return [
    (anchor.pos?.[0] ?? 0) + (anchor.size?.[0] ?? 280) + 80,
    anchor.pos?.[1] ?? 0,
  ]
}
