import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
export const tiktok = browserConnector({
  platform: 'tiktok',
  loginUrl: 'https://www.tiktok.com/login',
  siteUrl: 'https://www.tiktok.com',
  sessionCookie: 'sessionid',
})
