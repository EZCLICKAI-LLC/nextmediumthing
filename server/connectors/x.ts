import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
export const x = browserConnector({
  platform: 'x',
  loginUrl: 'https://x.com/i/flow/login',
  siteUrl: 'https://x.com',
  sessionCookie: 'auth_token',
})
