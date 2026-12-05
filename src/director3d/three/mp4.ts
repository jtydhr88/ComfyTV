export type Bytes = Uint8Array<ArrayBuffer>
export interface Sample { data: Bytes; key: boolean }

const TIMESCALE = 90000

type Part = Bytes | number[]

const u8 = (n: number) => [n & 255]
const u16 = (n: number) => [(n >> 8) & 255, n & 255]
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const ascii = (s: string) => Array.from(s, (c) => c.charCodeAt(0))
const zeros = (n: number) => Array.from({ length: n }, () => 0)

function concat(parts: Part[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let at = 0
  for (const p of parts) {
    out.set(p, at)
    at += p.length
  }
  return out
}

function box(type: string, ...parts: Part[]): Bytes {
  const body = concat(parts)
  return concat([u32(body.length + 8), ascii(type), body])
}

const full = (type: string, version: number, flags: number, ...parts: Part[]) => box(type, u8(version), [(flags >> 16) & 255, (flags >> 8) & 255, flags & 255], ...parts)

const COLR = box('colr', ascii('nclx'), u16(1), u16(13), u16(1), u8(0))

const MATRIX =[...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x10000), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)]

function moov(samples: Sample[], avcc: Bytes, width: number, height: number, fps: number, offset: number): Bytes {
  const delta = Math.round(TIMESCALE / fps)
  const duration = delta * samples.length
  const ms = Math.round((duration / TIMESCALE) * 1000)
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []))
  const avc1 = box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(0xffff), box('avcC', avcc), COLR)
  const stbl = box('stbl',
    full('stsd', 0, 0, u32(1), avc1),
    full('stts', 0, 0, u32(1), u32(samples.length), u32(delta)),
    full('stss', 0, 0, u32(keys.length), ...keys.map(u32)),
    full('stsc', 0, 0, u32(1), u32(1), u32(samples.length), u32(1)),
    full('stsz', 0, 0, u32(0), u32(samples.length), ...samples.map((s) => u32(s.data.length))),
    full('stco', 0, 0, u32(1), u32(offset)))
  const minf = box('minf', full('vmhd', 0, 1, zeros(8)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl)
  const mdia = box('mdia',
    full('mdhd', 0, 0, u32(0), u32(0), u32(TIMESCALE), u32(duration), u16(0x55c4), u16(0)),
    full('hdlr', 0, 0, u32(0), ascii('vide'), zeros(12), ascii('VideoHandler'), [0]),
    minf)
  const trak = box('trak', full('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width << 16), u32(height << 16)), mdia)
  return box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(2)), trak)
}

export function muxMp4(samples: Sample[], avcc: Bytes, width: number, height: number, fps: number): Blob {
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'))
  const size = moov(samples, avcc, width, height, fps, 0).length
  const head = moov(samples, avcc, width, height, fps, ftyp.length + size + 8)
  const payload = samples.reduce((n, s) => n + s.data.length, 0)
  return new Blob([ftyp, head, new Uint8Array(u32(payload + 8)), new Uint8Array(ascii('mdat')), ...samples.map((s) => s.data)], { type: 'video/mp4' })
}
