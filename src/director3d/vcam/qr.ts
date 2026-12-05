const ECC_PER_BLOCK = [
  [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
]
const BLOCKS = [
  [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
]
const LEVELS = [0, 1, 2, 3]
const FORMAT_BITS = [1, 0, 3, 2]
const MAX_VERSION = 40

function rawModules(version: number): number {
  let n = (16 * version + 128) * version + 64
  if (version >= 2) {
    const align = Math.floor(version / 7) + 2
    n -= (25 * align - 10) * align - 55
    if (version >= 7) n -= 36
  }
  return n
}

const dataCodewords = (version: number, level: number) => Math.floor(rawModules(version) / 8) - ECC_PER_BLOCK[level][version - 1] * BLOCKS[level][version - 1]

function multiply(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d)
    z ^= ((y >>> i) & 1) * x
  }
  return z
}

function divisor(degree: number): number[] {
  const out = Array<number>(degree).fill(0)
  out[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      out[j] = multiply(out[j], root)
      if (j + 1 < degree) out[j] ^= out[j + 1]
    }
    root = multiply(root, 2)
  }
  return out
}

function remainder(data: number[], div: number[]): number[] {
  const out = div.map(() => 0)
  for (const b of data) {
    const factor = b ^ out.shift()!
    out.push(0)
    div.forEach((coef, i) => { out[i] ^= multiply(coef, factor) })
  }
  return out
}

function interleave(data: number[], version: number, level: number): number[] {
  const blocks = BLOCKS[level][version - 1]
  const ecc = ECC_PER_BLOCK[level][version - 1]
  const raw = Math.floor(rawModules(version) / 8)
  const short = blocks - (raw % blocks)
  const shortLen = Math.floor(raw / blocks)
  const div = divisor(ecc)
  const parts: number[][] = []
  for (let i = 0, k = 0; i < blocks; i++) {
    const body = data.slice(k, k + shortLen - ecc + (i < short ? 0 : 1))
    k += body.length
    const tail = remainder(body, div)
    if (i < short) body.push(0)
    parts.push(body.concat(tail))
  }
  const out: number[] = []
  for (let i = 0; i < parts[0].length; i++) {
    parts.forEach((part, j) => {
      if (i !== shortLen - ecc || j >= short) out.push(part[i])
    })
  }
  return out
}

