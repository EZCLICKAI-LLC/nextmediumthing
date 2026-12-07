import { Hono } from 'hono'
import { desc, eq, isNull } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { getEngine } from '../brain/engine.ts'
import { chat } from '../brain/jobs/chat.ts'
import { draftPosts } from '../brain/jobs/draft.ts'
import { analyzeResults } from '../brain/jobs/analyze.ts'
import { weeklyReview } from '../brain/jobs/weeklyReview.ts'
import { Skip } from '../brain/runs.ts'
import { getSettings, saveSettings } from '../settings.ts'
import { runDailyLoop } from '../scheduler.ts'
import { bad, int, oneOf, optInt, platformOf, text } from './util.ts'

const { chatMessages, brainRuns } = schema
export const brainRoutes = new Hono()

brainRoutes.get('/chat', (c) => {
  const businessId = optInt(c.req.query('businessId'))
  const scope = businessId === null ? isNull(chatMessages.businessId) : eq(chatMessages.businessId, businessId)
  return c.json(db.select().from(chatMessages).where(scope).orderBy(desc(chatMessages.id)).limit(100).all().reverse())
})

brainRoutes.post('/chat', async (c) => {
  const b = await c.req.json()
  const message = text(b.message, 8000)
  if (!message) throw bad('Type a message first.')
  return c.json(await chat(optInt(b.businessId), message))
})

brainRoutes.delete('/chat', (c) => {
  const businessId = optInt(c.req.query('businessId'))
  db.delete(chatMessages).where(businessId === null ? isNull(chatMessages.businessId) : eq(chatMessages.businessId, businessId)).run()
  return c.json({ ok: true })
})

brainRoutes.post('/draft', async (c) => {
  const b = await c.req.json()
  const rows = await draftPosts({
    businessId: int(b.businessId, 'business'),
    platform: platformOf(b.platform),
    count: Number(b.count) || 1,
    brief: text(b.brief, 2000),
    email:
      b.email && typeof b.email === 'object'
        ? {
            scenario: oneOf(b.email.scenario ?? 'first_touch', ['first_touch', 'follow_up', 'reply'] as const, 'kind of email'),
            prospect: text(b.email.prospect, 4000),
            theirMessage: text(b.email.theirMessage, 6000) || undefined,
            thread: text(b.email.thread, 12000) || undefined,
          }
        : undefined,
    instagram:
      b.instagram && typeof b.instagram === 'object'
        ? {
            format: b.instagram.format ? oneOf(b.instagram.format, ['reel', 'post', 'carousel', 'story'] as const, 'format') : undefined,
            keywords: text(b.instagram.keywords, 300).split(',').map((k: string) => k.trim()).filter(Boolean),
            seconds: Number(b.instagram.seconds) > 0 ? Math.min(180, Math.round(Number(b.instagram.seconds))) : undefined,
            formula: text(b.instagram.formula, 80) || undefined,
          }
        : undefined,
    reddit:
      b.reddit && typeof b.reddit === 'object'
        ? {
            type: b.reddit.type ? oneOf(b.reddit.type, ['post', 'comment'] as const, 'kind of Reddit draft') : undefined,
            subreddit: text(b.reddit.subreddit, 100) || undefined,
            thread: text(b.reddit.thread, 12000) || undefined,
          }
        : undefined,
  })
  return c.json(rows)
})

brainRoutes.post('/analyze', async (c) => {
  const b = await c.req.json()
  try {
    return c.json(await analyzeResults(int(b.businessId, 'business'), platformOf(b.platform)))
  } catch (e) {
    if (e instanceof Skip) throw bad(e.message, 409)
    throw e
  }
})

brainRoutes.post('/score-week', async (c) => {
  const b = await c.req.json().catch(() => ({}))
  const week = typeof b.week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.week) ? b.week : undefined
  return c.json(await weeklyReview(week))
})

brainRoutes.post('/daily', async (c) => c.json(await runDailyLoop()))

brainRoutes.get('/runs', (c) => c.json(db.select().from(brainRuns).orderBy(desc(brainRuns.id)).limit(100).all()))

brainRoutes.get('/settings', (c) => c.json({ ...getSettings(), engine: getEngine().name }))
brainRoutes.patch('/settings', async (c) => {
  const b = await c.req.json()
  const patch: { dailyLoop?: boolean; dailyHour?: number } = {}
  if ('dailyLoop' in b) patch.dailyLoop = !!b.dailyLoop
  if ('dailyHour' in b) patch.dailyHour = Number(b.dailyHour)
  return c.json({ ...saveSettings(patch), engine: getEngine().name })
})
