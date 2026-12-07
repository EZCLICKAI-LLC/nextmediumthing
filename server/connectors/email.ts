import { NotSetUpYet, type Connector } from './types.ts'

/**
 * Cold email is written by Martha (see server/martha). She drafts; she never sends. So
 * "connected" here means Martha is set up for the business; the routes handle that
 * directly, and sending stays with the owner until a sending tool is approved and added.
 */
const NO_SENDING = 'Martha writes the emails; you send them yourself for now. Mark each one as sent in the queue.'

export const email: Connector = {
  platform: 'email',
  async connect() {
    throw new NotSetUpYet('Set up Martha for this business instead.')
  },
  async checkSession() {
    return false
  },
  async disconnect() {},
  async publish() {
    throw new NotSetUpYet(NO_SENDING)
  },
  async fetchMetrics() {
    throw new NotSetUpYet('Enter sent and reply counts on the post office in the city.')
  },
}
