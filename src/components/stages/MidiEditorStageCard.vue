<template>
  <div class="ctv:flex ctv:flex-col ctv:gap-1.5 ctv:w-full ctv:grow" @contextmenu.stop.prevent>
    <div
      class="ctv:flex ctv:shrink-0 ctv:items-center ctv:gap-1.5 ctv:text-2xs ctv:flex-wrap"
      @pointerdown.stop @pointermove.stop @pointerup.stop
    >
      <button type="button" :class="[btn, mode === 'draw' ? btnOn : '']" @click="mode = 'draw'">{{ $t('music.draw') }}</button>
      <button type="button" :class="[btn, mode === 'select' ? btnOn : '']" @click="mode = 'select'">{{ $t('music.select') }}</button>
      <button
        type="button" :class="btn"
        :title="playing ? $t('videoTrim.pause') : $t('videoCrop.play')"
        @click="togglePlay"
      ><i :class="['pi', playing ? 'pi-stop' : 'pi-play']" /></button>
      <span class="ctv:text-muted-foreground">{{ $t('music.snap') }}</span>
      <select v-model="roll.snap.value" :class="sel">
        <option value="free">free</option>
        <option value="10ms">10ms</option>
        <option value="50ms">50ms</option>
        <option value="100ms">100ms</option>
        <option value="250ms">250ms</option>
        <option value="1s">1s</option>
      </select>
      <button type="button" :class="btn" :title="$t('music.undo')" @click="roll.undo()">↩</button>
      <button type="button" :class="btn" @click="roll.clearChannel()">{{ $t('music.clearChannel') }}</button>
      <button
        v-if="wiredMidi"
        type="button" :class="btn" :disabled="importBusy"
        @click="doImport"
      >{{ $t('music.importMidi') }}</button>
      <span v-if="importError" class="ctv:text-destructive-background">{{ importError }}</span>
    </div>

    <div
      class="ctv:flex ctv:shrink-0 ctv:items-center ctv:gap-1 ctv:text-2xs ctv:flex-wrap"
      @pointerdown.stop @pointermove.stop @pointerup.stop
    >
      <span class="ctv:text-muted-foreground">{{ $t('music.channel') }}</span>
      <div
        v-for="(c, i) in roll.channels"
        :key="c.ch"
        class="ctv:flex ctv:items-center ctv:gap-0.5 ctv:rounded ctv:border ctv:bg-secondary-background ctv:pl-1.5 ctv:pr-0.5 ctv:py-0.5"
        :class="i === roll.activeChannel.value
          ? 'ctv:border-primary-background ctv:bg-primary-background/20'
          : 'ctv:border-border-subtle'"
        @mouseenter="highlightCh = c.ch"
        @mouseleave="highlightCh = null"
      >
        <button
          type="button"
          class="ctv:flex ctv:items-center ctv:gap-1.5 ctv:cursor-pointer ctv:text-base-foreground ctv:bg-transparent ctv:border-none ctv:p-0"
          :class="mutedCh.has(c.ch) ? 'ctv:opacity-20' : ''"
          @click="roll.setActiveChannel(i)"
        >
          <span
            class="ctv:size-2.5 ctv:shrink-0 ctv:rounded-xs"
            :style="{ background: chColor(c), boxShadow: `0 0 6px ${chColor(c)}` }"
          />
          <span>{{ c.ch === 9 ? '🥁' : `Ch${c.ch + 1}` }}</span>
        </button>
        <button
          type="button"
          class="ctv:flex ctv:size-5 ctv:items-center ctv:justify-center ctv:rounded ctv:cursor-pointer ctv:text-2xs ctv:font-semibold ctv:bg-transparent ctv:border-none ctv:p-0 ctv:hover:bg-white/10"
          :class="soloCh === c.ch ? 'ctv:text-warning-background' : 'ctv:text-muted-foreground'"
          :title="$t('music.solo')"
          @click="toggleSolo(c.ch)"
        >S</button>
        <button
          type="button"
          class="ctv:flex ctv:size-5 ctv:items-center ctv:justify-center ctv:rounded ctv:cursor-pointer ctv:bg-transparent ctv:border-none ctv:p-0 ctv:hover:bg-white/10"
          :class="mutedCh.has(c.ch) ? 'ctv:text-destructive-background' : 'ctv:text-muted-foreground'"
          :title="mutedCh.has(c.ch) ? $t('music.unmuteChannel') : $t('music.muteChannel')"
          @click="toggleMute(c.ch)"
        ><i :class="['pi', 'ctv:text-3xs', mutedCh.has(c.ch) ? 'pi-volume-off' : 'pi-volume-up']" /></button>
      </div>
      <button
        type="button" :class="btn" :title="$t('music.addChannel')"
        @click="roll.addChannel(false)"
      >＋</button>
      <button
        v-if="!hasDrums"
        type="button" :class="btn" :title="$t('music.percussion')"
        @click="roll.addChannel(true)"
      >＋🥁</button>
      <button
        v-if="roll.channels.length > 1"
        type="button" :class="btn" :title="$t('music.removeChannel')"
        @click="roll.removeChannel(roll.activeChannel.value)"
      >−</button>
      <template v-if="!isDrumChannel">
        <span class="ctv:text-muted-foreground">{{ $t('music.instrument') }}</span>
        <select :value="programChoice" :class="sel" @change="onProgramChange">
          <option v-for="g in GM_NAMES" :key="g" :value="g">{{ g.replace(/_/g, ' ') }}</option>
          <option v-if="programChoice.startsWith('p:')" :value="programChoice">{{ programChoice.slice(2) }}</option>
        </select>
      </template>
    </div>

    <div class="ctv:relative ctv:flex-1 ctv:min-h-0" data-testid="roll-shell">
    <div
      class="ctv:absolute ctv:inset-0 ctv:flex ctv:rounded ctv:border ctv:border-border-subtle ctv:overflow-hidden ctv:bg-black/40 ctv:outline-none"
      tabindex="0"
      data-capture-wheel="true"
      data-hover-focus
      @pointerdown.capture="claimRoll" @pointerdown.stop @pointermove.stop="focusRoll" @pointerup.stop
      @pointerleave="releaseRoll"
      @keydown="onKeydown"
      @wheel.stop="onWheel"
    >
      <div class="ctv:relative ctv:shrink-0 ctv:overflow-hidden ctv:bg-secondary-background" :style="{ width: (isDrumChannel ? 64 : KEY_WIDTH) + 'px', marginTop: '20px' }">
        <div class="ctv:absolute ctv:inset-x-0" :style="{ top: -scrollTop + 'px' }">
          <div
            v-for="k in keys"
            :key="k.midi"
            class="ctv:absolute ctv:inset-x-0 ctv:flex ctv:items-center ctv:justify-end ctv:pr-1 ctv:cursor-pointer ctv:border-b ctv:border-white/5"
            :class="k.black ? 'ctv:bg-black/50' : 'ctv:bg-white/10'"
            :style="{ top: k.y + 'px', height: NOTE_HEIGHT + 'px' }"
            @click="beep(k.midi)"
          >
            <span v-if="k.label" class="ctv:text-3xs ctv:text-muted-foreground ctv:truncate">{{ k.label }}</span>
          </div>
        </div>
      </div>

      <div class="ctv:flex-1 ctv:flex ctv:flex-col ctv:min-w-0">
        <div class="ctv:relative ctv:h-5 ctv:shrink-0 ctv:overflow-hidden ctv:bg-secondary-background ctv:border-b ctv:border-white/10">
          <div class="ctv:absolute ctv:inset-y-0" :style="{ left: -scrollLeft + 'px' }">
            <span
              v-for="tick in rulerTicks"
              :key="tick"
              class="ctv:absolute ctv:top-0.5 ctv:text-3xs ctv:text-muted-foreground"
              :style="{ left: roll.secToX(tick) + 3 + 'px' }"
            >{{ tick }}s</span>
          </div>
        </div>

        <div ref="scrollEl" class="ctv-scroll-thin ctv:flex-1 ctv:min-h-0 ctv:overflow-auto ctv:outline-none" tabindex="-1" @scroll="onScroll">
          <div
            ref="contentEl"
            class="ctv:relative"
            :style="gridStyle"
            @pointerdown="onGridDown"
          >
            <div
              v-if="playing"
              class="ctv:absolute ctv:inset-y-0 ctv:w-0.5 ctv:bg-success-background ctv:pointer-events-none ctv:z-20"
              :style="{ left: roll.secToX(playSec) + 'px' }"
            />
            <div
              v-for="g in ghostBlocks"
              :key="'g' + g.id"
              class="ctv:absolute ctv:rounded-xs ctv:pointer-events-none"
              :style="{ left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px', background: g.color, opacity: g.alpha * 0.55 }"
            />
            <div
              v-if="marquee"
              class="ctv:absolute ctv:border ctv:border-warning-background ctv:bg-warning-background/10 ctv:pointer-events-none ctv:z-30"
              :style="marqueeStyle"
            />
            <div
              v-for="n in noteBlocks"
              :key="n.id"
              class="ctv:absolute ctv:rounded-xs ctv:cursor-grab ctv:border"
              :class="n.selected
                ? 'ctv:bg-warning-background ctv:border-white/80 ctv:z-10'
                : 'ctv:border-white/25'"
              :style="{ left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px',
                        background: n.selected ? undefined : n.color,
                        opacity: n.selected ? 1 : n.alpha }"
              @pointerdown.stop="onNoteDown(n.id, n.midi, $event)"
              @dblclick.stop="onNoteDblClick(n.id)"
            >
              <div
                class="ctv:absolute ctv:inset-y-0 ctv:left-0 ctv:w-1.5 ctv:cursor-ew-resize"
                @pointerdown.stop="onLeftHandleDown(n.id, $event)"
              />
              <div
                class="ctv:absolute ctv:inset-y-0 ctv:right-0 ctv:w-1.5 ctv:cursor-ew-resize"
                @pointerdown.stop="onHandleDown(n.id, $event)"
              />
            </div>
          </div>
        </div>

        <div
          ref="laneEl"
          class="ctv:relative ctv:h-11 ctv:shrink-0 ctv:overflow-hidden ctv:border-t ctv:border-white/15 ctv:bg-black/40 ctv:cursor-ns-resize"
          :title="$t('music.velocity')"
          @pointerdown="onVelDown"
        >
          <span class="ctv:absolute ctv:top-0.5 ctv:left-1 ctv:text-3xs ctv:text-muted-foreground ctv:pointer-events-none ctv:z-10">{{ $t('music.velocity') }}</span>
          <div class="ctv:absolute ctv:inset-y-0" :style="{ left: -scrollLeft + 'px' }">
            <div
              v-for="vb in velBars"
              :key="vb.id"
              class="ctv:absolute ctv:bottom-0 ctv:rounded-t-xs ctv:pointer-events-none"
              :class="vb.selected ? 'ctv:bg-warning-background' : ''"
              :style="{ left: vb.x + 'px', width: vb.w + 'px', height: vb.h + '%',
                        background: vb.selected ? undefined : vb.color,
                        opacity: vb.selected ? 1 : 0.7 }"
            />
          </div>
        </div>
      </div>
    </div>
    </div>

    <div class="ctv:shrink-0 ctv:text-2xs ctv:text-muted-foreground ctv:leading-snug">{{ mode === 'select' ? $t('music.rollHint2') : $t('music.rollHint') }}</div>

    <StageCard
      class="ctv:h-auto! ctv:grow-0 ctv:shrink-0"
      :state="state"
      :node="node"
      :on-run-request="onRunRequest"
      :on-cancel-request="onCancelRequest"
      :on-disconnect="onDisconnect"
      :on-action="onAction"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import type { LGraphNode } from '@/lib/comfyApp'
