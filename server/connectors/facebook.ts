import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
export const facebook = browserConnector({
  platform: 'facebook',
  loginUrl: 'https://www.facebook.com/login',
  siteUrl: 'https://www.facebook.com',
  sessionCookie: 'c_user',
})
