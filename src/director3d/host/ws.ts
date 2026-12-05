import { app } from '@/lib/comfyApp'

export const socketState = (): number =>
  (app as { api?: { socket?: WebSocket | null } }).api?.socket?.readyState ?? WebSocket.CLOSED
