import { CUSTOM_STAGE } from '@/composables/stages/mcpFilmCanvas'
import { findFirstAutogrowSlot, findNamedSlot } from '@/composables/stages/spawnFollowUp'
import { useCustomIoStore } from '@/stores/customIoStore'
import { readWidgetStr } from '@/utils/widget'
import { OUTPUT_SLOTS } from '@/v2/customIo'

function inputNames(node: any): string {
  return (node.inputs ?? []).map((i: any) => String(i?.name ?? '')).join(', ') || '(none)'
}

function accepts(input: any, out: any): boolean {
  return input?.type === '*' || String(input?.type ?? '').split(',').includes(String(out.type))
}

async function offeredSlots(src: any): Promise<number[]> {
  const all = (src.outputs ?? []).map((_: unknown, i: number) => i)
  if (src.comfyClass !== CUSTOM_STAGE) return all
  const { io } = await useCustomIoStore().load(readWidgetStr(src, 'workflow', ''))
  return io.outputs.length ? io.outputs.map(o => OUTPUT_SLOTS.indexOf(o.kind)) : all
}

export async function pickSlots(src: any, dst: any, from: unknown, to: unknown): Promise<[number, number]> {
  const slots = from == null ? await offeredSlots(src) : [Number(from)]
  if (!src.outputs?.[slots[0]]) throw new Error(`from_node has no output slot ${slots[0] ?? 0}`)

  if (to != null) {
    const name = String(to)
    let toSlot = findNamedSlot(dst, name)
    if (toSlot < 0) toSlot = findFirstAutogrowSlot(dst, name)
    if (toSlot < 0) throw new Error(`to_node has no input '${name}'; inputs: ${inputNames(dst)}`)
    return [slots.find(s => accepts(dst.inputs[toSlot], src.outputs[s])) ?? slots[0], toSlot]
  }

  for (const slot of slots) {
    const toSlot = (dst.inputs ?? []).findIndex((i: any) => i?.link == null && accepts(i, src.outputs[slot]))
    if (toSlot >= 0) return [slot, toSlot]
  }
  throw new Error(
    `no free input on to_node compatible with output type `
    + `${slots.map(s => String(src.outputs[s].type)).join(', ')}; inputs: ${inputNames(dst)}`,
  )
}
