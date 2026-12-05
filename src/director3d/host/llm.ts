import { api } from './api'
import { t } from './i18n'

export class AgentError extends Error {}

const agentFixable = (status: number, error: string) => status === 502 || status === 403 || error.includes('Agent settings')

const clean = (text: string) => text.replace(/<think>[\s\S]*?<\/think>/g, '').trim()

export async function ask(prompt: string, system: string, images: string[] = []): Promise<string> {
  const res = await api('/comfytv/director3d/complete', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: prompt, system, images }) })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const error = res.status === 403 ? t('llm.agentOff') : String(body.error ?? t('llm.agentCallFailed', res.status))
    throw agentFixable(res.status, error) ? new AgentError(error) : new Error(error)
  }
  return clean(body.text as string)
}
