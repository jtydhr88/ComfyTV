import type { AskRecordPart, MessagePart, TextPart } from '../../native/services/agent/agentMessageParts'
import { isApproval } from './toolAsk'

export interface QuestionOption {
  id: string
  label: string
  description?: string
}

export interface QuestionAsk {
  prompt: string
  options: QuestionOption[]
  min: number
  max: number
  allowOther: boolean
}

export type AskReply = string | { selected: string[]; otherText: string }

interface AskData {
  kind?: string
  prompt: string
  options: QuestionOption[]
  min_selections: number
  max_selections: number
  allow_other: boolean
}

interface AskOutcome {
  status: string
  selected?: string[] | null
  other_text?: string
}

export function questionOf(data: AskData): QuestionAsk | undefined {
  if (isApproval(data.kind)) return undefined
  return {
    prompt: data.prompt,
    options: data.options,
    min: data.min_selections,
    max: data.max_selections,
    allowOther: data.allow_other
  }
}

export function replyArgs(reply: AskReply): [selected: string[], otherText: string] {
  return typeof reply === 'string' ? [[reply], ''] : [reply.selected, reply.otherText]
}

function recordOf(prompt: string, options: QuestionOption[], outcome: AskOutcome): AskRecordPart {
  const labels = (outcome.selected ?? []).map((id) => options.find((o) => o.id === id)?.label ?? id)
  return {
    type: 'askRecord',
    prompt,
    status: outcome.status,
    answer: [...labels, outcome.other_text].filter(Boolean).join(' · ')
  }
}

export function settleAsk(parts: MessagePart[], askId: string, outcome?: AskOutcome): MessagePart[] {
  return parts.flatMap((part) => {
    if (part.type !== 'runApproval' || part.askId !== askId) return [part]
    return part.question && outcome ? [recordOf(part.question.prompt, part.question.options, outcome)] : []
  })
}

function isSettledQuestion(block: any): boolean {
  return block?.type === 'ask' && !isApproval(block.kind) && block.status !== 'pending'
}

export function spokenParts(text: string, blocks: unknown): (TextPart | AskRecordPart)[] {
  const list: any[] = Array.isArray(blocks) ? blocks : []
  if (!list.some(isSettledQuestion)) return text ? [{ type: 'text', text, state: 'done' }] : []
  const parts: (TextPart | AskRecordPart)[] = []
  for (const block of list) {
    const last = parts.at(-1)
    if (isSettledQuestion(block)) parts.push(recordOf(block.prompt, block.options, block))
    else if (block?.type !== 'text' || !block.text) continue
    else if (last?.type === 'text') last.text += `\n${block.text}`
    else parts.push({ type: 'text', text: block.text, state: 'done' })
  }
  return parts
}
