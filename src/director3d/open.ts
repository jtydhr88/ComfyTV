import { createApp } from 'vue'

import { kindNode } from '@/director3d/host/reel'
import { compositionOf } from '@/director3d/canvas'
import Host from '@/director3d/Host.vue'
import { useDirector } from '@/director3d/store'
import { ensureGpu } from '@/director3d/three/gpu'

let mounted = false

function mountHost() {
  if (mounted) return
  mounted = true
  createApp(Host).mount(document.body.appendChild(document.createElement('div')))
}

export function openDirector3d(nodeId: string) {
  mountHost()
  const node = kindNode(nodeId, 'director3d')
  if (!node || !ensureGpu('director')) return
  const c = compositionOf(node)
  useDirector.getState().open(nodeId, c)
  if (!node.data.composition) useDirector.getState().select(c.characters.map((e) => e.id))
}
