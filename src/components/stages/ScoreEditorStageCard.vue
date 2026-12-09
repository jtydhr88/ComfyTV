<template>
  <div class="ctv:flex ctv:flex-col ctv:gap-1.5 ctv:w-full ctv:grow" @contextmenu.stop.prevent>
    <div
      class="ctv:flex ctv:shrink-0 ctv:items-center ctv:gap-1.5 ctv:text-2xs ctv:flex-wrap"
      @pointerdown.stop @pointermove.stop @pointerup.stop
    >
      <button type="button" :class="[btn, mode === 'draw' ? btnOn : '']" @click="mode = 'draw'">{{ $t('music.draw') }}</button>
      <button type="button" :class="[btn, mode === 'select' ? btnOn : '']" @click="mode = 'select'">{{ $t('music.select') }}</button>
      <button type="button" :class="[btn, mode === 'step' ? btnOn : '']" @click="mode = 'step'; scrollEl?.focus()">{{ $t('music.step') }}</button>
      <template v-if="mode === 'step'">
        <button
          v-for="d in STEP_DURS"
          :key="d.beats"
          type="button"
          :class="[btn, roll.stepDur.value === d.beats ? btnOn : '']"
          :title="`${d.key}`"
          @click="roll.stepDur.value = d.beats"
        >{{ d.label }}</button>
        <button type="button" :class="[btn, roll.stepDotted.value ? btnOn : '']" @click="roll.stepDotted.value = !roll.stepDotted.value">·</button>
      </template>
      <button
        type="button" :class="btn"
        :title="playing ? $t('videoTrim.pause') : $t('videoCrop.play')"
        @click="togglePlay"
      ><i :class="['pi', playing ? 'pi-stop' : 'pi-play']" /></button>
      <span class="ctv:text-muted-foreground">{{ $t('music.snap') }}</span>
      <select v-model="roll.snap.value" :class="sel">
        <option value="1/4">1/4</option>
        <option value="1/8">1/8</option>
        <option value="1/16">1/16</option>
        <option value="1/32">1/32</option>
        <option value="free">free</option>
      </select>
      <span class="ctv:text-muted-foreground">{{ $t('music.tempo') }}</span>
      <input v-model.number="roll.tempo.value" type="number" min="20" max="400" :class="[sel, 'ctv:w-14']">
      <span class="ctv:text-muted-foreground">{{ $t('music.timeSig') }}</span>
      <select v-model.number="roll.beatsPerBar.value" :class="sel">
        <option v-for="n in 12" :key="n" :value="n">{{ n }}</option>
      </select>
      <span class="ctv:text-muted-foreground">/</span>
      <select v-model.number="roll.beatType.value" :class="sel">
        <option v-for="n in [2, 4, 8]" :key="n" :value="n">{{ n }}</option>
      </select>
      <span class="ctv:text-muted-foreground">{{ $t('music.bars') }}</span>
      <input v-model.number="roll.bars.value" type="number" min="1" max="256" :class="[sel, 'ctv:w-14']">
      <button type="button" :class="btn" :title="$t('music.undo')" @click="roll.undo()">↩</button>
      <button type="button" :class="btn" @click="roll.clearAll()">{{ $t('music.clearPart') }}</button>
      <button
        v-if="wiredScore"
        type="button" :class="btn" :disabled="importBusy"
        @click="doImport"
      >{{ $t('music.importScore') }}</button>
    </div>

    <div
      class="ctv:flex ctv:shrink-0 ctv:items-center ctv:gap-1 ctv:text-2xs"
      @pointerdown.stop @pointermove.stop @pointerup.stop
    >
      <span class="ctv:text-muted-foreground">{{ $t('music.part') }}</span>
      <button
        v-for="(p, i) in roll.parts"
        :key="i"
        type="button"
        :class="[btn, i === roll.activePart.value ? btnOn : '']"
        :title="$t('music.renamePart')"
        @click="roll.setActivePart(i)"
        @dblclick="onRenamePart(i)"
      >{{ p.name }}</button>
      <button
        v-if="roll.parts.length < 4"
        type="button" :class="btn" :title="$t('music.addPart')"
        @click="roll.addPart()"
      >＋</button>
      <button
        v-if="roll.parts.length > 1"
        type="button" :class="btn" :title="$t('music.removePart')"
        @click="roll.removePart(roll.activePart.value)"
      >−</button>
      <button
        type="button"
        :class="[btn, roll.current.value.percussion ? btnOn : '']"
        :title="$t('music.percussion')"
        @click="roll.current.value.percussion = !roll.current.value.percussion"
      >🥁</button>
      <template v-if="!roll.current.value.percussion">
        <span class="ctv:text-muted-foreground">{{ $t('music.instrument') }}</span>
        <select
          :value="roll.current.value.program ?? 'piano'"
          :class="sel"
          @change="roll.current.value.program = ($event.target as HTMLSelectElement).value"
        >
          <option v-for="g in GM_NAMES" :key="g" :value="g">{{ g.replace(/_/g, ' ') }}</option>
        </select>
      </template>
      <button type="button" :class="btn" :title="$t('music.quantize')" @click="roll.quantizeSelected()">Q</button>
      <span v-if="importError" class="ctv:text-destructive-background">{{ importError }}</span>
      <span v-else-if="importNote" class="ctv:text-warning-background">{{ importNote }}</span>
    </div>

    <div class="ctv:relative ctv:flex-1 ctv:min-h-0">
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
      <div class="ctv:relative ctv:shrink-0 ctv:overflow-hidden ctv:bg-secondary-background" :style="{ width: (isPercPart ? 64 : KEY_WIDTH) + 'px', marginTop: '20px' }">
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
              v-for="b in roll.bars.value"
              :key="b"
              class="ctv:absolute ctv:top-0.5 ctv:text-3xs ctv:text-muted-foreground"
              :style="{ left: (b - 1) * barPx + 3 + 'px' }"
            >{{ b }}</span>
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
              v-if="mode === 'step'"
              class="ctv:absolute ctv:inset-y-0 ctv:w-0.5 ctv:bg-warning-background/80 ctv:pointer-events-none ctv:z-20"
              :style="{ left: roll.beatToX(roll.stepCursor.value) + 'px' }"
            />
            <div
              v-if="playing"
              class="ctv:absolute ctv:inset-y-0 ctv:w-0.5 ctv:bg-success-background ctv:pointer-events-none ctv:z-20"
              :style="{ left: roll.beatToX(playBeat) + 'px' }"
            />
            <div
              v-for="g in ghostBlocks"
              :key="'g' + g.id"
              class="ctv:absolute ctv:rounded-xs ctv:bg-white/20 ctv:pointer-events-none"
              :style="{ left: g.x + 'px', top: g.y + 'px', width: g.w + 'px', height: g.h + 'px' }"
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
                : 'ctv:bg-primary-background ctv:border-white/25'"
              :style="{ left: n.x + 'px', top: n.y + 'px', width: n.w + 'px', height: n.h + 'px' }"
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
              :class="vb.selected ? 'ctv:bg-warning-background' : 'ctv:bg-primary-background/70'"
              :style="{ left: vb.x + 'px', width: vb.w + 'px', height: vb.h + '%' }"
            />
          </div>
        </div>
      </div>
    </div>
    </div>

    <div class="ctv:shrink-0 ctv:text-2xs ctv:text-muted-foreground ctv:leading-snug">{{ mode === 'step' ? $t('music.stepHint') : mode === 'select' ? $t('music.rollHint2') : $t('music.rollHint') }}</div>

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
import { usePianoRoll, NOTE_HEIGHT, KEY_WIDTH } from '@/composables/stages/usePianoRoll'
import { useScorePlayback } from '@/composables/stages/useScorePlayback'
import { useScoreRollPointer } from '@/composables/stages/useScoreRollPointer'
import { useStrWidget } from '@/composables/widgets/useWidgetModel'
import { importScoreEditor } from '@/api'
import { askText } from '@/composables/dialog/useTextInputDialog'
import { GM_NAMES } from '@/constants/gmPrograms'
import { buildPianoKeys, blackRowsGradient } from '@/composables/stages/pianoRollView'
import { useI18n } from 'vue-i18n'
import { useHoverFocus } from '@/v2/wheelCapture'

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

