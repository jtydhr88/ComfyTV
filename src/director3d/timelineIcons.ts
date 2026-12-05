import { h, type FunctionalComponent } from 'vue'

import { icon } from '@/director3d/host/icons'

export const IconPlay = icon(16, 'M6 4.5v11l9-5.5z')
export const IconPause = icon(16, 'M7 4.5v11M13 4.5v11')
export const IconLoop = icon(16, 'M4 9V8a2.5 2.5 0 012.5-2.5H15M12.5 3l2.5 2.5L12.5 8M16 11v1a2.5 2.5 0 01-2.5 2.5H5M7.5 17L5 14.5 7.5 12')
export const IconPath = icon(14, ['circle', { cx: 10, cy: 10, r: 6.5 }], ['circle', { cx: 10, cy: 10, r: 2 }], 'M16.5 10h1.5')
export const IconLine = icon(16, 'M3.5 10h13')
export const IconRect = icon(16, ['rect', { x: 4, y: 4, width: 12, height: 12, rx: 1.5 }])
export const IconPencil = icon(16, 'M4 16l1-4 8.5-8.5a2.1 2.1 0 013 3L8 15zM12 5l3 3')
export const IconPen = icon(16, 'M10 3l5 6-3.5 7h-3L5 9z', ['circle', { cx: 10, cy: 10, r: 1.3 }], 'M10 3v5.7')
export const IconMove = icon(16, 'M15.5 9a5.5 5.5 0 10-1.6 4.1', 'M15.5 4.5V9H11', ['circle', { cx: 9.5, cy: 10, r: 1.4 }])
export const IconTimeline = icon(20, 'M3.5 6h13M3.5 10h13M3.5 14h13', ['path', { d: 'M7 4.5v3M12.5 8.5v3M9 12.5v3', 'stroke-width': 2 }])
export const IconPrev = icon(10, 'M12.5 5l-5 5 5 5')
export const IconNext = icon(10, 'M7.5 5l5 5-5 5')

export const IconDiamond: FunctionalComponent<{ size?: number; filled?: boolean }> = (p) => h('svg', { width: p.size ?? 12, height: p.size ?? 12, viewBox: '0 0 12 12', 'aria-hidden': 'true' }, [
  h('path', { d: 'M6 1l5 5-5 5-5-5z', fill: p.filled ? 'currentColor' : 'none', stroke: 'currentColor', 'stroke-width': 1.2 }),
])
IconDiamond.props = { size: Number, filled: Boolean }
