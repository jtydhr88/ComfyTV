import { ref, type Ref } from 'vue'
import { makeNoiseBuffer, playDrum, playTone } from '@/composables/stages/midiSynth'
import type { useMidiEditor } from '@/composables/stages/useMidiEditor'

export function useMidiPlayback(
  roll: ReturnType<typeof useMidiEditor>,
  isDrumChannel: Ref<boolean>,
  mutedCh: Ref<Set<number>>,
  scrollEl: Ref<HTMLElement | null>,
) {
  let audioCtx: AudioContext | null = null
  let noiseBuf: AudioBuffer | null = null

  function noise(): AudioBuffer {
    noiseBuf ??= makeNoiseBuffer(audioCtx!)
    return noiseBuf
  }

  function drumHit(midi: number, when: number, dest: AudioNode, vel = 100): void {
    playDrum(audioCtx!, dest, midi, when, vel / 100, noise())
  }

  function beep(midi: number): void {
    try {
      audioCtx = audioCtx ?? new AudioContext()
      const now = audioCtx.currentTime
      if (isDrumChannel.value) {
        drumHit(midi, now + 0.01, audioCtx.destination)
        return
      }
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = 440 * Math.pow(2, (midi - 69) / 12)
      gain.gain.setValueAtTime(0.12, now)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
      osc.connect(gain).connect(audioCtx.destination)
      osc.start(now)
      osc.stop(now + 0.25)
    } catch {}
  }

  const playing = ref(false)
  const playSec = ref(0)
  let playMaster: GainNode | null = null
  let playStartTime = 0
  let playRaf = 0
  let playEndSec = 0
  let schedTimer: ReturnType<typeof setInterval> | null = null
  let schedQueue: Array<{ start: number; dur: number; midi: number; vel: number; ch: number; wave: OscillatorType }> = []
  let schedIdx = 0

  const CH_WAVES: OscillatorType[] = ['triangle', 'square', 'sawtooth', 'sine']

  function stopPlayback(): void {
    playing.value = false
    cancelAnimationFrame(playRaf)
    if (schedTimer) clearInterval(schedTimer)
    schedTimer = null
    schedQueue = []
    schedIdx = 0
    if (playMaster) {
      try {
        playMaster.disconnect()
      } catch {}
      playMaster = null
    }
  }

  function scheduleAhead(): void {
    if (!audioCtx || !playMaster) return
    const horizon = audioCtx.currentTime - playStartTime + 2.5
    while (schedIdx < schedQueue.length
      && schedQueue[schedIdx].start <= horizon) {
      const n = schedQueue[schedIdx++]
      if (mutedCh.value.has(n.ch)) continue
      const on = playStartTime + n.start
      if (n.ch === 9) {
        drumHit(n.midi, on, playMaster, n.vel)
        continue
      }
      const off = on + Math.max(0.05, n.dur)
      const amp = 0.125 * (n.vel / 100)
      playTone(audioCtx, playMaster, n.midi, on, off, amp, n.wave)
    }
  }

  function playTick(): void {
    if (!playing.value || !audioCtx) return
    playSec.value = Math.max(0, audioCtx.currentTime - playStartTime)
    const x = roll.secToX(playSec.value)
    const scroller = scrollEl.value
    if (scroller && (x < scroller.scrollLeft
      || x > scroller.scrollLeft + scroller.clientWidth - 48)) {
      scroller.scrollLeft = Math.max(0, x - 48)
    }
    if (playSec.value > playEndSec + 1) {
      stopPlayback()
      return
    }
    playRaf = requestAnimationFrame(playTick)
  }

  function togglePlay(): void {
    if (playing.value) {
      stopPlayback()
      return
    }
    try {
      audioCtx = audioCtx ?? new AudioContext()
    } catch {
      return
    }
    playEndSec = 0
    schedQueue = []
    roll.channels.forEach((c, i) => {
      const wave = CH_WAVES[i % CH_WAVES.length]
      for (const n of c.notes) {
        playEndSec = Math.max(playEndSec, n.start + n.dur)
        schedQueue.push({
          start: n.start, dur: n.dur, midi: n.midi, vel: n.vel,
          ch: c.ch, wave,
        })
      }
    })
    if (!schedQueue.length) return
    schedQueue.sort((a, b) => a.start - b.start)
    schedIdx = 0
    playMaster = audioCtx.createGain()
    playMaster.gain.value = 0.9
    playMaster.connect(audioCtx.destination)
    playStartTime = audioCtx.currentTime + 0.08
    playSec.value = 0
    playing.value = true
    scheduleAhead()
    schedTimer = setInterval(scheduleAhead, 400)
    playRaf = requestAnimationFrame(playTick)
  }

  function dispose(): void {
    stopPlayback()
    try {
      void audioCtx?.close()
    } catch {}
  }

  return { playing, playSec, beep, togglePlay, dispose }
}
