import { chromium, type BrowserContext } from 'playwright-core'
import { rm } from 'node:fs/promises'
import path from 'node:path'
import { DATA_DIR } from '../db/client.ts'
import type { PlatformId } from '../../shared/platforms.ts'
import { NotSetUpYet, type ConnectProgress, type Connector } from './types.ts'

const PROFILES = path.join(DATA_DIR, 'browser-profiles')

/** Each account gets its own Chrome profile folder, so logins never mix between businesses. */
export function profileDir(accountId: number): string {
  if (!Number.isInteger(accountId) || accountId <= 0) throw new Error('Bad account id')
  return path.join(PROFILES, `account-${accountId}`)
}

const open = new Map<number, BrowserContext>()

async function launch(accountId: number, headless: boolean): Promise<BrowserContext> {
  if (open.has(accountId)) throw new Error('A browser window for this account is already open. Close it first.')
  try {
    const ctx = await chromium.launchPersistentContext(profileDir(accountId), {
      channel: 'chrome', // the Chrome already installed on this machine
      headless,
      viewport: null,
      // Sign-in pages (Google especially) refuse browsers that announce themselves as automated.
      ignoreDefaultArgs: ['--enable-automation'],
      args: ['--disable-blink-features=AutomationControlled', '--no-first-run', '--no-default-browser-check'],
    })
    open.set(accountId, ctx)
    ctx.on('close', () => open.delete(accountId))
    return ctx
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    if (/chrome.*(not found|is not installed)|executable doesn't exist/i.test(msg)) {
      throw new Error('Google Chrome is needed to connect accounts and was not found on this machine.')
    }
    throw new Error(`Could not open Chrome: ${msg.split('\n')[0]}`)
  }
}

export interface BrowserPlatform {
  platform: PlatformId
  /** Where the owner signs in. */
  loginUrl: string
  /** A page on the site, used to scope the cookie lookup. */
  siteUrl: string
  /** The cookie the site sets only while someone is signed in. */
  sessionCookie: string
}

async function hasSession(ctx: BrowserContext, p: BrowserPlatform): Promise<boolean> {
  const cookies = await ctx.cookies(p.siteUrl)
  const now = Date.now() / 1000
  return cookies.some((c) => c.name === p.sessionCookie && c.value && (c.expires === -1 || c.expires > now))
}

/** Closes a connect window that is still open (the owner cancelled, or the hub is shutting down). */
export async function closeWindow(accountId: number) {
  await open.get(accountId)?.close().catch(() => undefined)
}
export async function closeAllWindows() {
  await Promise.all([...open.keys()].map(closeWindow))
}

const CONNECT_TIMEOUT_MS = 10 * 60_000

/**
 * A connector that works through a real Chrome window. Signing in is done by the owner,
 * by hand; the hub only notices that it happened and keeps the profile folder. It never
 * sees or stores a password.
 */
export function browserConnector(p: BrowserPlatform): Connector {
  return {
    platform: p.platform,

    async connect(accountId, onProgress: (s: ConnectProgress) => void) {
      const ctx = await launch(accountId, false)
      let closed = false
      ctx.on('close', () => (closed = true))
      try {
        const page = ctx.pages()[0] ?? (await ctx.newPage())
        await page.goto(p.loginUrl, { waitUntil: 'domcontentloaded' }).catch(() => undefined)
        onProgress('waiting')
        const deadline = Date.now() + CONNECT_TIMEOUT_MS
        while (!closed && Date.now() < deadline) {
          if (await hasSession(ctx, p).catch(() => false)) {
            onProgress('connected')
            // Leave the window up briefly so the sign-in visibly finishes and cookies are written.
            await new Promise((r) => setTimeout(r, 4000))
            return true
          }
          await new Promise((r) => setTimeout(r, 1500))
        }
        onProgress('closed')
        return false
      } finally {
        if (!closed) await ctx.close().catch(() => undefined)
      }
    },

    async checkSession(accountId) {
      const ctx = await launch(accountId, true)
      try {
        return await hasSession(ctx, p)
      } finally {
        await ctx.close().catch(() => undefined)
      }
    },

    async disconnect(accountId) {
      await closeWindow(accountId)
      await rm(profileDir(accountId), { recursive: true, force: true })
    },

    async publish() {
      throw new NotSetUpYet(`Posting is not set up yet. It gets built once this platform's posting style is trained.`)
    },

    async fetchMetrics() {
      throw new NotSetUpYet(`Reading results is not set up yet for this platform.`)
    },
  }
}
