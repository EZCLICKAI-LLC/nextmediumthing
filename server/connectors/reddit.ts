import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
export const reddit = browserConnector({
  platform: 'reddit',
  loginUrl: 'https://www.reddit.com/login/',
  siteUrl: 'https://www.reddit.com',
  sessionCookie: 'reddit_session',
})
