import { app } from '@/lib/comfyApp'

import { create } from './zustand'

export const useProgress = create<Record<string, number>>(() => ({}))

interface Events { addEventListener: (type: string, on: (e: { detail?: { prompt_id?: string; value?: number; max?: number } }) => void) => void }

let watching = false

export function watchProgress() {
  const events = (app as { api?: Events }).api
  if (watching || !events) return
  watching = true
  events.addEventListener('progress', ({ detail: d }) => {
    if (d?.prompt_id && d.max) useProgress.setState({ [d.prompt_id]: Number(d.value) / Number(d.max) })
  })
}
