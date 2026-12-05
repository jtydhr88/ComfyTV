import { expect, it } from 'vitest'

import { dockHeight, useTimeline } from '@/director3d/timelineState'

it('keeps the dock between 130 px and 68% of the window, starting at 130', () => {
  expect(useTimeline.getState().height).toBe(130)
  expect(dockHeight(80, 1000)).toBe(130)
  expect(dockHeight(400.4, 1000)).toBe(400)
  expect(dockHeight(900, 1000)).toBe(680)
  expect(dockHeight(300, 150)).toBe(130)
})
