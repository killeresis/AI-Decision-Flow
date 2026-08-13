import { inngest } from '../client'

export const example = inngest.createFunction(
  {
    id: 'example',
    triggers: { event: 'example.event' },
  },
  async ({ event }) => {
    console.log('Received event', event)
    return { ok: true }
  },
)
