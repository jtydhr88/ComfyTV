import { isNamedTool } from './toolNames'

export function framesOf(progress = ''): { frame: string; total: string } | null {
  const at = /frame (\d+) of (\d+)$/.exec(progress)
  return at ? { frame: at[1], total: at[2] } : null
}

export function subAgentLines(name: string, progress = ''): string[] {
  return name.endsWith('run_subagents') && progress ? progress.split('\n') : []
}

export function isRefusedTool(name: string, status: string): boolean {
  return status === 'error' && !name.startsWith('mcp__') && !isNamedTool(name)
}
