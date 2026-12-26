export interface ToolAskTarget {
  name?: string
  path?: string
  unsaved?: boolean
  writes?: string
  steps?: string[]
  documents?: string[]
  packages?: string[]
}

export interface ToolAsk {
  kind: string
  prompt: string
  options: { id: string; label: string }[]
  app?: string
  effect?: string
  title?: Record<string, string>
  each_time?: boolean
  detail?: string
  intent?: string
  code?: string
  target?: ToolAskTarget
  name?: string
  description?: string
  params?: string[]
  replaces?: boolean
}

interface AskData {
  kind?: string
  prompt: string
  options: { id: string; label: string }[]
  context?: Record<string, unknown>
}

const TOOL_ASK_KINDS = ['app_access', 'app_effect', 'app_save_op']

export function isApproval(kind: string | undefined): boolean {
  return kind === 'run_approval' || TOOL_ASK_KINDS.includes(kind ?? '')
}

export function toolAskOf(data: AskData): ToolAsk | undefined {
  if (!TOOL_ASK_KINDS.includes(data.kind ?? '')) return undefined
  return { ...data.context, kind: data.kind!, prompt: data.prompt, options: data.options }
}
