import type { RunStatus } from './types'

const g = globalThis as typeof globalThis & { __aiDecisionRuns?: Map<string, RunStatus> }
const runs = g.__aiDecisionRuns ?? (g.__aiDecisionRuns = new Map())

export function createRun(id: string): RunStatus {
  const r: RunStatus = { id, status: 'running', current: null, visited: [] }
  runs.set(id, r)
  return r
}

export function updateRun(id: string, patch: Partial<RunStatus>): RunStatus | null {
  const r = runs.get(id)
  if (!r) return null
  const updated = Object.assign(r, patch)
  runs.set(id, updated)
  return updated
}

export function getRun(id: string): RunStatus | null {
  return runs.get(id) || null
}
