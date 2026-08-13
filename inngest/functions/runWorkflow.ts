import { NonRetriableError } from 'inngest'
import { inngest } from '../client'
import { getNextNodeId, getStartNodeId } from '../../lib/graph'
import { classifyYesNo } from '../../lib/openai'
import { createRun, getRun, updateRun } from '../../lib/runStore'
import type { Branch, GraphEdge, GraphNode } from '../../lib/types'

export const runWorkflow = inngest.createFunction(
  {
    id: 'run-workflow',
    triggers: { event: 'workflow/run' },
  },
  async ({ event, step }) => {
    const { runId, nodes, edges, input } = event.data as {
      runId: string
      nodes: GraphNode[]
      edges: GraphEdge[]
      input: unknown
    }

    if (!getRun(runId)) createRun(runId)

    let current = await step.run('find-start', async () => {
      const startId = getStartNodeId(nodes, edges)
      if (!startId) {
        updateRun(runId, { status: 'failed', error: 'No start node found' })
        throw new NonRetriableError('No start node found')
      }
      updateRun(runId, { current: startId })
      return startId
    })

    let stepIndex = 0
    while (current) {
      const nodeId = current
      const result = await step.run(`node-${stepIndex}-${nodeId}`, async () => {
        const node = nodes.find((n) => n.id === nodeId)
        if (!node) {
          updateRun(runId, { status: 'failed', current: nodeId, error: `Missing node ${nodeId}` })
          throw new NonRetriableError(`Missing node ${nodeId}`)
        }

        updateRun(runId, { current: nodeId })
        const prompt = node.data?.prompt || node.data?.title || ''

        let decision: Branch
        try {
          decision = await classifyYesNo(prompt, input)
        } catch (err) {
          updateRun(runId, {
            status: 'failed',
            current: nodeId,
            error: err instanceof Error ? err.message : 'Invalid model output',
          })
          throw new NonRetriableError('Invalid model output')
        }

        const existing = getRun(runId)
        const entry = {
          nodeId,
          title: node.data?.title,
          decision,
          ts: new Date().toISOString(),
        }
        updateRun(runId, {
          current: nodeId,
          visited: [...(existing?.visited ?? []), entry],
        })

        const nextId = getNextNodeId(edges, nodeId, decision)
        return { decision, nextId }
      })

      if (!result.nextId) {
        await step.run(`complete-${nodeId}`, async () => {
          updateRun(runId, { status: 'completed', current: null })
        })
        return { status: 'completed', lastNode: nodeId, decision: result.decision }
      }

      current = result.nextId
      stepIndex += 1
    }

    await step.run('complete', async () => {
      updateRun(runId, { status: 'completed', current: null })
    })
    return { status: 'completed' }
  },
)
