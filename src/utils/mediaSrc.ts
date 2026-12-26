import { app } from '@/lib/comfyApp'

export function mediaSrc<T extends string | null | undefined>(url: T): T {
  return (url?.startsWith('/view?') ? app.api.apiURL(url) : url) as T
}