const notesJson = useStrWidget(props.node, 'notes_json', '')
const roll = usePianoRoll({ widget: notesJson })

const mode = ref<'draw' | 'select' | 'step'>('draw')
const scrollEl = ref<HTMLElement | null>(null)
const contentEl = ref<HTMLElement | null>(null)
const scrollTop = ref(0)
const scrollLeft = ref(0)

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

const isPercPart = computed(() => !!roll.current.value.percussion)

const keys = computed(() => buildPianoKeys(NOTE_HEIGHT, isPercPart.value))

const barPx = computed(() => roll.pxPerBeat.value * roll.beatsPerBar.value)

const blackRows = blackRowsGradient(NOTE_HEIGHT)

const gridStyle = computed(() => {
  const pb = roll.pxPerBeat.value
  return {
    width: `${roll.totalBeats.value * pb}px`,
    height: `${128 * NOTE_HEIGHT}px`,
    backgroundImage: [
      `repeating-linear-gradient(to right, rgba(255,255,255,0.16) 0 1px, transparent 1px ${barPx.value}px)`,
      `repeating-linear-gradient(to right, rgba(255,255,255,0.05) 0 1px, transparent 1px ${pb}px)`,
      `repeating-linear-gradient(to bottom, rgba(255,255,255,0.10) 0 1px, transparent 1px ${12 * NOTE_HEIGHT}px)`,
      `repeating-linear-gradient(to bottom, rgba(255,255,255,0.04) 0 1px, transparent 1px ${NOTE_HEIGHT}px)`,
      blackRows,
    ].join(', '),
    cursor: mode.value === 'draw' ? 'crosshair' : 'default',
  }
})

