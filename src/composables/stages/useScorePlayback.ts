import { ref, type Ref } from 'vue'
import { makeNoiseBuffer, playDrum, playTone } from '@/composables/stages/midiSynth'
import type { usePianoRoll } from '@/composables/stages/usePianoRoll'

export function useScorePlayback(
  roll: ReturnType<typeof usePianoRoll>,
  isPercPart: Ref<boolean>,
  scrollEl: Ref<HTMLElement | null>,
) {
  let audioCtx: AudioContext | null = null
  let noiseBuf: AudioBuffer | null = null

  function noise(): AudioBuffer {
    noiseBuf ??= makeNoiseBuffer(audioCtx!)
    return noiseBuf
  }

  function drumHit(midi: number, when: number, dest: AudioNode, vel = 0.8): void {
    playDrum(audioCtx!, dest, midi, when, vel / 0.8, noise())
  }

  function beep(midi: number): void {
    try {
      audioCtx = audioCtx ?? new AudioContext()
      const now = audioCtx.currentTime
      if (isPercPart.value) {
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
  const playBeat = ref(0)
  let playMaster: GainNode | null = null
  let playStartTime = 0
  let playRaf = 0
  let playEndBeat = 0

  const PART_WAVES: OscillatorType[] = ['triangle', 'square', 'sawtooth', 'sine']

  function stopPlayback(): void {
    playing.value = false
    cancelAnimationFrame(playRaf)
    if (playMaster) {
      try {
        playMaster.disconnect()
      } catch {}
      playMaster = null
    }
  }

  function playTick(): void {
    if (!playing.value || !audioCtx) return
    const beat = (audioCtx.currentTime - playStartTime)
      * roll.tempo.value / 60
    playBeat.value = Math.max(0, beat)
    const x = roll.beatToX(playBeat.value)
    const scroller = scrollEl.value
    if (scroller && (x < scroller.scrollLeft
      || x > scroller.scrollLeft + scroller.clientWidth - 48)) {
      scroller.scrollLeft = Math.max(0, x - 48)
    }
    if (beat > playEndBeat + 1) {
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
    const secPerBeat = 60 / roll.tempo.value
    playEndBeat = 0
    playMaster = audioCtx.createGain()
    playMaster.gain.value = 0.9
    playMaster.connect(audioCtx.destination)
    const t0 = audioCtx.currentTime + 0.08
    roll.parts.forEach((part, pi) => {
      const wave = PART_WAVES[pi % PART_WAVES.length]
      for (const n of part.notes) {
        const on = t0 + n.start * secPerBeat
        playEndBeat = Math.max(playEndBeat, n.start + n.dur)
        if (part.percussion) {
          drumHit(n.midi, on, playMaster!, n.vel)
          continue
        }
        const off = on + Math.max(0.05, n.dur * secPerBeat)
        const amp = 0.125 * (n.vel ?? 0.8)
        playTone(audioCtx!, playMaster!, n.midi, on, off, amp, wave)
      }
    })
    if (playEndBeat === 0) {
      stopPlayback()
      return
    }
    playStartTime = t0
    playBeat.value = 0
    playing.value = true
    playRaf = requestAnimationFrame(playTick)
  }

  function dispose(): void {
    stopPlayback()
    try {
      void audioCtx?.close()
    } catch {}
  }

  return { playing, playBeat, beep, togglePlay, dispose }
}
