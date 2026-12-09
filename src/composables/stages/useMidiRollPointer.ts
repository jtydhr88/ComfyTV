import { computed, ref, type Ref } from 'vue'
import { NOTE_HEIGHT, MIN_PX_PER_SEC, MAX_PX_PER_SEC, type useMidiEditor } from '@/composables/stages/useMidiEditor'
import { isTextEntry } from '@/v2/wheelCapture'

interface DragState {
  type: 'move' | 'resize' | 'resize-left' | 'marquee' | 'vel'
  id: number
  startX: number
  startY: number
  zoom?: number
}

export function useMidiRollPointer(opts: {
  roll: ReturnType<typeof useMidiEditor>
  mode: Ref<'draw' | 'select'>
  contentEl: Ref<HTMLElement | null>
  scrollEl: Ref<HTMLElement | null>
  scrollTop: Ref<number>
  scrollLeft: Ref<number>
  beep: (midi: number) => void
}) {
  const { roll, mode, contentEl, scrollEl, scrollTop, scrollLeft, beep } = opts

  let drag: DragState | null = null
  let dragEl: HTMLElement | null = null

  function onDragMove(e: PointerEvent): void {
    if (!drag) return
    const zoom = drag.zoom ?? 1
    if (drag.type === 'marquee') {
      updateMarquee(e, zoom)
      return
    }
    if (drag.type === 'vel') {
      paintVelocity(e, zoom)
      return
    }
    const dSec = (e.clientX - drag.startX) / zoom / roll.pxPerSec.value
    if (drag.type === 'move') {
      const dMidi = -Math.round((e.clientY - drag.startY) / zoom / NOTE_HEIGHT)
      roll.dragBy(dMidi, dSec)
    } else if (drag.type === 'resize') {
      roll.resizeBy(drag.id, dSec)
    } else {
      roll.resizeLeftBy(drag.id, dSec)
    }
  }

  function onDragEnd(): void {
    if (drag && drag.type !== 'marquee' && drag.type !== 'vel') roll.endDrag()
    marquee.value = null
    drag = null
    if (dragEl) {
      dragEl.removeEventListener('pointermove', onDragMove)
      dragEl.removeEventListener('pointerup', onDragEnd)
      dragEl.removeEventListener('pointercancel', onDragEnd)
      dragEl = null
    }
  }

  function startDrag(state: DragState, e: PointerEvent): void {
    onDragEnd()
    drag = { ...state, zoom: rollZoom() }
    const el = e.currentTarget as HTMLElement | null
    if (!el) return
    dragEl = el
    try {
      el.setPointerCapture(e.pointerId)
    } catch {}
    el.addEventListener('pointermove', onDragMove)
    el.addEventListener('pointerup', onDragEnd)
    el.addEventListener('pointercancel', onDragEnd)
  }

  function rollZoom(): number {
    const el = contentEl.value
    if (!el) return 1
    const rect = el.getBoundingClientRect()
    return rect.width > 0 && el.clientWidth > 0
      ? rect.width / el.clientWidth
      : 1
  }

  function contentPos(e: PointerEvent, zoom?: number): { x: number; y: number } {
    const el = contentEl.value
    if (!el) return { x: 0, y: 0 }
    const rect = el.getBoundingClientRect()
    const z = zoom ?? rollZoom()
    return { x: (e.clientX - rect.left) / z, y: (e.clientY - rect.top) / z }
  }

  const marquee = ref<{
    x0: number; y0: number; x1: number; y1: number; additive: boolean
  } | null>(null)

  const marqueeStyle = computed(() => {
    const m = marquee.value
    if (!m) return {}
    return {
      left: Math.min(m.x0, m.x1) + 'px',
      top: Math.min(m.y0, m.y1) + 'px',
      width: Math.abs(m.x1 - m.x0) + 'px',
      height: Math.abs(m.y1 - m.y0) + 'px',
    }
  })

  function updateMarquee(e: PointerEvent, zoom: number): void {
    const m = marquee.value
    if (!m) return
    const p = contentPos(e, zoom)
    m.x1 = p.x
    m.y1 = p.y
    roll.selectInRect(
      roll.xToSec(Math.min(m.x0, m.x1)),
      roll.xToSec(Math.max(m.x0, m.x1)),
      roll.yToMidi(Math.max(m.y0, m.y1)),
      roll.yToMidi(Math.min(m.y0, m.y1)),
      m.additive,
    )
  }

  const laneEl = ref<HTMLElement | null>(null)

  function paintVelocity(e: PointerEvent, zoom?: number): void {
    const el = laneEl.value
    if (!el) return
    const rect = el.getBoundingClientRect()
    const z = zoom ?? rollZoom()
    const x = (e.clientX - rect.left) / z + scrollLeft.value
    const y = (e.clientY - rect.top) / z
    const sec = roll.xToSec(x)
    const vel = Math.max(1, Math.min(127, Math.round((1 - y / 44) * 127)))
    for (const n of roll.current.value.notes) {
      if (n.start <= sec && sec < n.start + n.dur) {
        roll.setNoteVelocity(n.id, vel)
      }
    }
  }

  function onVelDown(e: PointerEvent): void {
    if (e.button !== 0) return
    roll.beginVelocityEdit()
    paintVelocity(e)
    startDrag({ type: 'vel', id: -1, startX: e.clientX, startY: e.clientY }, e)
  }

  function gridPos(e: PointerEvent): { sec: number; midi: number } {
    const p = contentPos(e)
    return { sec: roll.xToSec(p.x), midi: roll.yToMidi(p.y) }
  }

  function onGridDown(e: PointerEvent): void {
    if (e.button !== 0) return
    if (mode.value === 'draw') {
      const { sec, midi } = gridPos(e)
      const id = roll.addNote(midi, sec)
      beep(midi)
      roll.beginResize(id, false)
      startDrag({ type: 'resize', id, startX: e.clientX, startY: e.clientY }, e)
    } else {
      if (!e.shiftKey) roll.clearSelection()
      const p = contentPos(e)
      marquee.value = {
        x0: p.x, y0: p.y, x1: p.x, y1: p.y, additive: e.shiftKey,
      }
      startDrag(
        { type: 'marquee', id: -1, startX: e.clientX, startY: e.clientY }, e)
    }
  }

  function onNoteDown(id: number, midi: number, e: PointerEvent): void {
    if (e.button !== 0) return
    roll.selectOne(id, e.shiftKey)
    if (!e.shiftKey) {
      beep(midi)
      roll.beginDrag()
      startDrag({ type: 'move', id, startX: e.clientX, startY: e.clientY }, e)
    }
  }

  function onHandleDown(id: number, e: PointerEvent): void {
    if (e.button !== 0) return
    roll.selectOne(id)
    roll.beginResize(id)
    startDrag({ type: 'resize', id, startX: e.clientX, startY: e.clientY }, e)
  }

  function onLeftHandleDown(id: number, e: PointerEvent): void {
    if (e.button !== 0) return
    roll.selectOne(id)
    roll.beginResize(id)
    startDrag(
      { type: 'resize-left', id, startX: e.clientX, startY: e.clientY }, e)
  }

  function onNoteDblClick(id: number): void {
    roll.selectOne(id)
    roll.deleteSelected()
  }

  function onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      roll.deleteSelected()
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      roll.undo()
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      roll.selectAll()
    } else {
      return
    }
    e.preventDefault()
    e.stopPropagation()
  }

  function onWheel(e: WheelEvent): void {
    if (e.ctrlKey || e.metaKey) {
      const next = roll.pxPerSec.value * (e.deltaY < 0 ? 1.2 : 1 / 1.2)
      roll.pxPerSec.value = Math.min(MAX_PX_PER_SEC,
        Math.max(MIN_PX_PER_SEC, Math.round(next)))
      e.preventDefault()
    }
  }

  function onScroll(): void {
    scrollTop.value = scrollEl.value?.scrollTop ?? 0
    scrollLeft.value = scrollEl.value?.scrollLeft ?? 0
  }

  function focusRoll(): void {
    const el = scrollEl.value
    if (!el || el.contains(document.activeElement) || isTextEntry(document.activeElement)) return
    el.focus({ preventScroll: true })
  }

  return {
    marquee, marqueeStyle, laneEl, onDragEnd, onVelDown, onGridDown, onNoteDown, onHandleDown,
    onLeftHandleDown, onNoteDblClick, onKeydown, onWheel, onScroll, focusRoll,
  }
}
