import { h, type FunctionalComponent, type VNode } from 'vue'

export type Shape = string | [string, Record<string, string | number>]
export type Icon = FunctionalComponent<{ size?: number }>

const shape = (s: Shape) => (typeof s === 'string' ? h('path', { d: s }) : h(s[0], s[1]))

export const stroke = (size: number, children: VNode[]) => h('svg', {
  width: size, height: size, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor',
  'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
}, children)

export function icon(size: number, ...shapes: Shape[]): Icon {
  const made: Icon = (p) => stroke(p.size ?? size, shapes.map(shape))
  made.props = ['size']
  return made
}

export const IconClose = icon(18, 'M5 5l10 10M15 5L5 15')
export const IconChevron = icon(12, 'M6 8l4 4 4-4')
export const IconChevronRight = icon(12, 'M8 6l4 4-4 4')
export const IconImage = icon(18, ['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2.5 }], 'M3.5 14l4-4.5 3.5 3.5 2-2 3.5 3.5', ['circle', { cx: 13, cy: 7.5, r: 1.2 }])
export const IconVideo = icon(18, ['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2.5 }], 'M8.5 7.5v5l4-2.5z')
export const IconUpload = icon(18, 'M10 13V3.5M6 7.5l4-4 4 4M4 13.5v1.5a1.5 1.5 0 001.5 1.5h9a1.5 1.5 0 001.5-1.5v-1.5')
export const IconSpark = icon(16, 'M10 2.5l1.6 4.4 4.4 1.6-4.4 1.6L10 14.5l-1.6-4.4L4 8.5l4.4-1.6zM15.5 13.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z')
export const IconEye = icon(16, 'M2.5 10s2.8-5 7.5-5 7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5z', ['circle', { cx: 10, cy: 10, r: 2.2 }])
export const IconEyeOff = icon(16, 'M3 3l14 14M8.2 5.3A7.8 7.8 0 0110 5c4.7 0 7.5 5 7.5 5a12 12 0 01-2.3 2.9M12 14.7a7 7 0 01-2 .3c-4.7 0-7.5-5-7.5-5a12.4 12.4 0 012.9-3.3')
export const IconTrash = icon(16, 'M4 6h12M8 6V4h4v2M5.5 6l.8 10h7.4l.8-10')
export const IconPanel = icon(16, ['rect', { x: 3, y: 3.5, width: 14, height: 13, rx: 2 }], 'M8 3.5v13')
export const IconHistory = icon(18, 'M3.5 10a6.5 6.5 0 102-4.7M3.5 3.5v3h3', 'M10 6.5V10l2.5 1.5')
export const IconCheck = icon(14, 'M4.5 10.5l3.5 3.5 7.5-8')
export const IconLayers = icon(18, 'M10 3l7 3.8-7 3.8-7-3.8zM3 10.2l7 3.8 7-3.8M3 13.6l7 3.8 7-3.8')
export const IconCopy = icon(16, ['rect', { x: 7, y: 7, width: 9.5, height: 9.5, rx: 2 }], 'M13 7V5a1.5 1.5 0 00-1.5-1.5h-6A1.5 1.5 0 004 5v6.5A1.5 1.5 0 005.5 13H7')
export const IconDirector3d = icon(18, 'M10 10.5V3.5M10 10.5l-6 3.5M10 10.5l6 3.5', ['circle', { cx: 10, cy: 10.5, r: 1.6 }], 'M8 5.2l2-1.7 2 1.7M4.2 11.6l-.2 2.4 2.4.6M15.8 11.6l.2 2.4-2.4.6')
export const IconSearch = icon(16, ['circle', { cx: 9, cy: 9, r: 5.5 }], 'M13 13l3.5 3.5')
export const IconRotate = icon(16, 'M15.5 10a5.5 5.5 0 11-1.6-3.9M15.5 3.5v3h-3')
export const IconAspect = icon(18, ['rect', { x: 3, y: 3, width: 14, height: 14, rx: 2 }], 'M3 11h6v6')
export const IconCube = icon(16, 'M10 2.5l6.5 3.7v7.6L10 17.5l-6.5-3.7V6.2z', 'M3.5 6.2L10 10l6.5-3.8M10 10v7.5')
export const IconShot = icon(18, 'M3 7.5a1.5 1.5 0 011.5-1.5h2l1.3-2h4.4l1.3 2h2A1.5 1.5 0 0117 7.5v7a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 14.5z', ['circle', { cx: 10, cy: 10.5, r: 2.8 }])
export const IconHelp = icon(18, ['circle', { cx: 10, cy: 10, r: 7 }], 'M8 8a2 2 0 113 1.7c-.6.4-1 .8-1 1.6M10 13.8v.2')
export const IconGrid = icon(16, ['rect', { x: 3, y: 3, width: 14, height: 14, rx: 2 }], 'M7.7 3v14M12.3 3v14M3 7.7h14M3 12.3h14')
export const IconUngroup = icon(18, ['rect', { x: 2.5, y: 2.5, width: 8, height: 8, rx: 1.5, 'stroke-dasharray': '2 2' }], ['rect', { x: 9.5, y: 9.5, width: 8, height: 8, rx: 1.5 }])
export const IconPlus = icon(18, 'M10 4v12M4 10h12')
export const IconCircle = icon(18, ['circle', { cx: 10, cy: 10, r: 6.5 }])
export const IconArrowUp = icon(18, 'M10 16V4M5 9l5-5 5 5')
export const IconStop: Icon = (p) => h('svg', { width: p.size ?? 14, height: p.size ?? 14, viewBox: '0 0 20 20', 'aria-hidden': 'true' }, [h('rect', { x: 5, y: 5, width: 10, height: 10, rx: 2, fill: 'currentColor' })])
IconStop.props = ['size']
