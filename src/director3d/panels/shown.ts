import { computed, type ComputedRef } from 'vue'

import type { Composition } from '@/director3d/model'
import { useDirector } from '@/director3d/store'
import { sampleComposition } from '@/director3d/timeline'
import { useTimeline } from '@/director3d/timelineState'

export function useShown(): ComputedRef<Composition> {
  const c = useDirector((s) => s.composition!)
  const open = useTimeline((s) => s.open)
  const time = useTimeline((s) => s.time)
  return computed(() => (open.value ? sampleComposition(c.value, time.value) : c.value))
}
