import { t } from '@/i18n'

export interface CodedStageError {
  code: string
  params?: Record<string, unknown>
  detail?: string
}

function headline(code: string, p: Record<string, unknown>): string | null {
  switch (code) {
    case 'missing_model': return t(p.folder ? 'error.missingModel' : 'error.missingModelAnyFolder', p)
    case 'missing_nodes': return t(p.pack ? 'stage.missingNodes' : 'stage.missingNodesAnyPack', p)
    case 'invalid_input': return t('error.invalidInput', p)
    case 'node_failed': return t('error.nodeFailed', p)
    case 'workflow_failed': return t('error.workflowFailed')
    case 'score_parse': return t('music.scoreParseFailed')
    default: return null
  }
}

const SELF_EXPLAINED = new Set(['missing_model', 'missing_nodes'])

function nodeTitle(p: Record<string, unknown>): unknown {
  const type = String(p.node_type ?? '')
  return (type && (window as any).LiteGraph?.registered_node_types?.[type]?.title) || p.node
}

export function codedErrorText(err: CodedStageError): string | null {
  const params = err.params ?? {}
  const text = headline(err.code, { ...params, node: nodeTitle(params) })
  if (text == null) return null
  const detail = String(err.detail ?? '').trim()
  return detail && !SELF_EXPLAINED.has(err.code) ? `${text}\n${detail}` : text
}
