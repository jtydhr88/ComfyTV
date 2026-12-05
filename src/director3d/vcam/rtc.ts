export type Signal = { type: 'offer' | 'answer'; sdp?: string } | { candidate: RTCIceCandidateInit }

const FPS = 30
const MAX_BITRATE = 6_000_000

function withLanHost(c: RTCIceCandidateInit, lanIp: string): RTCIceCandidateInit | null {
  const parts = (c.candidate ?? '').split(' ')
  if (!lanIp || !parts[4]?.endsWith('.local')) return null
  parts[0] = `${parts[0]}L`
  parts[4] = lanIp
  return { ...c, candidate: parts.join(' ') }
}

export class VcamPublisher {
  private peer = new RTCPeerConnection({ iceServers: [] })
  private stream: MediaStream

  constructor(canvas: HTMLCanvasElement, private lanIp: string, private send: (s: Signal) => void) {
    this.stream = canvas.captureStream(FPS)
    const track = this.stream.getVideoTracks()[0]
    track.contentHint = 'motion'
    this.peer.addTransceiver(track, {
      direction: 'sendonly',
      streams: [this.stream],
      sendEncodings: [{ maxBitrate: MAX_BITRATE, maxFramerate: FPS, scaleResolutionDownBy: Math.max(1, canvas.height / 1080) }],
    })
    this.peer.onicecandidate = (e) => {
      if (!e.candidate) return
      const c = e.candidate.toJSON()
      this.send({ candidate: c })
      const lan = withLanHost(c, this.lanIp)
      if (lan) this.send({ candidate: lan })
    }
  }

  async start() {
    const offer = await this.peer.createOffer()
    await this.peer.setLocalDescription(offer)
    this.send({ type: 'offer', sdp: offer.sdp })
  }

  async signal(s: Signal) {
    if ('candidate' in s) await this.peer.addIceCandidate(s.candidate).catch(() => {})
    else if (s.type === 'answer') await this.peer.setRemoteDescription(s)
  }

  close() {
    this.stream.getTracks().forEach((tr) => tr.stop())
    this.peer.close()
  }
}

export class VcamSubscriber {
  private peer: RTCPeerConnection | null = null
  private pending: RTCIceCandidateInit[] = []

  constructor(private send: (s: Signal) => void, private onStream: (s: MediaStream) => void) {}

  async signal(s: Signal) {
    if ('candidate' in s) {
      if (this.peer?.remoteDescription) await this.peer.addIceCandidate(s.candidate).catch(() => {})
      else this.pending.push(s.candidate)
      return
    }
    if (s.type !== 'offer') return
    this.close()
    const peer = new RTCPeerConnection({ iceServers: [] })
    this.peer = peer
    peer.ontrack = (e) => { if (e.streams[0]) this.onStream(e.streams[0]) }
    peer.onicecandidate = (e) => { if (e.candidate) this.send({ candidate: e.candidate.toJSON() }) }
    await peer.setRemoteDescription(s)
    for (const c of this.pending.splice(0)) await peer.addIceCandidate(c).catch(() => {})
    const answer = await peer.createAnswer()
    await peer.setLocalDescription(answer)
    this.send({ type: 'answer', sdp: answer.sdp })
  }

  close() {
    this.peer?.close()
    this.peer = null
  }
}
