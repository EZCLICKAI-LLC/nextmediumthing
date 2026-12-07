import { browserConnector } from './browser.ts'

// Sign-in and session check work today. Posting Shorts and reading results are added
// for this platform once its playbook is trained (see Connector in types.ts).
// YouTube signs in with a Google account; the YouTube sign-in handler sets LOGIN_INFO.
export const youtube = browserConnector({
  platform: 'youtube',
  loginUrl:
    'https://accounts.google.com/ServiceLogin?service=youtube&continue=' +
    encodeURIComponent('https://www.youtube.com/signin?action_handle_signin=true&next=' + encodeURIComponent('https://studio.youtube.com/')),
  siteUrl: 'https://www.youtube.com',
  sessionCookie: 'LOGIN_INFO',
})
