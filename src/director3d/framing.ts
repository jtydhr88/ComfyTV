export interface Rect { x: number; y: number; width: number; height: number }

const D2R = Math.PI / 180

export function frameIn(w: number, h: number, ratio: number | null): Rect | null {
  if (!ratio || !w || !h) return null
  const most = Math.max(1, h - 224)
  const width = Math.min(Math.max(1, w - 96), most * ratio)
  const height = width / ratio
  return { x: (w - width) / 2, y: (h - height) / 2, width, height }
}

export const partFov = (fov: number, part: number, whole: number) => (2 * Math.atan(Math.tan((fov * D2R) / 2) * (part / whole))) / D2R

export function shotFov(fov: number, ratio: number | null, w: number, h: number): number {
  const frame = frameIn(w, h, ratio)
  return frame ? partFov(fov, frame.height, h) : fov
}
