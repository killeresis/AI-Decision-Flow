import { NextResponse } from 'next/server'
import { v4 as uuidv4 } from 'uuid'
import { processWorkflowRun } from '../../../../inngest/functions/runWorkflow'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { nodes, edges, input } = body
    const runId = uuidv4()

    // trigger processing in background
    processWorkflowRun({ runId, nodes, edges, input }).catch((err) => console.error('Run error', err))

    return NextResponse.json({ runId })
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
