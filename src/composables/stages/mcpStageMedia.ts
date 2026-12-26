import { AUTOGROW_KEY_RE, type MediaType, MEDIA_TYPES, readMediaTable } from '@/composables/stages/mediaOrder'
import { linkInputName, mediaEntrySourceNode, mediaEntryUrl } from '@/composables/stages/mediaOrderSync'

export function mediaTypeOfInput(name: string): MediaType | null {
  for (const type of MEDIA_TYPES) {
    if (AUTOGROW_KEY_RE[type].test(name) || (type === 'audio' && name === 'audio')) return type
  }
  return null
}

export function mediaSummary(node: any, graph: any): Record<string, unknown[]> {
  const table = readMediaTable(node)
  const out: Record<string, unknown[]> = {}
  for (const type of MEDIA_TYPES) {
    out[type] = table[type].map((e, i) => {
      const row: Record<string, unknown> = {
        position: i + 1, mention: `@${type}_${i + 1}`, source: e.src,
      }
      if (e.src === 'link') {
        const srcNode = mediaEntrySourceNode(node, e, graph)
        if (srcNode) row.from_node = String(srcNode.id)
        const input = linkInputName(node, e)
        if (input) row.input = input
      } else if (e.src === 'asset') {
        row.asset_id = e.asset_id
      } else {
        row.batch_id = e.batch_id
        row.batch_index = e.batch_index
      }
      const url = mediaEntryUrl(node, e)
      if (url) row.url = url
      return row
    })
  }
  return out
}
