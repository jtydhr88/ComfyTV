import { copySelection, deleteSelection, groupSelection, paste, ungroupSelection, viewToCamera } from '@/director3d/edit'
import { showView } from '@/director3d/editorView'
import { deletePicked, escapePicked } from '@/director3d/picked'
import { useDirector } from '@/director3d/store'
import { useTimeline } from '@/director3d/timelineState'
import { walkDir, walkDown, walkUp } from '@/director3d/walk'

export const pointer = { x: 0, y: 0, inside: false }

const PLAIN_INPUTS = ['range', 'color', 'checkbox', 'radio', 'button', 'file']

const typing = (el: EventTarget | null) => {
  const e = el as HTMLElement
  return (e.tagName === 'INPUT' && !PLAIN_INPUTS.includes((e as HTMLInputElement).type)) || e.tagName === 'TEXTAREA' || e.isContentEditable
}

export function togglePlay() {
  const s = useTimeline.getState()
  s.set({ playing: !s.playing })
}

export function onKey(e: KeyboardEvent) {
  e.stopPropagation()
  const s = useDirector.getState()
  const engine = s.engine
  const key = e.key.toLowerCase()
  if (typing(e.target)) {
    if (document.activeElement === document.body) (e.currentTarget as HTMLElement).focus()
    return
  }
  if (!engine) return
  const mod = e.ctrlKey || e.metaKey
  const handled = () => e.preventDefault()
  const walk = walkDir(e)
  if (walk) { handled(); return walkDown(walk, e) }
  if (mod && key === 'z') { handled(); return e.shiftKey ? s.redo() : s.undo() }
  if (mod && key === 'g') { handled(); return e.shiftKey ? ungroupSelection() : groupSelection() }
  if (mod && e.shiftKey && key === 'd') { handled(); return ungroupSelection() }
  if (mod && key === 'c') return copySelection()
  if (mod && key === 'v') { handled(); return paste(pointer.inside ? engine.pointer.groundPoint(pointer.x, pointer.y) : null) }
  if (mod || e.altKey) return
  if (e.code === 'Space') { handled(); return e.repeat ? undefined : togglePlay() }
  if (key === 'delete' || key === 'backspace') { handled(); return deletePicked() || deleteSelection() }
  if (key === 'escape') return escapePicked() || s.select([])
  if (key === 'v') return s.setMode('translate')
  if (key === 'r') return s.setMode('rotate')
  if (key === 'f') return s.setMode('scale')
  if (key === 'x') return useDirector.setState({ snap: !s.snap })
  if (key === 'c') {
    const cam = s.view === 'director' && s.composition?.cameras.find((c) => s.selected.includes(c.id))
    return cam ? viewToCamera(cam.id) : undefined
  }
  if (key === 't') return showView(engine, 'top')
  if (key === 'y') return showView(engine, 'front')
  if (key === 'h') {
    useDirector.setState({ view: 'director' })
    return showView(engine, 'default')
  }
  if ('wasdqe'.includes(key) && key.length === 1) {
    engine.fast = e.shiftKey
    engine.keys.add(key)
  }
}

export function onKeyUp(e: KeyboardEvent) {
  if (e.code === 'Space' && !typing(e.target)) e.preventDefault()
  walkUp(walkDir({ key: e.key, code: e.code, ctrlKey: false, metaKey: false }))
  const engine = useDirector.getState().engine
  engine?.keys.delete(e.key.toLowerCase())
  if (engine) engine.fast = e.shiftKey
}