const noteBlocks = computed(() => roll.current.value.notes.map((n) => ({
  id: n.id,
  midi: n.midi,
  x: roll.beatToX(n.start),
  y: roll.midiToY(n.midi),
  w: Math.max(3, n.dur * roll.pxPerBeat.value - 1),
  h: NOTE_HEIGHT - 1,
  selected: roll.selection.value.has(n.id),
})))

const velBars = computed(() => roll.current.value.notes.map((n) => ({
  id: n.id,
  x: roll.beatToX(n.start),
  w: Math.max(3, n.dur * roll.pxPerBeat.value - 1),
  h: Math.round(n.vel * 100),
  selected: roll.selection.value.has(n.id),
})))

const ghostBlocks = computed(() => {
  const out: Array<{ id: number; x: number; y: number; w: number; h: number }> = []
  roll.parts.forEach((p, i) => {
    if (i === roll.activePart.value) return
    for (const n of p.notes) {
      out.push({
        id: n.id,
        x: roll.beatToX(n.start),
        y: roll.midiToY(n.midi),
        w: Math.max(3, n.dur * roll.pxPerBeat.value - 1),
        h: NOTE_HEIGHT - 1,
      })
    }
  })
  return out
})

const { playing, playBeat, beep, togglePlay, dispose: disposePlayback } =
  useScorePlayback(roll, isPercPart, scrollEl)

const {
  marquee, marqueeStyle, laneEl, onDragEnd, onVelDown, onGridDown, onNoteDown, onHandleDown,
  onLeftHandleDown, onNoteDblClick,
} = useScoreRollPointer({ roll, mode, contentEl, scrollLeft, beep })

const STEP_DURS = [
  { beats: 4, label: '1', key: '7' },
  { beats: 2, label: '1/2', key: '6' },
  { beats: 1, label: '1/4', key: '5' },
  { beats: 0.5, label: '1/8', key: '4' },
  { beats: 0.25, label: '1/16', key: '3' },
  { beats: 0.125, label: '1/32', key: '2' },
]

function onStepKeydown(e: KeyboardEvent): boolean {
  const k = e.key.toLowerCase()
  if (/^[a-g]$/.test(k)) {
    const id = roll.stepInsert(k)
    if (id !== null) beep(roll.findNote(id)!.midi)
    return true
  }
  if (k === '0' || k === ' ') {
    roll.stepRest()
    return true
  }
  const dur = STEP_DURS.find((d) => d.key === k)
  if (dur) {
    roll.stepDur.value = dur.beats
    return true
  }
  if (k === '.') {
    roll.stepDotted.value = !roll.stepDotted.value
    return true
  }
  if (k === 'backspace') {
    roll.stepBackspace()
    return true
  }
  if (k === 'arrowup' || k === 'arrowdown') {
    roll.stepTranspose((e.shiftKey ? 12 : 1) * (k === 'arrowup' ? 1 : -1))
    for (const id of roll.selection.value) {
      const n = roll.findNote(id)
      if (n) beep(n.midi)
    }
    return true
  }
  if (k === 'arrowleft' || k === 'arrowright') {
    const d = roll.stepDotted.value ? roll.stepDur.value * 1.5 : roll.stepDur.value
    roll.stepSetCursor(roll.stepCursor.value + (k === 'arrowright' ? d : -d))
    return true
  }
  return false
}

function onKeydown(e: KeyboardEvent): void {
  if (mode.value === 'step' && !e.ctrlKey && !e.metaKey) {
    e.stopPropagation()
    if (onStepKeydown(e)) {
      e.preventDefault()
      return
    }
  }
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (!roll.selection.value.size) return
    roll.deleteSelected()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    roll.undo()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
    roll.selectAll()
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
    roll.duplicateSelected()
  } else {
    return
  }
  e.preventDefault()
  e.stopPropagation()
}

async function onRenamePart(index: number): Promise<void> {
  const name = (await askText({
    title: t('music.renamePart'),
    label: t('music.part'),
  }))?.trim()
  if (name) roll.renamePart(index, name)
}

function onWheel(e: WheelEvent): void {
  if (e.ctrlKey || e.metaKey) {
    const next = roll.pxPerBeat.value * (e.deltaY < 0 ? 1.2 : 1 / 1.2)
    roll.pxPerBeat.value = Math.min(96, Math.max(8, Math.round(next)))
    e.preventDefault()
  }
}

function onScroll(): void {
  scrollTop.value = scrollEl.value?.scrollTop ?? 0
  scrollLeft.value = scrollEl.value?.scrollLeft ?? 0
}

const { focusRoll, claimRoll, releaseRoll } = useHoverFocus(scrollEl)

const wiredScore = computed(() =>
  pickSourceImageUrl(props.state.inputs, 'score') ?? '')

const importBusy = ref(false)
const importError = ref('')
const importNote = ref('')

async function doImport(): Promise<void> {
  const xml = wiredScore.value
  if (!xml || importBusy.value) return
  importBusy.value = true
  importError.value = ''
  importNote.value = ''
  try {
    const state = await importScoreEditor(xml)
    roll.loadEditorState(state)
    if ((state.skipped_percussion ?? 0) > 0) {
      importNote.value = t('music.skippedPercussion')
    }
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
