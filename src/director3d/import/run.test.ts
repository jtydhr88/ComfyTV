import { describe, expect, it } from 'vitest'

import { importScene, useSceneImport } from '@/director3d/import/run'

describe('importScene', () => {
  it('reports failure so the dialog stays open with the error', async () => {
    expect(await importScene('d1', { kind: 'json', text: 'no json here' }, 'insert')).toBe(false)
    expect(useSceneImport.getState().d1).toMatchObject({ busy: false })
    expect(useSceneImport.getState().d1.error).not.toBe('')
  })

  it('reports success so the dialog can close', async () => {
    const text = JSON.stringify({ characters: [{ body: 'mannequin', position: [0, 0, 0] }], props: [], cameras: [] })
    expect(await importScene('d2', { kind: 'json', text }, 'insert')).toBe(true)
    expect(useSceneImport.getState().d2).toMatchObject({ busy: false, error: '' })
  })
})
