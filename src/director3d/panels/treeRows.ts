import type { Icon } from '@/director3d/host/icons'
import { commit } from '@/director3d/edit'
import type { EntityKind } from '@/director3d/model'
import { updateEntity } from '@/director3d/ops'
import { scene } from '@/director3d/store'

export interface Row { id: string; kind: EntityKind; label: string; icon: Icon; visible: boolean; locked: boolean }
export interface TreeMenuState { x: number; y: number; rows: Row[]; canGroup: boolean; ungroupId?: string }

export function setAll(rows: Row[], key: 'visible' | 'locked', value: boolean) {
  let next = scene()
  for (const r of rows) next = updateEntity(next, { kind: r.kind, id: r.id }, { [key]: value })
  commit(next)
}