import type { StageState } from '@/stores/stageStore'
import StageCard from '@/components/stages/StageCard.vue'
import { pickSourceImageUrl } from '@/composables/stages/stageInputs'
import { useMidiEditor, NOTE_HEIGHT, KEY_WIDTH } from '@/composables/stages/useMidiEditor'
import { useMidiPlayback } from '@/composables/stages/useMidiPlayback'
import { useMidiRollPointer } from '@/composables/stages/useMidiRollPointer'
import { useStrWidget } from '@/composables/widgets/useWidgetModel'
import { midiEvents } from '@/api'
import { rollColor } from '@/utils/midiRoll'
import { GM_NAMES, GM_PROGRAM_NUMBERS, gmNameForProgram } from '@/constants/gmPrograms'
import { buildPianoKeys, blackRowsGradient } from '@/composables/stages/pianoRollView'
import { useI18n } from 'vue-i18n'

const props = defineProps<{
  state: StageState
  onRunRequest: () => void
  onCancelRequest: () => void
  onDisconnect: (slot: string) => void
  onAction: (id: string) => void
  node: LGraphNode
}>()

const { t } = useI18n()

const btn = 'ctv:inline-flex ctv:items-center ctv:gap-1 ctv:py-1 ctv:px-2.5 ctv:rounded-lg ctv:border ctv:border-border-subtle ctv:bg-secondary-background ctv:text-base-foreground ctv:cursor-pointer ctv:hover:border-primary-background/60 ctv:disabled:opacity-40'
const btnOn = 'ctv:border-primary-background/60 ctv:bg-primary-background/15 ctv:text-primary-background'
const sel = 'ctv:rounded-lg ctv:border ctv:border-border-subtle ctv:bg-secondary-background ctv:px-2 ctv:py-1 ctv:text-2xs ctv:text-base-foreground ctv:cursor-pointer'

