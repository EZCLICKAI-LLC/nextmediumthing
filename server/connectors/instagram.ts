import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
export const instagram = browserConnector({
  platform: 'instagram',
  loginUrl: 'https://www.instagram.com/accounts/login/',
  siteUrl: 'https://www.instagram.com',
  sessionCookie: 'sessionid',
})
