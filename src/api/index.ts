import type { z } from 'zod'

import { AssetEnvelopeSchema, type Asset } from './schemas/asset'
import { app } from '@/lib/comfyApp'

import {
  AdoptAssetsSchema,
  FavoriteWorkflowsSchema,
  BackupResultSchema,
  ListSettingsSchema,
  MutateSettingsSchema,
  ApiSidecarResultSchema,
  CapabilitiesSchema,
  CapsPayloadSchema,
  FxClipPreviewSchema,
  ExpressionEvalSchema,
  ImportWorkflowResultSchema,
  LinkWorkflowResultSchema,
  ListNativeWorkflowsSchema,
  ListRemoteJobsSchema,
  ImportSkillSchema,
  ListResourcesSchema,
  ListRemoteNativeWorkflowsSchema,
  ListSkillsSchema,
  ListServerStatusSchema,
  ListServersSchema,
  ListStagePresetsSchema,
  MediaInfoSchema,
  MediaInfoBatchSchema,
  LatestOutputsBatchSchema,
  ListWorkflowOverviewSchema,
  MutateResourceSchema,
  MutateServerSchema,
  MutateStagePresetSchema,
  MidiEnsureSchema,
  MidiEventsSchema,
  OkSchema,
  ProxyEnsureSchema,
  PullWorkflowResultSchema,
  ScoreEditorImportSchema,
  RemoteRunResultSchema,
  RescanResultSchema,
  SetDefaultWorkflowResultSchema,
  SetFavoriteWorkflowResultSchema,
  SetHiddenWorkflowResultSchema,
  StageDefaultsSchema,
  TestServerResultSchema,
  UnlinkWorkflowResultSchema,
  WorkflowConfigSchema,
  CustomIoSaveResultSchema,
} from './schemas'
import type {
  WorkflowConfig,
  CustomIoSaveResult,
  AdoptAssetsResult,
  ApiSidecarResult,
  BackupResult,
  SettingValue,
  Capabilities,
  CapsPayload,
  RemoteCapabilityProbe,
  FxClipPreviewResult,
  ImportWorkflowResult,
  LinkWorkflowResult,
  ListWorkflowOverview,
  MediaInfo,
  MidiEnsureResult,
  MidiEventsResult,
  NativeWorkflow,
  ProxyEnsureResult,
  PullWorkflowResult,
  RemoteNativeWorkflow,
  RescanResult,
  ScoreEditorImport,
  SetDefaultWorkflowResult,
  SetFavoriteWorkflowResult,
  FavoriteWorkflows,
  SetHiddenWorkflowResult,
  TestServerResult,
} from './schemas'

export class ApiError extends Error {
  constructor(public path: string, public status: number, message: string) {
    super(`${path} failed [${status}]: ${message}`)
    this.name = 'ApiError'
  }
}

export class ApiValidationError extends Error {
  constructor(public path: string, public zodError: any) {
    super(`${path}: response did not match schema:\n${JSON.stringify(zodError, null, 2)}`)
    this.name = 'ApiValidationError'
  }
}

export async function apiFetch<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit,
): Promise<z.infer<T>> {
  const r: Response = await app.api.fetchApi(path, init)
  if (!r.ok) {
    const text = await r.text().catch(() => '')
    throw new ApiError(path, r.status, text || r.statusText)
  }
  const data = await r.json()
  const result = schema.safeParse(data)
  if (!result.success) {
    console.error(`[ComfyTV/api] ${path} schema mismatch`, result.error.format(), 'raw:', data)
    throw new ApiValidationError(path, result.error.format())
  }
  return result.data
}

