import { i18n } from '@/i18n'

import en from '../locales/en.json'
import zh from '../locales/zh.json'

const MESSAGES: Record<string, Record<string, string>> = { zh, en }

function messages(): Record<string, string> {
  return String(i18n.global.locale.value).toLowerCase().startsWith('zh') ? MESSAGES.zh : MESSAGES.en
}

export function t(key: string, ...args: (string | number)[]): string {
  const text = messages()[key] ?? key
  return args.length ? text.replace(/\{(\d+)\}/g, (m, i) => (i < args.length ? String(args[i]) : m)) : text
}
