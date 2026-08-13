import { inngest } from 'inngest/next'

export const example = inngest.createFunction('Example', 'example.event', async ({ event }) => {
  console.log('Received event', event)
  return { ok: true }
})
