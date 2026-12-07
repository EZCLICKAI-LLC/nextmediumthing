import { Hono } from 'hono'
import { eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORMS } from '../../shared/platforms.ts'
import { bad, int, platformOf, text } from './util.ts'

const { goals } = schema
export const goalRoutes = new Hono()

goalRoutes.get('/', (c) => c.json(db.select().from(goals).orderBy(goals.id).all()))

/** Sets (or replaces) the weekly target for one metric on one platform. */
goalRoutes.put('/', async (c) => {
  const b = await c.req.json()
  const businessId = int(b.businessId, 'business')
  const platform = platformOf(b.platform)
  const metric = String(b.metric)
  if (!PLATFORMS[platform].metrics.some((m) => m.id === metric)) throw bad('That metric does not exist on this platform.')
  const target = Number(b.target)
  if (!Number.isFinite(target) || target <= 0) throw bad('Enter a weekly target above zero.')
  const note = text(b.note, 300)
  const row = db
    .insert(goals)
    .values({ businessId, platform, metric, target, note })
    .onConflictDoUpdate({ target: [goals.businessId, goals.platform, goals.metric], set: { target, note } })
    .returning()
    .get()
  return c.json(row)
})

goalRoutes.delete('/:id', (c) => {
  db.delete(goals).where(eq(goals.id, int(c.req.param('id')))).run()
  return c.json({ ok: true })
})
