import { create } from '@/director3d/host/zustand'
import { readPref, writePref } from '@/director3d/host/userStore'

const PREF = 'director-precise'

export const usePrecise = create<{ precise: boolean }>(() => ({ precise: false }))

void readPref<boolean>(PREF, false).then((precise) => usePrecise.setState({ precise: precise === true }))

export const isPrecise = () => usePrecise.getState().precise

export function setPrecise(next: boolean) {
  usePrecise.setState({ precise: next })
  void writePref(PREF, next)
}
