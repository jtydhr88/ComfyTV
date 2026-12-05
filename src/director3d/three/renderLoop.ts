export class RenderLoop {
  private frame = 0
  private last: number | null = null
  private stopped = false

  constructor(
    private tick: (dt: number) => boolean,
    private request: (run: FrameRequestCallback) => number = (run) => requestAnimationFrame(run),
    private cancel: (frame: number) => void = (frame) => cancelAnimationFrame(frame),
  ) {}

  wake = () => {
    if (!this.frame && !this.stopped) this.frame = this.request(this.run)
  }

  private run = (now: number) => {
    this.frame = 0
    const busy = this.tick(this.last === null ? 0 : Math.min((now - this.last) / 1000, 0.1))
    this.last = busy ? now : null
    if (busy) this.wake()
  }

  stop() {
    this.stopped = true
    this.cancel(this.frame)
    this.frame = 0
  }
}

export class WatchedSet<T> extends Set<T> {
  constructor(private added: () => void) {
    super()
  }

  add(value: T) {
    super.add(value)
    this.added()
    return this
  }
}
