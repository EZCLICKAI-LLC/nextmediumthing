import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORM_IDS } from '../../shared/platforms.ts'
import { connectors } from '../connectors/index.ts'
import { bad, int, text } from './util.ts'

const { businesses, accounts } = schema
export const businessRoutes = new Hono()

const COLORS = ['#2f9e73', '#c2572b', '#3b6fd4', '#b0489a', '#c79a1e', '#4a9bb5']

function fields(body: any) {
  const out: Record<string, string> = {}
  for (const k of ['name', 'description', 'audience', 'offer', 'voice', 'links'] as const) {
    if (k in body) out[k] = text(body[k], k === 'name' ? 80 : 4000)
  }
  if (typeof body.color === 'string' && /^#[0-9a-f]{6}$/i.test(body.color)) out.color = body.color
  return out
}

businessRoutes.get('/', (c) => c.json(db.select().from(businesses).orderBy(businesses.id).all()))

businessRoutes.post('/', async (c) => {
  const f = fields(await c.req.json())
  if (!f.name) throw bad('Give the business a name.')
  const count = db.select({ id: businesses.id }).from(businesses).all().length
  const row = db.insert(businesses).values({ color: COLORS[count % COLORS.length], ...f, name: f.name }).returning().get()
  // Every business gets a lot for each platform from day one.
  for (const platform of PLATFORM_IDS) db.insert(accounts).values({ businessId: row.id, platform }).run()
  return c.json(row)
})

/** Gives businesses made before a platform was added a lot for it. Run once at startup. */
export function ensureAccounts() {
  for (const b of db.select({ id: businesses.id }).from(businesses).all()) {
    for (const platform of PLATFORM_IDS) db.insert(accounts).values({ businessId: b.id, platform }).onConflictDoNothing().run()
  }
}

businessRoutes.patch('/:id', async (c) => {
  const id = int(c.req.param('id'))
  const f = fields(await c.req.json())
  if ('name' in f && !f.name) throw bad('Give the business a name.')
  const row = db.update(businesses).set(f).where(eq(businesses.id, id)).returning().get()
  if (!row) throw bad('That business no longer exists.', 404)
  return c.json(row)
})

businessRoutes.delete('/:id', async (c) => {
  const id = int(c.req.param('id'))
  // Forget the saved logins too, not just the rows.
  for (const a of db.select().from(accounts).where(eq(accounts.businessId, id)).all()) {
    await connectors[a.platform as keyof typeof connectors]?.disconnect(a.id).catch(() => undefined)
  }
  db.delete(businesses).where(eq(businesses.id, id)).run()
  return c.json({ ok: true })
})