const eventsJson = useStrWidget(props.node, 'events_json', '')
const roll = useMidiEditor({ widget: eventsJson })

const mode = ref<'draw' | 'select'>('select')
const scrollEl = ref<HTMLElement | null>(null)
const contentEl = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const scrollLeft = ref(0)

const isDrumChannel = computed(() => roll.current.value.ch === 9)
const hasDrums = computed(() => roll.channels.some((c) => c.ch === 9))

const mutedCh = ref<Set<number>>(new Set())
const soloCh = ref<number | null>(null)
const highlightCh = ref<number | null>(null)

function chColor(c: { ch: number; program: number }): string {
  return rollColor(c.ch === 9 ? 'drums' : `p${c.program}`)
}

function chAlpha(ch: number): number {
  let a = mutedCh.value.has(ch) ? 0.2 : 1
  if (highlightCh.value !== null && ch !== highlightCh.value) {
    a = Math.min(a, 0.15)
  }
  return a
}

function toggleMute(ch: number): void {
  soloCh.value = null
  const next = new Set(mutedCh.value)
  if (next.has(ch)) next.delete(ch)
  else next.add(ch)
  mutedCh.value = next
}

function toggleSolo(ch: number): void {
  if (soloCh.value === ch) {
    soloCh.value = null
    mutedCh.value = new Set()
  } else {
    soloCh.value = ch
    mutedCh.value = new Set(
      roll.channels.filter((c) => c.ch !== ch).map((c) => c.ch))
  }
}

