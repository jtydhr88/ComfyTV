export function registerJobOwner(app: any, promptId: string): void {
  const stores = app?.extensionManager?._p?._s
  const workflow = stores?.get('workflow')?.activeWorkflow
  if (workflow) stores.get('execution')?.registerJobOwner?.(promptId, workflow)
}
