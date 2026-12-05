export const snap = (v: number, step: number, min = step) => Math.max(min, Math.round(v / step) * step)

export const fitArea = (aspect: number, area: number, step: number): [number, number] => [snap(Math.sqrt(area * aspect), step), snap(Math.sqrt(area / aspect), step)]
