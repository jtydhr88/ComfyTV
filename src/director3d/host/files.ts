import { uploadFile } from '@/director3d/host/api'
import { toastError } from '@/director3d/host/toast'

export type MediaKind = 'image' | 'video' | 'audio'

export interface Picked { url: string; kind: MediaKind; name: string; size: number }

export function kindOfFile(type: string): MediaKind | null {
  if (type.startsWith('image/')) return 'image'
  if (type.startsWith('video/')) return 'video'
  if (type.startsWith('audio/')) return 'audio'
  return null
}

export const baseName = (file: File) => file.name.replace(/\.[^.]+$/, '')

export async function uploadAll(files: File[]): Promise<Picked[]> {
  const media = files.filter((f) => kindOfFile(f.type))
  return Promise.all(media.map(async (f) => ({ url: await uploadFile(f, f.name), kind: kindOfFile(f.type)!, name: baseName(f), size: f.size })))
}

export function chooseFiles(accept: string, multiple: boolean): Promise<File[]> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = accept
    input.multiple = multiple
    input.onchange = () => resolve([...(input.files ?? [])])
    input.oncancel = () => resolve([])
    input.click()
  })
}

export const chooseFile = (accept: string): Promise<File | null> => chooseFiles(accept, false).then(([file]) => file ?? null)

export const pickFiles = (accept: string, multiple: boolean): Promise<Picked[]> => chooseFiles(accept, multiple).then(uploadAll).catch((e: unknown) => {
  toastError(e)
  return []
})
