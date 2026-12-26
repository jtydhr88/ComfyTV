import { useTimeoutFn } from '@vueuse/core'

const CLOSE_UNAUTHORIZED = 4001
const CLOSE_REPLACED = 4002
const RETRY_BASE_MS = 500
const RETRY_MAX_MS = 8000

export type SocketStatus = 'connecting' | 'open' | 'closed' | 'rejected'
export type VcamMessage = { type: string } & Record<string, any>

export function randomId(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => chars[b % chars.length]).join('')
}

export class VcamSocket {
  private ws: WebSocket | null = null
  private retry = 0
  private cancelRetry: (() => void) | null = null
  private stopped = false

  constructor(
    private role: 'desktop' | 'phone',
    private session: string,
    private token: string,
    private on: { message: (m: VcamMessage) => void; status: (s: SocketStatus) => void },
  ) {}

  connect() {
    this.stopped = false
    this.open()
  }

  send(message: VcamMessage) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message))
  }

  close() {
    this.stopped = true
    this.cancelRetry?.()
    this.ws?.close(1000)
    this.ws = null
    this.on.status('closed')
  }

  private open() {
    const url = new URL('/api/comfytv/director3d/vcam/ws', location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    url.search = new URLSearchParams({ role: this.role, session: this.session, token: this.token }).toString()
    const ws = new WebSocket(url)
    this.ws = ws
    this.on.status('connecting')
    ws.onopen = () => {
      this.retry = 0
      this.on.status('open')
    }
    ws.onmessage = (e) => {
      let msg: VcamMessage
      try { msg = JSON.parse(String(e.data)) } catch { return }
      if (msg && typeof msg.type === 'string') this.on.message(msg)
    }
    ws.onclose = (e) => {
      if (this.ws !== ws) return
      this.ws = null
      if (e.code === CLOSE_UNAUTHORIZED || e.code === CLOSE_REPLACED) return this.on.status('rejected')
      this.on.status('closed')
      if (!this.stopped) this.cancelRetry = useTimeoutFn(() => this.open(), Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** this.retry++)).stop
    }
  }
}
