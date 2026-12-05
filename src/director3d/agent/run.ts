import { isSceneEmpty, type Composition } from '@/director3d/model'
import { sceneRevision, summarizeScene } from '@/director3d/revision'
import { compile, type Compiled, type Media, type OutputPlan } from '@/director3d/agent/compile'
import { DirectorError, validate } from '@/director3d/agent/validate'

export interface CaptureNode { node_key: string; url: string; view: string; camera: string }
interface RecordNode { node_key: string; url: string; duration_sec: number; review_frames?: string[] }
type Output = { op: 'capture'; node_type: 'image'; nodes: CaptureNode[] } | { op: 'record'; node_type: 'video'; nodes: RecordNode[] }

export interface DirectorHost {
  composition(): Composition
  commit(c: Composition): void
  media(nodeId: string): Media | null
  capture(plan: Extract<OutputPlan, { op: 'capture' }>, warn: (message: string) => void): Promise<CaptureNode[]>
  record(plan: Extract<OutputPlan, { op: 'record' }>): Promise<RecordNode>
}

let busy = false

function conflict(error: string, c: Composition, message: string) {
  return { error, current_revision: sceneRevision(c), message, scene_summary: summarizeScene(c) }
}

function failure(e: DirectorError, c?: Composition, outputs: Output[] = []) {
  return {
    error: e.code, message: e.message,
    ...(c ? { current_revision: sceneRevision(c) } : {}),
    ...(e.commandIndex !== undefined ? { failed_command_index: e.commandIndex } : {}),
    ...(outputs.length ? { outputs } : {}),
  }
}

function resolveMedia(host: DirectorHost, commands: ReturnType<typeof validate>['commands']): Record<string, Media> {
  const media: Record<string, Media> = {}
  commands.forEach((cmd, i) => {
    for (const [node, type] of [[cmd.image_ref, 'image'], [cmd.panorama_ref, 'image'], [cmd.continue_from, 'video']] as const) {
      if (!node || media[node]) continue
      const found = host.media(node)
      if (!found?.url) throw new DirectorError('external_ref_not_found', `Canvas node "${node}" was not found.`, i)
      if (found.mediaType !== type) throw new DirectorError('external_ref_wrong_type', `Canvas node "${node}" must be ${type}, not ${found.mediaType}.`, i)
      media[node] = found
    }
  })
  return media
}

async function runOutputs(host: DirectorHost, compiled: Compiled, revision: string) {
  const outputs: Output[] = []
  const warnings = [...compiled.warnings]
  for (const plan of compiled.outputPlans) {
    const now = host.composition()
    if (sceneRevision(now) !== revision) {
      return {
        ...conflict('revision_conflict', now, 'Director scene changed while outputs were running; remaining outputs were stopped.'),
        ...(outputs.length ? { outputs } : {}),
      }
    }
    try {
      if (plan.op === 'capture') {
        const nodes = await host.capture(plan, (m) => { if (!warnings.includes(m)) warnings.push(m) })
        outputs.push({ op: 'capture', node_type: 'image', nodes })
      } else outputs.push({ op: 'record', node_type: 'video', nodes: [await host.record(plan)] })
    } catch (e) {
      if (e instanceof DirectorError) return failure(e, host.composition(), outputs)
      return { error: 'output_failed', message: e instanceof Error ? e.message : 'Director output failed.', current_revision: revision, failed_command_index: plan.commandIndex, outputs }
    }
  }
  return { revision, ref_ids: compiled.refIds, outputs, ...(warnings.length ? { warnings } : {}) }
}

export async function directorApply(raw: unknown, host: DirectorHost): Promise<Record<string, unknown>> {
  if (busy) return { error: 'director_busy', message: 'Another director_apply call is still running.' }
  busy = true
  try {
    const args = validate(raw)
    const before = host.composition()
    const revision = sceneRevision(before)
    const readOnly = args.commands.every((c) => c.op === 'read')
    if (!args.base_revision && !isSceneEmpty(before) && !readOnly) {
      return conflict(
        'revision_required',
        before,
        'This scene already has content. To EDIT it, retry this exact call with base_revision set to current_revision (returned here). ' +
          'The scene is fine and editable — do NOT rebuild it from scratch to work around this. ' +
          'Only omit base_revision (and target_node) when you deliberately want a SEPARATE new scene.',
      )
    }
    if (args.base_revision && args.base_revision !== revision) return conflict('revision_conflict', before, `Scene was modified since ${args.base_revision}. Re-plan against scene_summary.`)
    const compiled = compile(args, before, resolveMedia(host, args.commands))
    let committed = revision
    if (compiled.hasSceneMutations) {
      host.commit(compiled.composition)
      committed = sceneRevision(compiled.composition)
      const after = host.composition()
      if (sceneRevision(after) !== committed) return conflict('revision_conflict', after, 'Director scene changed while the compiled composition was committing; re-plan against scene_summary.')
    }
    const result = await runOutputs(host, compiled, committed)
    return args.commands.some((c) => c.op === 'read') && !('error' in result) ? { ...result, scene_summary: summarizeScene(compiled.composition) } : result
  } catch (e) {
    if (e instanceof DirectorError) return failure(e)
    throw e
  } finally {
    busy = false
  }
}
