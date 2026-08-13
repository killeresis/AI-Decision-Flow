import { NextResponse } from 'next/server'
import { inngest } from '@/inngest/client'
import { validateGraph } from '@/lib/graph'
import { createRun } from '@/lib/runStore'
import type { GraphEdge, GraphNode } from '@/lib/types'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const nodes = (body.nodes ?? []) as GraphNode[]
    const edges = (body.edges ?? []) as GraphEdge[]
    const input = body.input

    const issues = validateGraph(nodes, edges)
    if (issues.length > 0) {
      return NextResponse.json({ error: issues[0].message, issues }, { status: 400 })
    }

    const runId = crypto.randomUUID()
    createRun(runId)

    await inngest.send({
      name: 'workflow/run',
      data: { runId, nodes, edges, input },
    })

    return NextResponse.json({ runId })
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
