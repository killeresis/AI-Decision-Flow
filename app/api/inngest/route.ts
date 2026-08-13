import { serve } from 'inngest/next'
import { inngest } from '@/inngest/client'
import { example } from '@/inngest/functions/example'
import { runWorkflow } from '@/inngest/functions/runWorkflow'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [runWorkflow, example],
})
