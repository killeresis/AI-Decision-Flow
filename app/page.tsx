import React from 'react'
import Link from 'next/link'

export default function Page() {
  return (
    <div>
      <h1>AI Decision Flow — Phase 1</h1>
      <p>UI loaded. Inngest integration available in /inngest.</p>
      <div style={{ marginTop: 20 }}>
        <Link href="/api/ping">API: /api/ping</Link>
      </div>
    </div>
  )
}
