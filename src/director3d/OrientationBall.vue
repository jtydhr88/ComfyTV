<template>
  <button class="d3-orient" :title="t('d3.resetView')" @click="reset">
    <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="31" fill="rgba(20, 24, 34, 0.85)" />
      <g v-for="p in points" :key="p.k">
        <line v-if="p.s > 0" x1="32" y1="32" :x2="p.x" :y2="p.y" :stroke="p.color" stroke-width="2" />
        <circle :cx="p.x" :cy="p.y" :r="p.s > 0 ? 4.5 : 3.5" :fill="p.s > 0 ? p.color : '#3a4152'" />
      </g>
    </svg>
    <span>{{ t('d3.resetView') }}</span>
  </button>
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { onBeforeUnmount, ref } from 'vue'

import { t } from '@/director3d/host/i18n'
import type { DirectorEngine } from '@/director3d/engine'
import { showView } from '@/director3d/editorView'
import { useDirector } from '@/director3d/store'

const props = defineProps<{ engine: DirectorEngine }>()

const AXES = [['x', '#f87171', 1, 0, 0], ['y', '#4ade80', 0, 1, 0], ['z', '#60a5fa', 0, 0, 1]] as const

function read() {
  const inv = props.engine.editorCamera.quaternion.clone().invert()
  return AXES.flatMap(([k, color, x, y, z]) => [1, -1].map((s) => {
    const v = new THREE.Vector3(x * s, y * s, z * s).applyQuaternion(inv)
    return { k: `${k}${s}`, color, s, x: 32 + v.x * 22, y: 32 - v.y * 22, z: v.z }
  })).sort((a, b) => a.z - b.z)
}

const points = ref(read())
const turn = () => { points.value = read() }
const engine = props.engine
engine.onTurn.add(turn)
onBeforeUnmount(() => engine.onTurn.delete(turn))

function reset() {
  useDirector.setState({ view: 'director' })
  showView(props.engine, 'default', true)
}
</script>
