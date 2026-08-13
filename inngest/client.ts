import Inngest from 'inngest'

const inngestClient = Inngest(
  process.env.INNGEST_EVENT_KEY || process.env.INNGEST_SIGNING_KEY || ''
)

export default inngestClient
