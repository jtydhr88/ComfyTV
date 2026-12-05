import { customRef, getCurrentScope, onScopeDispose, type Ref } from 'vue'

type Partial_<T> = T | Partial<T> | ((state: T) => T | Partial<T>)
type Listener<T> = (state: T, prev: T) => void

export interface StoreApi<T> {
  getState: () => T
  getInitialState: () => T
  setState: (partial: Partial_<T>, replace?: boolean) => void
  subscribe: (listener: Listener<T>) => () => void
}

export type StateCreator<T> = (set: StoreApi<T>['setState'], get: StoreApi<T>['getState'], api: StoreApi<T>) => T

export type UseStore<T> = StoreApi<T> & {
  (): Ref<T>
  <U>(selector: (state: T) => U): Ref<U>
}

function createStore<T>(creator: StateCreator<T>): StoreApi<T> {
  let state: T
  const listeners = new Set<Listener<T>>()
  const setState: StoreApi<T>['setState'] = (partial, replace) => {
    const next = typeof partial === 'function' ? (partial as (s: T) => T | Partial<T>)(state) : partial
    if (Object.is(next, state)) return
    const prev = state
    state = replace || typeof next !== 'object' || next === null ? (next as T) : Object.assign({}, state, next)
    for (const l of [...listeners]) l(state, prev)
  }
  const api: StoreApi<T> = {
    getState: () => state,
    getInitialState: () => initial,
    setState,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
  const initial = (state = creator(setState, api.getState, api))
  return api
}

export function create<T>(init: StateCreator<T>): UseStore<T>
export function create<T>(): (init: StateCreator<T>) => UseStore<T>
export function create<T>(init?: StateCreator<T>) {
  const make = (creator: StateCreator<T>): UseStore<T> => {
    const store = createStore<T>(creator)
    const use = <U>(selector: (state: T) => U = (s) => s as unknown as U) => customRef<U>((track, trigger) => {
      let value = selector(store.getState())
      const stop = store.subscribe((state) => {
        const next = selector(state)
        if (Object.is(next, value)) return
        value = next
        trigger()
      })
      if (getCurrentScope()) onScopeDispose(stop)
      return { get: () => (track(), value), set: () => {} }
    })
    return Object.assign(use, store) as UseStore<T>
  }
  return init ? make(init) : make
}
