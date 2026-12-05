import { describe, expect, it, vi } from 'vitest'

import { muxMp4 } from '@/director3d/three/mp4'
import { encoderConfig, recordCanvas } from '@/director3d/three/record'

describe('encoderConfig', () => {
  it('asks for the original bitrate, which does not grow with the frame rate', () => {
    expect(encoderConfig(1280, 720, 30)).toMatchObject({ codec: 'avc1.64001f', bitrate: 2778000, framerate: 30 })
    expect(encoderConfig(720, 1280, 60)).toMatchObject({ codec: 'avc1.64001f', bitrate: 2778000, framerate: 60 })
  })

  it('picks the lowest level that holds the frame size', () => {
    expect(encoderConfig(1080, 1080, 30).codec).toBe('avc1.640020')
    expect(encoderConfig(1440, 1080, 30).codec).toBe('avc1.640028')
    expect(encoderConfig(640, 360, 30).codec).toBe('avc1.640016')
  })
})

describe('muxMp4', () => {
  it('tags the video BT.709 with the sRGB transfer and limited range right after its decoder setup', async () => {
    const bytes = new Uint8Array(await muxMp4([{ data: new Uint8Array([1, 2, 3]), key: true }], new Uint8Array([1, 100, 0, 31]), 1280, 720, 30).arrayBuffer())
    const text = String.fromCharCode(...bytes)
    const at = text.indexOf('colr')
    expect(at).toBe(text.indexOf('avcC') + 4 + 4 + 4)
    expect(Array.from(bytes.slice(at - 4, at + 15))).toEqual([0, 0, 0, 19, ...Array.from('colrnclx', (c) => c.charCodeAt(0)), 0, 1, 0, 13, 0, 1, 0])
  })
})

describe('recordCanvas', () => {
  it('sends the frames to the server to encode where the browser has no video encoder', async () => {
    const calls: [string, string, unknown][] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      calls.push([init.method!, url, init.body instanceof Blob ? init.body.type : init.body])
      if (url.endsWith('/comfytv/director3d/encode')) return new Response(JSON.stringify({ id: 'j1' }))
      return url.endsWith('/finish') ? new Response(new Uint8Array([1, 2, 3])) : new Response('{}')
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: () => () => {}, set: () => true }) as never)
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done, type) => done(new Blob(['f'], { type })))
    const seen: number[] = []
    const blob = await recordCanvas({ width: 64, height: 48, fps: 2, duration: 1, render: (time) => { seen.push(time); return document.createElement('canvas') } })
    expect(seen).toEqual([0, 0.5])
    expect(calls).toEqual([
      ['POST', '/api/comfytv/director3d/encode', JSON.stringify({ width: 64, height: 48, fps: 2, bitrate: encoderConfig(64, 48, 2).bitrate })],
      ['POST', '/api/comfytv/director3d/encode/j1/frame', 'image/jpeg'],
      ['POST', '/api/comfytv/director3d/encode/j1/frame', 'image/jpeg'],
      ['POST', '/api/comfytv/director3d/encode/j1/finish', undefined],
    ])
    expect([blob.type, blob.size]).toEqual(['video/mp4', 3])
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
})
