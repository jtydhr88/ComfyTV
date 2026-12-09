import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'

import { baseCompile } from '@intlify/message-compiler'
import { describe, expect, it } from 'vitest'

import d3En from '@/director3d/locales/en.json'
import d3Zh from '@/director3d/locales/zh.json'
import { i18n } from '@/i18n'

const SRC = join(__dirname)
const KEY_RE = /(?:\$t|\bt|\bte)\(\s*['"`]([a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_-]+)+)['"`]/g

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name)
    if (e.isDirectory()) return sources(p)
    return /\.(ts|vue)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : []
  })
}

describe('i18n keys', () => {
  it('every literal key used in src exists in both locales', () => {
    const flat: Record<string, Record<string, string>> = { en: d3En, zh: d3Zh }
    const missing: string[] = []
    for (const file of sources(SRC)) {
      for (const [, key] of readFileSync(file, 'utf8').matchAll(KEY_RE)) {
        for (const locale of ['en', 'zh'] as const) {
          if (!i18n.global.te(key, locale) && flat[locale][key] === undefined) {
            missing.push(`${locale} ${key} (${relative(SRC, file)})`)
          }
        }
      }
    }
    expect(missing).toEqual([])
  })
})

describe('i18n messages', () => {
  it('every message compiles', () => {
    const broken: string[] = []
    const walk = (node: unknown, path: string[], locale: 'en' | 'zh') => {
      if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) walk(v, [...path, k], locale)
      } else if (typeof node === 'string') {
        baseCompile(node, { onError: (e) => broken.push(`${locale} ${path.join('.')}: ${e.message}`) })
      }
    }
    for (const locale of ['en', 'zh'] as const) walk(i18n.global.getLocaleMessage(locale), [], locale)
    expect(broken).toEqual([])
  })
})
