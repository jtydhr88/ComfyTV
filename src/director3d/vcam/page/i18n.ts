import en from '@/director3d/locales/en.json'
import zh from '@/director3d/locales/zh.json'

const messages: Record<string, string> = navigator.language.toLowerCase().startsWith('zh') ? zh : en

export function t(key: string, ...args: (string | number)[]): string {
  const text = messages[key] ?? key
  return args.length ? text.replace(/\{(\d+)\}/g, (m, i) => (i < args.length ? String(args[i]) : m)) : text
}
