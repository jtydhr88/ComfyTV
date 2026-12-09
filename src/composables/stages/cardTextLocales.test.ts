import { describe, expect, it } from 'vitest'

import en from '../../../locales/en/main.json'
import zh from '../../../locales/zh/main.json'
import { TRANSITION_GROUPS } from './transitionCatalog'
import { QUICK_BANDS } from './useEqBands'

function keyPaths(node: unknown, prefix = ''): string[] {
  if (typeof node !== 'object' || node === null) return [prefix]
  return Object.entries(node).flatMap(([k, v]) => keyPaths(v, prefix ? `${prefix}.${k}` : k))
}

describe('cardText locales', () => {
  it('has the same keys in en and zh', () => {
    expect(keyPaths(zh.cardText)).toEqual(keyPaths(en.cardText))
  })

  it('names every xfade transition in both locales', () => {
    const names = TRANSITION_GROUPS.flatMap(g => g.names)
    for (const locale of [en, zh]) {
      const table: Record<string, string> = locale.cardText.transition
      expect(names.filter(n => !table[n])).toEqual([])
    }
    expect(Object.keys(en.cardText.transition).sort()).toEqual([...names].sort())
  })

  it('names every quick EQ band type in both locales', () => {
    for (const locale of [en, zh]) {
      const add: Record<string, string> = locale.cardText.audioEq.add
      const type: Record<string, string> = locale.cardText.audioEq.type
      expect(QUICK_BANDS.filter(b => !add[b.type] || !type[b.type])).toEqual([])
    }
  })
})
