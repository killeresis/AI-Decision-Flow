import './globals.css'
import React from 'react'

export const metadata = {
  title: 'AI Decision Flow',
  description: 'Phase 1 scaffold'
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main style={{ padding: 24 }}>{children}</main>
      </body>
    </html>
  )
}
