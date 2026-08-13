import React from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'

const FlowEditor = dynamic(() => import('../components/workflow/FlowEditor'), { ssr: false })

export default function Page() {
  return (
    <div>
      <h1>AI Decision Flow — Phase 2</h1>
      <p>Visual editor below. Inngest integration available in /inngest.</p>
      <div style={{ marginTop: 20 }}>
        <Link href="/api/ping">API: /api/ping</Link>
      </div>
      <div style={{ marginTop: 24 }}>
        <FlowEditor />
      </div>
    </div>
  )
}
