import { app } from '@/lib/comfyApp'

import { CAMERA_ANGLES, CAMERA_MOVES, LOOKS } from './presetData'
import { hasToken, toggleToken } from './text'
import type { PromptModule } from './types'

export const MOVE_GROUP = 'promptMoves.group.move'
export const ANGLE_GROUP = 'promptMoves.group.angle'
export const LOOK_GROUP = 'promptLooks.group.'

function preset(id: string, labelKey: string, body: string, group: string, order: number): PromptModule {
  return { id, source: 'builtin', kind: 'tag', labelKey, body, apply: 'toggle', resolveAt: 'edit', surfaces: ['panel'], group, order }
}

export const MOVE_MODULES: PromptModule[] = [
  ...Object.entries(CAMERA_MOVES).map(([k, body], i) => preset(`move:${k}`, `promptMoves.move.${k}`, body, MOVE_GROUP, i)),
  ...Object.entries(CAMERA_ANGLES).map(([k, body], i) => preset(`angle:${k}`, `promptMoves.angle.${k}`, body, ANGLE_GROUP, i)),
]

export const LOOK_MODULES: PromptModule[] = LOOKS.map((l, i) =>
  preset(`look:${l.id}`, `promptLooks.look.${l.id}`, l.prompt, LOOK_GROUP + l.group, i))

const FOLDERS: Record<string, string> = { move: 'camera', look: 'looks' }

export function presetPreview(m: PromptModule): string {
  const [kind, name] = m.id.split(':')
  if (!FOLDERS[kind]) return ''
  const path = `/comfytv/prompt_presets/${FOLDERS[kind]}/${name}.webp`
  const api = (app as { api?: { fileURL?: (p: string) => string } }).api
  return typeof api?.fileURL === 'function' ? api.fileURL(path) : path
}

export function presetDescKey(m: PromptModule): string {
  return m.id.startsWith('look:') ? `promptLooks.desc.${m.id.slice(5)}` : ''
}

export function pickLook(prompt: string, m: PromptModule): string {
  let text = prompt
  for (const other of LOOK_MODULES) {
    if (other !== m && hasToken(text, other.body)) text = toggleToken(text, other.body)
  }
  return toggleToken(text, m.body)
}
