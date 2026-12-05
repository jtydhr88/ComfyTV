import { useTimeoutFn } from '@vueuse/core'
import { effectScope, ref } from 'vue'

import { create } from '@/director3d/host/zustand'

export interface ToastAction { label: string; run: () => void }

export const useToast = create<{ text: string; error: boolean; action?: ToastAction }>(() => ({ text: '', error: false }))

const delay = ref(2400)
const timer = effectScope(true).run(() => useTimeoutFn(() => useToast.setState({ text: '', action: undefined }), delay, { immediate: false }))!

export function toast(text: string, error = false, action?: ToastAction) {
  useToast.setState({ text, error, action })
  delay.value = action ? 4000 : 2400
  timer.start()
}

export const toastError = (e: unknown) => toast(e instanceof Error ? e.message : String(e), true)

export function attempt(work: Promise<unknown>) {
  work.catch(toastError)
}
