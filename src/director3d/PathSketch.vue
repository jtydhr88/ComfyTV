<template>
  <div class="d3t-draw-hint">{{ t(drawing.tool === 'pen' ? 'd3t.penHint' : 'd3t.pencilHint') }}</div>
</template>

<script setup lang="ts">
import { useEventListener } from '@vueuse/core'
import * as THREE from 'three'
import { watch } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { DirectorEngine } from '@/director3d/engine'
import type { BezierPoint, Composition, Vec3 } from '@/director3d/model'
import { attachPath } from '@/director3d/pathBind'
import { autoHandles, drawStart, dropRepeats, leadOut, smoothStroke } from '@/director3d/pathDraft'
import { clearMeshes, dot, lineOf } from '@/director3d/pathMeshes'
import { MAX_PENCIL_POINTS, makePath, polyline } from '@/director3d/paths'
import { pickPathOf } from '@/director3d/picked'
import { useTimeline } from '@/director3d/timelineState'

type Drawing = { targetId: string; tool: 'pencil' | 'pen' }

const props = defineProps<{ engine: DirectorEngine; drawing: Drawing; composition: Composition; commit: (next: Composition) => void }>()

const FINISH = ['Enter', 'Escape']
const UNDO = ['Backspace', 'Delete']

let sketch: ReturnType<typeof start> | null = null

function start(engine: DirectorEngine, drawing: Drawing) {
  const canvas = engine.canvas
  const preview = new THREE.Group()
  engine.root.add(preview)
  engine.gizmo.controls.enabled = false
  const pencil = drawing.tool === 'pencil'
  const from = drawStart(props.composition, drawing.targetId, useTimeline.getState().time)
  const lead = (points: BezierPoint[]) => (from ? leadOut(points, from.forward) : points)
  const anchors: BezierPoint[] = from && !pencil ? [{ anchor: from.position }] : []
  const stroke: Vec3[] = from && pencil ? [from.position] : []
  let release = () => {}
  const redraw = () => {
    clearMeshes(preview)
    const pts = pencil ? stroke : polyline(makePath(lead(autoHandles(anchors)), 0, 1, '', 'preview'))
    if (pts.length > 1) preview.add(lineOf(pts))
    for (const p of pencil ? stroke.slice(0, 1) : anchors.map((a) => a.anchor)) preview.add(dot(p, 0.07, '#ffffff'))
    engine.invalidate()
  }
  redraw()
  const finish = () => {
    release()
    const points = lead(pencil ? smoothStroke(stroke) : autoHandles(dropRepeats(anchors)))
    useTimeline.getState().set({ drawing: null })
    if (points.length < 2) return
    props.commit(attachPath(props.composition, drawing.targetId, null, points, t('d3t.mainCamera'), t('d3t.pathNumbered', t('d3t.drawnPath'), 1)))
    pickPathOf(drawing.targetId)
  }
  const down = (e: PointerEvent) => {
    if (e.button !== 0) return
    const g = engine.pointer.groundPoint(e.clientX, e.clientY)
    if (!g) return
    e.stopImmediatePropagation()
    e.preventDefault()
    engine.controls.enabled = false
    canvas.setPointerCapture(e.pointerId)
    if (pencil) stroke.push(g)
    else anchors.push({ anchor: g })
    redraw()
    const move = (ev: PointerEvent) => {
      const p = engine.pointer.groundPoint(ev.clientX, ev.clientY)
      if (!p) return
      if (pencil) {
        const last = stroke[stroke.length - 1]
        if (stroke.length < MAX_PENCIL_POINTS && (!last || Math.hypot(p.x - last.x, p.z - last.z) >= 0.08)) stroke.push(p)
      } else {
        const a = anchors[anchors.length - 1]
        anchors[anchors.length - 1] = { ...a, out: p, in: { x: 2 * a.anchor.x - p.x, y: p.y, z: 2 * a.anchor.z - p.z }, handleMode: 'symmetric' }
      }
      redraw()
    }
    const up = () => {
      release()
      if (pencil) finish()
    }
    release = () => {
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      engine.controls.enabled = true
      release = () => {}
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
  }
  const dbl = (e: MouseEvent) => {
    e.stopImmediatePropagation()
    finish()
  }
  const key = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return
    if (FINISH.includes(e.key)) finish()
    else if (UNDO.includes(e.key)) {
      if (pencil) stroke.pop()
      else anchors.pop()
      redraw()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }
  const stop = () => {
    release()
    engine.root.remove(preview)
    clearMeshes(preview)
    engine.invalidate()
    engine.controls.enabled = true
    engine.gizmo.controls.enabled = true
  }
  return { down, dbl, key, stop }
}

watch(() => [props.engine, props.drawing] as const, ([engine, drawing], _, onCleanup) => {
  const made = start(engine, drawing)
  sketch = made
  onCleanup(() => {
    made.stop()
    if (sketch === made) sketch = null
  })
}, { immediate: true })

useEventListener(() => props.engine.canvas, 'pointerdown', (e: PointerEvent) => sketch?.down(e), true)
useEventListener(() => props.engine.canvas, 'dblclick', (e: MouseEvent) => sketch?.dbl(e), true)
useEventListener(document, 'keydown', (e: KeyboardEvent) => sketch?.key(e), true)
</script>
