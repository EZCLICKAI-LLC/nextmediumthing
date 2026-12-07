import { Hono } from 'hono'
import { and, desc, eq, isNull, or } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORMS, weekStart } from '../../shared/platforms.ts'
import { cityState, judgedMetric } from '../scoring/cityState.ts'
import { postResults, weeklySeries } from '../scoring/data.ts'
import { bestTimes } from '../scoring/timing.ts'
import { isTrained } from '../brain/context.ts'
import { bad, int, platformOf } from './util.ts'

const { metricSnapshots, buildingXp, contentItems, knowledge, accounts, goals } = schema
export const cityRoutes = new Hono()

cityRoutes.get('/city', (c) => c.json(cityState()))

/** Everything shown when a building is opened. */
cityRoutes.get('/platform/:businessId/:platform', (c) => {
  const businessId = int(c.req.param('businessId'), 'business')
  const platform = platformOf(c.req.param('platform'))
  const { metric, target } = judgedMetric(businessId, platform)
  const items = db.select().from(contentItems).where(and(eq(contentItems.businessId, businessId), eq(contentItems.platform, platform))).all()
  const since = new Date(Date.now() - 90 * 86400_000).toISOString()
  return c.json({
    account: db.select().from(accounts).where(and(eq(accounts.businessId, businessId), eq(accounts.platform, platform))).get() ?? null,
    trained: isTrained(businessId, platform),
    metric,
    target,
    goals: db.select().from(goals).where(and(eq(goals.businessId, businessId), eq(goals.platform, platform))).all(),
    series: Object.fromEntries(PLATFORMS[platform].metrics.map((m) => [m.id, weeklySeries(businessId, platform, m.id).slice(-12)])),
    xpWeeks: db.select().from(buildingXp).where(and(eq(buildingXp.businessId, businessId), eq(buildingXp.platform, platform))).orderBy(desc(buildingXp.weekStart)).limit(12).all(),
    queue: {
      pending: items.filter((i) => i.status === 'pending').length,
      approved: items.filter((i) => i.status === 'approved').length,
      posted: items.filter((i) => i.status === 'posted').length,
    },
    learnings: db
      .select()
      .from(knowledge)
      .where(
        and(
          eq(knowledge.kind, 'learning'),
          eq(knowledge.platform, platform),
          or(isNull(knowledge.businessId), eq(knowledge.businessId, businessId)),
          or(eq(knowledge.status, 'active'), eq(knowledge.status, 'proven')),
        ),
      )
      .orderBy(desc(knowledge.updatedAt))
      .limit(8)
      .all(),
    bestTimes: bestTimes(postResults(businessId, platform, metric, since)).slice(0, 3),
    thisWeek: weekStart(),
  })
})

/** Enter a week's whole-account numbers by hand (until the hub reads them itself). */
cityRoutes.post('/metrics/week', async (c) => {
  const b = await c.req.json()
  const businessId = int(b.businessId, 'business')
  const platform = platformOf(b.platform)
  const week = typeof b.weekStart === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.weekStart) ? weekStart(new Date(`${b.weekStart}T12:00:00`)) : weekStart()
  let saved = 0
  for (const m of PLATFORMS[platform].metrics) {
    const raw = b.values?.[m.id]
    if (raw === '' || raw === null || raw === undefined) continue
    const value = Number(raw)
    if (!Number.isFinite(value) || value < 0) throw bad(`${m.label} should be a number, zero or more.`)
    db.insert(metricSnapshots).values({ businessId, platform, weekStart: week, metric: m.id, value }).run()
    saved++
  }
  if (!saved) throw bad('Enter at least one number.')
  return c.json({ saved, weekStart: week })
})

/** Enter one post's result by hand. */
cityRoutes.post('/metrics/post', async (c) => {
  const b = await c.req.json()
  const item = db.select().from(contentItems).where(eq(contentItems.id, int(b.contentItemId, 'post'))).get()
  if (!item || item.status !== 'posted' || !item.postedAt) throw bad('Results can be added once a post is marked as posted.', 409)
  const platform = platformOf(item.platform)
  const metric = String(b.metric ?? judgedMetric(item.businessId, platform).metric)
  if (!PLATFORMS[platform].metrics.some((m) => m.id === metric)) throw bad('That metric does not exist on this platform.')
  const value = Number(b.value)
  if (!Number.isFinite(value) || value < 0) throw bad('Enter a number, zero or more.')
  db.insert(metricSnapshots)
    .values({ businessId: item.businessId, platform, contentItemId: item.id, weekStart: weekStart(new Date(item.postedAt)), metric, value })
    .run()
  return c.json({ ok: true })
})

/** Latest result per posted item, for showing next to posts. */
cityRoutes.get('/metrics/posts', (c) => {
  const rows = db.select().from(metricSnapshots).orderBy(metricSnapshots.id).all().filter((r) => r.contentItemId !== null)
  const out: Record<number, { metric: string; value: number }> = {}
  for (const r of rows) out[r.contentItemId!] = { metric: r.metric, value: r.value }
  return c.json(out)
})
