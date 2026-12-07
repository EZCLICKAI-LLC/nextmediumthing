import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORMS, type PlatformId } from '../../shared/platforms.ts'
import { connectors } from '../connectors/index.ts'
import { closeWindow } from '../connectors/browser.ts'
import { bad, int, oneOf, text } from './util.ts'
import { projectOf, setUpProject } from '../martha/index.ts'
import { getSettings, saveSettings } from '../settings.ts'
import { followsInstagram } from '../brain/jobs/mirror.ts'

const { accounts } = schema
export const connectionRoutes = new Hono()

function load(id: number) {
  const a = db.select().from(accounts).where(eq(accounts.id, id)).get()
  if (!a) throw bad('That account no longer exists.', 404)
  return a
}
const set = (id: number, patch: Partial<typeof accounts.$inferInsert>) => db.update(accounts).set(patch).where(eq(accounts.id, id)).returning().get()

const withFollow = (a: typeof accounts.$inferSelect) => (a.platform === 'facebook' ? { ...a, followsInstagram: followsInstagram(a.businessId) } : a)

connectionRoutes.get('/', (c) => c.json(db.select().from(accounts).orderBy(accounts.id).all().map(withFollow)))

connectionRoutes.patch('/:id', async (c) => {
  const id = int(c.req.param('id'))
  load(id)
  const body = await c.req.json()
  const patch: Partial<typeof accounts.$inferInsert> = {}
  if ('handle' in body) patch.handle = text(body.handle, 80)
  if ('autonomy' in body) patch.autonomy = oneOf(body.autonomy, ['approve', 'auto'] as const, 'autonomy setting')
  const account = Object.keys(patch).length ? set(id, patch) : load(id)
  if ('followsInstagram' in body && account.platform === 'facebook') {
    saveSettings({ facebookFollowsIg: { ...getSettings().facebookFollowsIg, [String(account.businessId)]: !!body.followsInstagram } })
  }
  return c.json(withFollow(account))
})

/** Opens the sign-in window and returns right away; the page polls the account's status. */
connectionRoutes.post('/:id/connect', (c) => {
  const id = int(c.req.param('id'))
  const a = load(id)
  const platform = a.platform as PlatformId
  // Cold email: "connecting" means setting Martha up for this business. Her files are on disk, so it is instant.
  if (platform === 'email') {
    setUpProject(a.businessId)
    const stamp = new Date().toISOString()
    return c.json(set(id, { status: 'connected', connectedAt: a.connectedAt ?? stamp, lastCheckedAt: stamp }))
  }
  if (!PLATFORMS[platform].browser) throw bad('This platform has no sign-in yet.')
  if (a.status === 'connecting') throw bad('The sign-in window for this account is already open.', 409)
  const before = a.status
  set(id, { status: 'connecting' })
  const stamp = () => new Date().toISOString()
  connectors[platform]
    .connect(id, (p) => {
      if (p === 'connected') set(id, { status: 'connected', connectedAt: stamp(), lastCheckedAt: stamp() })
    })
    .then((ok) => {
      // Closed without signing in: go back to how things were.
      if (!ok) set(id, { status: before })
    })
    .catch((e) => {
      console.error(`[connect ${platform}]`, e instanceof Error ? e.message : e)
      set(id, { status: before })
    })
  return c.json(load(id))
})

connectionRoutes.post('/:id/cancel', async (c) => {
  const id = int(c.req.param('id'))
  load(id)
  await closeWindow(id)
  // The connect call notices the closed window a moment later and restores the status; wait for that.
  for (let i = 0; i < 20 && load(id).status === 'connecting'; i++) await new Promise((r) => setTimeout(r, 150))
  return c.json(load(id))
})

/** Checks that a saved login still works. */
connectionRoutes.post('/:id/check', async (c) => {
  const id = int(c.req.param('id'))
  const a = load(id)
  if (a.status === 'connecting') throw bad('Finish or close the sign-in window first.', 409)
  if (a.status === 'not_connected') return c.json(a)
  const ok = a.platform === 'email' ? projectOf(a.businessId) !== null : await connectors[a.platform as PlatformId].checkSession(id)
  return c.json(set(id, { status: ok ? 'connected' : 'expired', lastCheckedAt: new Date().toISOString() }))
})

connectionRoutes.post('/:id/disconnect', async (c) => {
  const id = int(c.req.param('id'))
  const a = load(id)
  // For cold email this only switches Martha off for the business; her project files are kept.
  await connectors[a.platform as PlatformId].disconnect(id)
  return c.json(set(id, { status: 'not_connected', connectedAt: null, lastCheckedAt: null }))
})

/** A "connecting" status cannot survive a restart: the window it referred to is gone. */
export function resetStuckConnections() {
  for (const a of db.select().from(accounts).where(eq(accounts.status, 'connecting')).all()) {
    // If it had been connected before, mark it for a re-check rather than forgetting the login.
    set(a.id, { status: a.connectedAt ? 'expired' : 'not_connected' })
  }
}