function alignment(version: number, size: number): number[] {
  if (version === 1) return []
  const count = Math.floor(version / 7) + 2
  const step = Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2
  const out = [6]
  for (let pos = size - 7; out.length < count; pos -= step) out.splice(1, 0, pos)
  return out
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

function finderPatterns(history: number[]): number {
  const n = history[1]
  const core = n > 0 && history[2] === n && history[3] === n * 3 && history[4] === n && history[5] === n
  return (core && history[0] >= n * 4 && history[6] >= n ? 1 : 0) + (core && history[6] >= n * 4 && history[0] >= n ? 1 : 0)
}

function linePenalty(line: boolean[]): number {
  const size = line.length
  const history = [0, 0, 0, 0, 0, 0, 0]
  const add = (n: number) => {
    const run = history[0] === 0 ? n + size : n
    history.pop()
    history.unshift(run)
  }
  let result = 0
  let color = false
  let run = 0
  for (const cell of line) {
    if (cell === color) {
      run++
      if (run === 5) result += 3
      else if (run > 5) result++
      continue
    }
    add(run)
    if (!color) result += finderPatterns(history) * 40
    color = cell
    run = 1
  }
  if (color) {
    add(run)
    run = 0
  }
  add(run + size)
  return result + finderPatterns(history) * 40
}

class Grid {
  readonly modules: boolean[][]
  readonly fixed: boolean[][]

  constructor(readonly version: number, readonly level: number, readonly size = version * 4 + 17) {
    this.modules = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
    this.fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false))
    for (let i = 0; i < size; i++) {
      this.set(6, i, i % 2 === 0)
      this.set(i, 6, i % 2 === 0)
    }
    for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) this.finder(x, y)
    const at = alignment(version, size)
    at.forEach((x, i) => at.forEach((y, j) => {
      if (!((i === 0 && j === 0) || (i === 0 && j === at.length - 1) || (i === at.length - 1 && j === 0))) this.align(x, y)
    }))
    this.format(0)
    this.versionInfo()
  }

  set(x: number, y: number, dark: boolean) {
    this.modules[y][x] = dark
    this.fixed[y][x] = true
  }

  finder(cx: number, cy: number) {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy))
        const [x, y] = [cx + dx, cy + dy]
        if (x >= 0 && x < this.size && y >= 0 && y < this.size) this.set(x, y, dist !== 2 && dist !== 4)
      }
    }
  }

  align(cx: number, cy: number) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) this.set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1)
  }

  format(mask: number) {
    const data = (FORMAT_BITS[this.level] << 3) | mask
    let rem = data
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const bits = ((data << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((bits >>> i) & 1) !== 0
    for (let i = 0; i <= 5; i++) this.set(8, i, bit(i))
    this.set(8, 7, bit(6))
    this.set(8, 8, bit(7))
    this.set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) this.set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) this.set(this.size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) this.set(8, this.size - 15 + i, bit(i))
    this.set(8, this.size - 8, true)
  }

  versionInfo() {
    if (this.version < 7) return
    let rem = this.version
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const bits = (this.version << 12) | rem
    for (let i = 0; i < 18; i++) {
      const dark = ((bits >>> i) & 1) !== 0
      const a = this.size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      this.set(a, b, dark)
      this.set(b, a, dark)
    }
  }

  place(codewords: number[]) {
    let i = 0
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j
          const up = ((right + 1) & 2) === 0
          const y = up ? this.size - 1 - vert : vert
          if (this.fixed[y][x] || i >= codewords.length * 8) continue
          this.modules[y][x] = ((codewords[i >>> 3] >>> (7 - (i & 7))) & 1) !== 0
          i++
        }
      }
    }
  }

  mask(index: number) {
    for (let y = 0; y < this.size; y++) for (let x = 0; x < this.size; x++) if (!this.fixed[y][x] && MASKS[index](x, y)) this.modules[y][x] = !this.modules[y][x]
  }

  penalty(): number {
    const { size, modules } = this
    let result = 0
    for (const row of modules) result += linePenalty(row)
    for (let x = 0; x < size; x++) result += linePenalty(modules.map((row) => row[x]))
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x]
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) result += 3
      }
    }
    const dark = modules.reduce((sum, row) => sum + row.filter(Boolean).length, 0)
    const total = size * size
    return result + (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10
  }
}

export function qrMatrix(text: string): boolean[][] {
  const bytes = [...new TextEncoder().encode(text)]
  const used = (version: number) => 4 + (version < 10 ? 8 : 16) + bytes.length * 8
  let version = 1
  while (version <= MAX_VERSION && used(version) > dataCodewords(version, 0) * 8) version++
  if (version > MAX_VERSION) throw new Error('the text is too long for a QR code')
  const level = LEVELS.filter((l) => used(version) <= dataCodewords(version, l) * 8).at(-1)!
  const bits: number[] = []
  const push = (value: number, length: number) => { for (let i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1) }
  push(4, 4)
  push(bytes.length, version < 10 ? 8 : 16)
  for (const b of bytes) push(b, 8)
  const capacity = dataCodewords(version, level) * 8
  push(0, Math.min(4, capacity - bits.length))
  push(0, (8 - (bits.length % 8)) % 8)
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) push(pad, 8)
  const data = Array.from({ length: bits.length / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((v, b) => (v << 1) | b, 0))
  const grid = new Grid(version, level)
  grid.place(interleave(data, version, level))
  let best = 0
  let low = Infinity
  for (let i = 0; i < MASKS.length; i++) {
    grid.mask(i)
    grid.format(i)
    const score = grid.penalty()
    if (score < low) [best, low] = [i, score]
    grid.mask(i)
  }
  grid.mask(best)
  grid.format(best)
  return grid.modules
}

export function qrPath(modules: boolean[][]): string {
  const ops: string[] = []
  modules.forEach((row, y) => {
    let start: number | null = null
    row.forEach((cell, x) => {
      if (!cell && start !== null) {
        ops.push(`M${start} ${y}h${x - start}v1H${start}z`)
        start = null
        return
      }
      if (x === row.length - 1) {
        if (!cell) return
        ops.push(start === null ? `M${x},${y} h1v1H${x}z` : `M${start},${y} h${x + 1 - start}v1H${start}z`)
        return
      }
      if (cell && start === null) start = x
    })
  })
  return ops.join('')
}
