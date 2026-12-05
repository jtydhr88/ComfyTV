import { describe, expect, it } from 'vitest'

import { clampScale, scaleRange, wheelAction } from '@/director3d/timelineInput'

const wheel = (deltaX: number, deltaY: number, mods: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean } = {}) =>
  ({ deltaX, deltaY, ctrlKey: false, metaKey: false, shiftKey: false, ...mods })

describe('wheelAction', () => {
  it('zooms with Ctrl or Cmd between the whole timeline fitting and eight times that', () => {
    const range = scaleRange(50)
    expect(range).toEqual([50, 400])
    expect((wheelAction(wheel(0, -100, { ctrlKey: true }), 200, range, true) as { scale: number }).scale).toBeCloseTo(230)
    expect((wheelAction(wheel(0, 100, { metaKey: true }), 230, range, true) as { scale: number }).scale).toBeCloseTo(200)
    expect(wheelAction(wheel(0, 100, { ctrlKey: true }), 50, range, true)).toEqual({ scale: 50 })
    expect(wheelAction(wheel(0, -100, { ctrlKey: true }), 400, range, true)).toEqual({ scale: 400 })
    expect([clampScale(220, [300, 900]), clampScale(220, [50, 400])]).toEqual([300, 220])
  })

  it('pans on a sideways wheel, on Shift, and on a vertical wheel when the rows do not scroll', () => {
    const range = scaleRange(50)
    expect(wheelAction(wheel(40, 10), 100, range, true)).toEqual({ pan: 40 })
    expect(wheelAction(wheel(0, 30, { shiftKey: true }), 100, range, true)).toEqual({ pan: 30 })
    expect(wheelAction(wheel(0, 30), 100, range, false)).toEqual({ pan: 30 })
    expect(wheelAction(wheel(0, 30), 100, range, true)).toBeNull()
  })
})
