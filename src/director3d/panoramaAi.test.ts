import { describe, expect, it } from 'vitest'

import type { PromptGraph } from '@/director3d/host/api'
import { panoramaGraph, PANORAMA_IMAGE_PROMPT, SEAM_BAND, withSeamFix } from '@/director3d/panoramaAi'

function base(): PromptGraph {
  return {
    m: { class_type: 'UNETLoader', inputs: {} },
    v: { class_type: 'VAELoader', inputs: {} },
    k: { class_type: 'KSampler', inputs: { model: ['m', 0], positive: ['p', 0], negative: ['p', 1], latent_image: ['l', 0], seed: 7, steps: 25, denoise: 1 } },
    d: { class_type: 'VAEDecode', inputs: { samples: ['k', 0], vae: ['v', 0] } },
    s: { class_type: 'SaveImage', inputs: { images: ['d', 0] } },
  }
}

describe('withSeamFix', () => {
  const g = base()
  withSeamFix(g, 'k', 's', [2048, 1024])

  it('rolls the picture by half so the wrap seam sits in the middle', () => {
    expect(g.sra.inputs).toMatchObject({ image: ['d', 0], x: 1024, width: 1024 })
    expect(g.srb.inputs).toMatchObject({ image: ['d', 0], x: 0, width: 1024 })
    expect(g.src.inputs).toMatchObject({ image1: ['sra', 0], image2: ['srb', 0], direction: 'right' })
  })

  it('repaints a feathered band over the seam with the same model and prompt', () => {
    expect(g.sm4.inputs).toMatchObject({ x: 1024 - SEAM_BAND / 2, operation: 'add' })
    expect(g.se3.inputs).toMatchObject({ model: ['m', 0], positive: ['p', 0], latent_image: ['se2', 0], seed: 8, denoise: expect.any(Number) })
    expect(g.se1.inputs.vae).toEqual(['v', 0])
    expect(g.se5.inputs).toMatchObject({ destination: ['src', 0], source: ['se4', 0], mask: ['sm4', 0] })
  })

  it('rolls back and saves the repaired picture', () => {
    expect(g.sua.inputs.image).toEqual(['se5', 0])
    expect(g.s.inputs.images).toEqual(['suc', 0])
  })
})

describe('panoramaGraph', () => {
  it('asks the edit workflow for an empty 2:1 panorama of the reference picture', async () => {
    const { graph: g, result } = await panoramaGraph('/view?filename=street.png&subfolder=comfytv&type=input')
    const prompt = Object.values(g).find((n) => n.class_type === 'TextEncodeQwenImage21')!
    const load = Object.values(g).find((n) => n.class_type === 'LoadImage')!
    expect(prompt.inputs.prompt).toBe(PANORAMA_IMAGE_PROMPT)
    expect(load.inputs.image).toBe('comfytv/street.png [input]')
    expect(g.l1.inputs).toEqual({ width: 2048, height: 1024, batch_size: 1 })
    expect(g[result].class_type).toBe('SaveImage')
    expect(g[result].inputs.images).toEqual(['suc', 0])
  })
})