export async function apiSend<T extends z.ZodType>(
  path: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  schema: T,
  body?: unknown,
): Promise<z.infer<T>> {
  return apiFetch(path, schema, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}

export function fetchCaps(): Promise<CapsPayload> {
  return apiFetch('/comfytv/caps', CapsPayloadSchema)
}

export function importScoreEditor(musicxml: string): Promise<ScoreEditorImport> {
  return apiSend('/comfytv/score_editor/import', 'POST',
    ScoreEditorImportSchema, { musicxml })
}

export function importWorkflow(
  kind: string, filename: string, content: string,
): Promise<ImportWorkflowResult> {
  return apiSend('/comfytv/workflows/import', 'POST', ImportWorkflowResultSchema, {
    kind, filename, content,
  })
}

export function uploadApiSidecar(
  kind: string, label: string, content: string,
): Promise<ApiSidecarResult> {
  return apiSend('/comfytv/workflows/api_sidecar', 'POST', ApiSidecarResultSchema, {
    kind, label, content,
  })
}

export function listWorkflowOverview(kind?: string): Promise<ListWorkflowOverview> {
  const q = kind ? `?kind=${encodeURIComponent(kind)}` : ''
  return apiFetch(`/comfytv/workflows${q}`, ListWorkflowOverviewSchema)
}

export function rescanWorkflows(): Promise<RescanResult> {
  return apiSend('/comfytv/workflows/rescan', 'POST', RescanResultSchema)
}

export async function listNativeWorkflows(kind?: string): Promise<NativeWorkflow[]> {
  const q = kind ? `?kind=${encodeURIComponent(kind)}` : ''
  const res = await apiFetch(`/comfytv/workflows/native${q}`, ListNativeWorkflowsSchema)
  return res.workflows
}

export async function listServerNativeWorkflows(
  serverId: number, kind: string,
): Promise<RemoteNativeWorkflow[]> {
  const q = `?kind=${encodeURIComponent(kind)}`
  const res = await apiFetch(
    `/comfytv/servers/${serverId}/native_workflows${q}`,
    ListRemoteNativeWorkflowsSchema,
  )
  return res.workflows
}

export function pullServerWorkflow(
  serverId: number, kind: string, path: string,
): Promise<PullWorkflowResult> {
  return apiSend(
    `/comfytv/servers/${serverId}/pull_workflow`, 'POST',
    PullWorkflowResultSchema, { kind, path },
  )
}

export function linkWorkflow(
  kind: string, path: string, label?: string,
): Promise<LinkWorkflowResult> {
  return apiSend('/comfytv/workflows/link', 'POST', LinkWorkflowResultSchema, {
    kind, path, label,
  })
}

export function unlinkWorkflow(id: number): Promise<z.infer<typeof UnlinkWorkflowResultSchema>> {
  return apiSend(`/comfytv/workflows/${id}/unlink`, 'POST', UnlinkWorkflowResultSchema)
}

export function setDefaultWorkflow(
  id: number, isDefault: boolean,
): Promise<SetDefaultWorkflowResult> {
  return apiSend(`/comfytv/workflows/${id}/set_default`, 'POST',
    SetDefaultWorkflowResultSchema, { default: isDefault })
}

export function setFavoriteWorkflow(
  id: number, isFavorite: boolean,
): Promise<SetFavoriteWorkflowResult> {
  return apiSend(`/comfytv/workflows/${id}/set_favorite`, 'POST',
    SetFavoriteWorkflowResultSchema, { favorite: isFavorite })
}

export function listFavoriteWorkflows(): Promise<FavoriteWorkflows> {
  return apiFetch('/comfytv/workflows/favorites', FavoriteWorkflowsSchema)
}

export function setHiddenWorkflow(
  id: number, hidden: boolean,
): Promise<SetHiddenWorkflowResult> {
  return apiSend(`/comfytv/workflows/${id}/set_hidden`, 'POST',
    SetHiddenWorkflowResultSchema, { hidden })
}

export function listServers(): Promise<z.infer<typeof ListServersSchema>> {
  return apiFetch('/comfytv/servers', ListServersSchema)
}

export function listServerStatus(): Promise<z.infer<typeof ListServerStatusSchema>> {
  return apiFetch('/comfytv/servers/status', ListServerStatusSchema)
}

export function createServer(
  input: { label: string; host: string; port: number },
): Promise<z.infer<typeof MutateServerSchema>> {
  return apiSend('/comfytv/servers', 'POST', MutateServerSchema, input)
}

export function updateServer(
  id: number,
  patch: Partial<{ label: string; host: string; port: number; enabled: boolean }>,
): Promise<z.infer<typeof MutateServerSchema>> {
  return apiSend(`/comfytv/servers/${id}`, 'PATCH', MutateServerSchema, patch)
}

export function deleteServer(id: number): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/servers/${id}`, 'DELETE', OkSchema)
}

export function testServer(
  input: { host: string; port: number },
): Promise<TestServerResult> {
  return apiSend('/comfytv/servers/test', 'POST', TestServerResultSchema, input)
}

export function fetchLocalCapabilities(): Promise<Capabilities> {
  return apiFetch('/comfytv/capabilities', CapabilitiesSchema)
}

export async function fetchRemoteCapabilities(
  host: string,
  port: number,
): Promise<RemoteCapabilityProbe> {
  try {
    const resp: Response = await app.api.fetchApi('/comfytv/servers/probe_capabilities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host, port }),
    })
    if (!resp.ok) return { installed: false, error: `HTTP ${resp.status}` }
    const data = await resp.json()
    if (!data || data.installed !== true) {
      return {
        installed: false,
        error: typeof data?.error === 'string' ? data.error : 'probe failed',
      }
    }
    const parsed = CapabilitiesSchema.safeParse(data.capabilities)
    if (!parsed.success) return { installed: false, error: 'unrecognized capabilities payload' }
    return { installed: true, capabilities: parsed.data }
  } catch (e) {
    return { installed: false, error: e instanceof Error ? e.message : String(e) }
  }
}

export function listResources(kind?: string): Promise<z.infer<typeof ListResourcesSchema>> {
  const q = kind ? `?kind=${encodeURIComponent(kind)}` : ''
  return apiFetch(`/comfytv/resources${q}`, ListResourcesSchema)
}

export function uploadResource(
  kind: string, file: File,
): Promise<z.infer<typeof MutateResourceSchema>> {
  const fd = new FormData()
  fd.append('kind', kind)
  fd.append('file', file)
  return apiFetch('/comfytv/resources', MutateResourceSchema, { method: 'POST', body: fd })
}

export function renameResource(
  id: number, name: string,
): Promise<z.infer<typeof MutateResourceSchema>> {
  return apiSend(`/comfytv/resources/${id}`, 'PATCH', MutateResourceSchema, { name })
}

export function deleteResource(id: number): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/resources/${id}`, 'DELETE', OkSchema)
}