const programChoice = computed(() => {
  const p = roll.current.value.program
  return gmNameForProgram(p) ?? `p:${p}`
})

function onProgramChange(e: Event): void {
  const v = (e.target as HTMLSelectElement).value
  if (v.startsWith('p:')) return
  const num = GM_PROGRAM_NUMBERS[v]
  if (num !== undefined) roll.setProgram(roll.activeChannel.value, num)
}

const keys = computed(() => buildPianoKeys(NOTE_HEIGHT, isDrumChannel.value))

const rulerTicks = computed(() => {
  const px = roll.pxPerSec.value
  const step = px >= 48 ? 1 : px >= 16 ? 5 : px >= 4 ? 15 : 60
  const out: number[] = []
  for (let s = 0; s <= roll.totalSec.value; s += step) out.push(s)
  return out
})

const blackRows = blackRowsGradient(NOTE_HEIGHT)

const gridStyle = computed(() => {
  const px = roll.pxPerSec.value
  return {
    width: `${roll.totalSec.value * px}px`,
    height: `${128 * NOTE_HEIGHT}px`,
    backgroundImage: [
      `repeating-linear-gradient(to right, rgba(255,255,255,0.16) 0 1px, transparent 1px ${px}px)`,
      `repeating-linear-gradient(to right, rgba(255,255,255,0.05) 0 1px, transparent 1px ${px / 4}px)`,
      `repeating-linear-gradient(to bottom, rgba(255,255,255,0.10) 0 1px, transparent 1px ${12 * NOTE_HEIGHT}px)`,
      `repeating-linear-gradient(to bottom, rgba(255,255,255,0.04) 0 1px, transparent 1px ${NOTE_HEIGHT}px)`,
      blackRows,
    ].join(', '),
    cursor: mode.value === 'draw' ? 'crosshair' : 'default',
  }
})

