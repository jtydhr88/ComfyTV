const KEY = 'comfytv.director3d.pref.'

export async function readPref<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = localStorage.getItem(KEY + key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export async function writePref(key: string, value: unknown): Promise<void> {
  try { localStorage.setItem(KEY + key, JSON.stringify(value)) } catch { }
}