export function listSkills(): Promise<z.infer<typeof ListSkillsSchema>> {
  return apiFetch('/comfytv/skills', ListSkillsSchema)
}

export function toggleSkill(
  name: string, enabled: boolean,
): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/skills/${encodeURIComponent(name)}`, 'PUT',
    OkSchema, { enabled })
}

export function importSkill(file: File): Promise<z.infer<typeof ImportSkillSchema>> {
  const fd = new FormData()
  fd.append('file', file)
  return apiFetch('/comfytv/skills/import', ImportSkillSchema,
    { method: 'POST', body: fd })
}

export function deleteSkill(name: string): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/skills/${encodeURIComponent(name)}`, 'DELETE',
    OkSchema)
}

export function fetchSettings(): Promise<z.infer<typeof ListSettingsSchema>> {
  return apiFetch('/comfytv/settings', ListSettingsSchema)
}

export function saveSettings(
  values: Record<string, SettingValue>,
): Promise<z.infer<typeof MutateSettingsSchema>> {
  return apiSend('/comfytv/settings', 'PUT', MutateSettingsSchema, { values })
}

export function runDbBackup(): Promise<BackupResult> {
  return apiSend('/comfytv/settings/backup', 'POST', BackupResultSchema)
}

export function listStagePresets(kind?: string): Promise<z.infer<typeof ListStagePresetsSchema>> {
  const query = kind ? `?kind=${encodeURIComponent(kind)}` : ''
  return apiFetch(`/comfytv/presets${query}`, ListStagePresetsSchema)
}

export function saveStagePreset(
  input: { kind: string; name: string; config: Record<string, unknown> },
): Promise<z.infer<typeof MutateStagePresetSchema>> {
  return apiSend('/comfytv/presets', 'POST', MutateStagePresetSchema, input)
}

export function updateStagePreset(
  id: number,
  patch: Partial<{ name: string; config: Record<string, unknown> }>,
): Promise<z.infer<typeof MutateStagePresetSchema>> {
  return apiSend(`/comfytv/presets/${id}`, 'PATCH', MutateStagePresetSchema, patch)
}

