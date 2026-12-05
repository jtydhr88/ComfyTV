import { VIDEO_DURATIONS } from '@/director3d/host/generation'

export const motionSeconds = (duration: number) => VIDEO_DURATIONS.filter((d) => d <= duration).at(-1) ?? VIDEO_DURATIONS[0]
