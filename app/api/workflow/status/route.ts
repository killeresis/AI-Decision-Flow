import { NextResponse } from 'next/server'
import { getRun } from '@/lib/runStore'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const runId = url.searchParams.get('runId')
  if (!runId) return NextResponse.json({ error: 'runId required' }, { status: 400 })
  const r = getRun(runId)
  if (!r) return NextResponse.json({ error: 'not found' }, { status: 404 })
  return NextResponse.json(r)
}
