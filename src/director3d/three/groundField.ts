export interface GroundField { originX: number; originZ: number; cellSize: number; cols: number; rows: number; heights: Float32Array; mask: Uint8Array }

const MAX_BINS = 8_000_000

const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

export function buildGround(centers: Float32Array, maxCells = 180000, preferred = 0.25): GroundField {
  const n = centers.length / 3
  if (n < 64) throw new Error('too_few_points')
  let [minX, minY, minZ, maxX, maxY, maxZ] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < n; i++) {
    const x = centers[i * 3], y = centers[i * 3 + 1], z = centers[i * 3 + 2]
    if (!Number.isFinite(x + y + z)) continue
    minX = Math.min(minX, x); maxX = Math.max(maxX, x)
    minY = Math.min(minY, y); maxY = Math.max(maxY, y)
    minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z)
  }
  if (!Number.isFinite(minX)) throw new Error('no_valid_points')
  const area = Math.max(1e-6, (maxX - minX) * (maxZ - minZ))
  const d = Math.max(preferred, Math.sqrt(area / maxCells))
  const cols = Math.max(1, Math.ceil((maxX - minX) / d) + 1)
  const rows = Math.max(1, Math.ceil((maxZ - minZ) / d) + 1)
  const cells = cols * rows
  const bins = Math.max(1, Math.min(Math.floor(MAX_BINS / cells), Math.min(96, Math.max(8, Math.round((maxY - minY) / d)))))
  const binH = Math.max(1e-6, (maxY - minY) / bins)
  const counts = new Uint16Array(cells * bins)
  for (let i = 0; i < n; i++) {
    const x = centers[i * 3], y = centers[i * 3 + 1], z = centers[i * 3 + 2]
    if (!Number.isFinite(x + y + z)) continue
    const c = Math.floor((x - minX) / d) + Math.floor((z - minZ) / d) * cols
    const b = Math.min(bins - 1, Math.floor((y - minY) / binH))
    const k = c * bins + b
    if (counts[k] < 65535) counts[k]++
  }
  const heights = new Float32Array(cells)
  const mask = new Uint8Array(cells)
  const lows: number[] = []
  const tops: number[] = []
  const at = (b: number) => minY + (b + 0.5) * binH
  for (let c = 0; c < cells; c++) {
    let top = -1
    let low = -1
    for (let b = bins - 1; b >= 0; b--) if (counts[c * bins + b] >= 2) { if (top < 0) top = b; low = b }
    if (top < 0) continue
    let b = top
    while (b >= 0 && counts[c * bins + b] >= 2) b--
    while (b >= 0 && counts[c * bins + b] < 2) b--
    heights[c] = at(b >= 0 ? b : low)
    mask[c] = 1
    lows.push(at(low))
    tops.push(at(top))
  }
  if (!lows.length) throw new Error('no_valid_points')
  const low = median(lows)
  const limit = low + 0.4 * Math.max(median(tops) - low, 2 * binH)
  for (let c = 0; c < cells; c++) if (mask[c] && heights[c] > limit) mask[c] = 0
  const near = (c: number, ring: number, fn: (j: number, dist: number) => void) => {
    const cx = c % cols, cz = Math.floor(c / cols)
    for (let dz = -ring; dz <= ring; dz++) for (let dx = -ring; dx <= ring; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue
      const x = cx + dx, z = cz + dz
      if (x >= 0 && z >= 0 && x < cols && z < rows) fn(x + z * cols, Math.hypot(dx, dz))
    }
  }
  const observed = mask.slice()
  for (let c = 0; c < cells; c++) {
    if (!observed[c]) continue
    const around: number[] = []
    near(c, 1, (j) => { if (observed[j]) around.push(heights[j]) })
    if (around.length >= 4) {
      const m = median(around)
      if (Math.abs(heights[c] - m) > 2.5) heights[c] = m
    }
  }
  const global = median([...heights].filter((_, c) => observed[c]))
  for (let c = 0; c < cells; c++) {
    if (observed[c]) continue
    let sum = 0
    let weight = 0
    for (let ring = 1; ring <= 14 && !weight; ring++) {
      near(c, ring, (j, dist) => {
        if (!observed[j]) return
        sum += heights[j] / (dist * dist)
        weight += 1 / (dist * dist)
      })
    }
    heights[c] = weight ? sum / weight : global
    mask[c] = 2
  }
  for (let pass = 0; pass < 2; pass++) {
    const src = heights.slice()
    for (let c = 0; c < cells; c++) {
      if (mask[c] !== 2) continue
      let sum = 0
      let k = 0
      near(c, 1, (j) => { sum += src[j]; k++ })
      if (k) heights[c] = 0.45 * src[c] + 0.55 * (sum / k)
    }
  }
  return { originX: minX, originZ: minZ, cellSize: d, cols, rows, heights, mask }
}

export function groundHeight(f: GroundField, x: number, z: number): number {
  const gx = Math.min(f.cols - 1, Math.max(0, (x - f.originX) / f.cellSize - 0.5))
  const gz = Math.min(f.rows - 1, Math.max(0, (z - f.originZ) / f.cellSize - 0.5))
  const x0 = Math.floor(gx), z0 = Math.floor(gz)
  const x1 = Math.min(f.cols - 1, x0 + 1), z1 = Math.min(f.rows - 1, z0 + 1)
  const tx = gx - x0, tz = gz - z0
  const h = (cx: number, cz: number) => f.heights[cx + cz * f.cols]
  return (h(x0, z0) * (1 - tx) + h(x1, z0) * tx) * (1 - tz) + (h(x0, z1) * (1 - tx) + h(x1, z1) * tx) * tz
}