export function deleteStagePreset(id: number): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/presets/${id}`, 'DELETE', OkSchema)
}

export function fetchStageDefaults(
  nodeId: string,
): Promise<z.infer<typeof StageDefaultsSchema>> {
  return apiFetch(`/comfytv/stage_defaults?node_id=${encodeURIComponent(nodeId)}`, StageDefaultsSchema)
}

export function remoteRun(input: {
  server_id: number
  prompt: Record<string, unknown>
  target_node_id: string
  project_id: string
  stage_uid?: string | null
}): Promise<z.infer<typeof RemoteRunResultSchema>> {
  return apiSend('/comfytv/remote_run', 'POST', RemoteRunResultSchema, input)
}

export function listRemoteJobs(status?: string): Promise<z.infer<typeof ListRemoteJobsSchema>> {
  const q = status ? `?status=${encodeURIComponent(status)}` : ''
  return apiFetch(`/comfytv/remote_jobs${q}`, ListRemoteJobsSchema)
}

export function cancelRemoteJob(jobId: string): Promise<z.infer<typeof OkSchema>> {
  return apiSend(`/comfytv/remote_jobs/${encodeURIComponent(jobId)}/cancel`, 'POST', OkSchema)
}

export function getAsset(id: number | string): Promise<Asset | null> {
  return apiFetch(`/comfytv/assets/${encodeURIComponent(String(id))}`, AssetEnvelopeSchema)
    .then((r) => r.asset)
    .catch(() => null)
}

export function adoptAssets(): Promise<AdoptAssetsResult> {
  return apiSend('/comfytv/assets/adopt', 'POST', AdoptAssetsSchema)
}

export function proxyEnsure(
  url: string,
  opts: { create?: boolean; retry?: boolean } = {},
): Promise<ProxyEnsureResult> {
  return apiSend('/comfytv/proxy/ensure', 'POST', ProxyEnsureSchema, {
    url,
    ...(opts.create ? { create: true } : {}),
    ...(opts.retry ? { retry: true } : {}),
  })
}

export function fetchMediaInfo(url: string): Promise<MediaInfo> {
  return apiFetch(`/comfytv/media/info?url=${encodeURIComponent(url)}`, MediaInfoSchema)
}

export function fetchMediaInfoBatch(urls: string[]): Promise<Record<string, MediaInfo | null>> {
  return apiSend('/comfytv/media/info_batch', 'POST', MediaInfoBatchSchema, { urls })
    .then((d) => d.infos)
}

export function fetchLatestOutputsBatch(
  projectId: string,
  items: Array<{ stage_uid: string; output_type?: string | null }>,
) {
  return apiSend(
    `/comfytv/projects/${encodeURIComponent(projectId)}/outputs/latest_batch`,
    'POST',
    LatestOutputsBatchSchema,
    { items },
  ).then((d) => d.outputs)
}

export function midiEnsure(url: string): Promise<MidiEnsureResult> {
  return apiSend('/comfytv/midi/ensure', 'POST', MidiEnsureSchema, { url })
}

export function midiEvents(url: string): Promise<MidiEventsResult> {
  return apiSend('/comfytv/midi/events', 'POST', MidiEventsSchema, { url })
}

export function expressionEval(body: {
  expression: string
  duration?: number
  fps?: number
  rate?: number
  seed?: number
}): Promise<z.infer<typeof ExpressionEvalSchema>> {
  return apiSend('/comfytv/expression_eval', 'POST', ExpressionEvalSchema, body)
}

export function fxClipPreview(
  nodeId: string,
  params: Record<string, unknown>,
  video: string,
  t: number,
  window?: number,
): Promise<FxClipPreviewResult> {
  return apiSend('/comfytv/fx_preview', 'POST', FxClipPreviewSchema, {
    node_id: nodeId,
    params,
    video,
    t,
    ...(window !== undefined ? { window } : {}),
  })
}

export function fetchWorkflowConfig(kind: string, label: string): Promise<WorkflowConfig> {
  return apiFetch(
    `/comfytv/workflows/config?kind=${encodeURIComponent(kind)}&label=${encodeURIComponent(label)}`,
    WorkflowConfigSchema,
  )
}

export function saveCustomIo(
  workflowId: number,
  io: { inputs: unknown[]; outputs: unknown[] },
): Promise<CustomIoSaveResult> {
  return apiSend('/comfytv/workflows/config/custom_io', 'POST', CustomIoSaveResultSchema, {
    workflow_id: workflowId, ...io,
  })
}

export function duplicateWorkflow(workflowId: number, label: string): Promise<CustomIoSaveResult> {
  return apiSend(`/comfytv/workflows/${workflowId}/duplicate`, 'POST', CustomIoSaveResultSchema, { label })
}

export function expandWorkflow(workflowId: number, graph: unknown): Promise<CustomIoSaveResult> {
  return apiSend(`/comfytv/workflows/${workflowId}/expand`, 'POST', CustomIoSaveResultSchema, { graph })
}

export * from './schemas'
