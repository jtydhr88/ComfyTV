import { useEventListener } from '@vueuse/core'
import type { Ref } from 'vue'

import { useTimeline } from '@/director3d/timelineState'

const MAX_ZOOM = 8
const WHEEL_ZOOM = 1.15

interface Wheel { deltaX: number; deltaY: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean }

export const scaleRange = (fit: number): [number, number] => [fit, fit * MAX_ZOOM]

export const clampScale = (scale: number, [lo, hi]: [number, number]) => Math.min(hi, Math.max(lo, scale))

export function wheelAction(e: Wheel, scale: number, range: [number, number], rowsOverflow: boolean): { scale: number } | { pan: number } | null {
  const [dx, dy] = [Math.abs(e.deltaX), Math.abs(e.deltaY)]
  if (e.ctrlKey || e.metaKey) return { scale: clampScale(scale * (e.deltaY > 0 ? 1 / WHEEL_ZOOM : WHEEL_ZOOM), range) }
  if (dx > dy) return { pan: e.deltaX }
  return dy > 0 && (e.shiftKey || !rowsOverflow) ? { pan: e.deltaY } : null
}

export function useWheel(body: Ref<HTMLDivElement | null>, fit: () => number) {
  useEventListener(body, 'wheel', (e: WheelEvent) => {
    const el = body.value!
    const range = scaleRange(fit())
    const { scale: stored, time, set } = useTimeline.getState()
    const scale = clampScale(stored, range)
    const act = wheelAction(e, scale, range, el.scrollHeight - el.clientHeight > 1)
    if (!act) return
    e.preventDefault()
    if ('pan' in act) return void (el.scrollLeft += act.pan)
    if (Math.abs(act.scale - scale) < 0.001) return
    const left = el.scrollLeft + time * (act.scale - scale)
    set({ scale: act.scale })
    requestAnimationFrame(() => { el.scrollLeft = left })
  }, { passive: false })
}