const noteBlocks = computed(() => {
  const c = roll.current.value
  const color = chColor(c)
  const alpha = chAlpha(c.ch)
  return c.notes.map((n) => ({
    id: n.id,
    midi: n.midi,
    x: roll.secToX(n.start),
    y: roll.midiToY(n.midi),
    w: Math.max(3, n.dur * roll.pxPerSec.value - 1),
    h: NOTE_HEIGHT - 1,
    selected: roll.selection.value.has(n.id),
    color,
    alpha,
  }))
})

const velBars = computed(() => {
  const color = chColor(roll.current.value)
  return roll.current.value.notes.map((n) => ({
    id: n.id,
    x: roll.secToX(n.start),
    w: Math.max(3, n.dur * roll.pxPerSec.value - 1),
    h: Math.round((n.vel / 127) * 100),
    selected: roll.selection.value.has(n.id),
    color,
  }))
})

const ghostBlocks = computed(() => {
  const out: Array<{ id: number; x: number; y: number; w: number; h: number; color: string; alpha: number }> = []
  roll.channels.forEach((c, i) => {
    if (i === roll.activeChannel.value) return
    const color = chColor(c)
    const alpha = chAlpha(c.ch)
    for (const n of c.notes) {
      out.push({
        id: n.id,
        x: roll.secToX(n.start),
        y: roll.midiToY(n.midi),
        w: Math.max(3, n.dur * roll.pxPerSec.value - 1),
        h: NOTE_HEIGHT - 1,
        color,
        alpha,
      })
    }
  })
  return out
})

const { playing, playSec, beep, togglePlay, dispose: disposePlayback } =
  useMidiPlayback(roll, isDrumChannel, mutedCh, scrollEl)

const {
  marquee, marqueeStyle, laneEl, onDragEnd, onVelDown, onGridDown, onNoteDown, onHandleDown,
  onLeftHandleDown, onNoteDblClick, onKeydown, onWheel, onScroll, focusRoll, claimRoll, releaseRoll,
} = useMidiRollPointer({ roll, mode, contentEl, scrollEl, scrollTop, scrollLeft, beep })

const wiredMidi = computed(() =>
  pickSourceImageUrl(props.state.inputs, 'midi') ?? '')

const importBusy = ref(false)
const importError = ref('')

async function doImport(): Promise<void> {
  const url = wiredMidi.value
  if (!url || importBusy.value) return
  importBusy.value = true
  importError.value = ''
  try {
    const res = await midiEvents(url)
    if (res.status !== 'ready' || !res.events) {
      importError.value = t('music.notMidi')
      return
    }
    roll.loadEditorState({
      tempo_map: res.tempo_map ?? [],
      programs: res.programs ?? {},
      events: res.events,
    })
    mutedCh.value = new Set()
    soloCh.value = null
    highlightCh.value = null
  } catch {
    importError.value = t('music.importFailed')
  } finally {
    importBusy.value = false
  }
}

onBeforeUnmount(() => {
  onDragEnd()
  disposePlayback()
})
</script>
