import { Hono } from 'hono'
import { readFolder, saveFile, setUp, status, voiceFromSamples } from '../igagent/index.ts'
import { auditPosts, markSlot, postsWithViews, parseCaptures, planWeek, readAudit, readCaptures, readPlan, readTrends, researchTrends, saveCaptures, slotTime } from '../igagent/research.ts'
import { draftPosts } from '../brain/jobs/draft.ts'
import { bad, int, text } from './util.ts'

export const igRoutes = new Hono()

igRoutes.get('/', (c) => c.json(status()))

/** A business's Instagram agent folder: its voice profile and the owner's notes. */
igRoutes.get('/business/:id', (c) => c.json(readFolder(int(c.req.param('id')))))

igRoutes.post('/business/:id/setup', (c) => {
  const id = int(c.req.param('id'))
  setUp(id)
  return c.json(readFolder(id))
})

/** Drafts a voice profile from the owner's own posts. Not saved: the owner reviews it first. */
igRoutes.post('/business/:id/voice-from-samples', async (c) => {
  const b = await c.req.json()
  return c.json({ voice: await voiceFromSamples(int(c.req.param('id')), text(b.samples, 30_000)) })
})

for (const file of ['voice', 'notes'] as const) {
  igRoutes.put(`/business/:id/${file}`, async (c) => {
    const b = await c.req.json()
    if (typeof b.text !== 'string' || b.text.length > 200_000) throw bad('Send the file text.')
    if (file === 'voice' && !b.text.trim()) throw bad("The voice file can't be empty: every draft is written from it.")
    return c.json(saveFile(int(c.req.param('id')), file, b.text))
  })
}

/** The weekly plan, the last audit, the trend research and the reels captured for it. */
igRoutes.get('/business/:id/research', (c) => {
  const id = int(c.req.param('id'))
  return c.json({ plan: readPlan(id), audit: readAudit(id), trends: readTrends(id), captures: readCaptures(id), postsWithViews: postsWithViews(id) })
})

igRoutes.post('/business/:id/plan', async (c) => {
  const b = await c.req.json()
  return c.json(await planWeek(int(c.req.param('id')), { happened: text(b.happened, 6000), accounts: text(b.accounts, 3000) }))
})

/** Writes the draft for one slot of the plan, timed for that slot. */
igRoutes.post('/business/:id/plan/:index/draft', async (c) => {
  const id = int(c.req.param('id'))
  const index = int(c.req.param('index'))
  const slot = readPlan(id)?.slots[index]
  if (!slot || !['reel', 'carousel', 'post'].includes(slot.format)) throw bad('That day has no post planned.', 404)
  const rows = await draftPosts({
    businessId: id,
    platform: 'instagram',
    brief: `${slot.angle}${slot.type ? ` (this week's ${slot.type.toUpperCase()} post)` : ''}`,
    instagram: { format: slot.format as 'reel' | 'carousel' | 'post', formula: slot.formula || undefined, scheduledAt: slotTime(slot) },
  })
  if (rows[0]) markSlot(id, index, rows[0].id)
  return c.json(rows)
})

igRoutes.post('/business/:id/audit', async (c) => {
  const b = await c.req.json()
  return c.json(await auditPosts(int(c.req.param('id')), { insights: text(b.insights, 30_000) }))
})

igRoutes.put('/business/:id/captures', async (c) => {
  const b = await c.req.json()
  if (!Array.isArray(b.rows)) throw bad('Send the rows.')
  return c.json(saveCaptures(int(c.req.param('id')), b.rows))
})

igRoutes.post('/business/:id/captures/parse', async (c) => {
  const b = await c.req.json()
  return c.json({ rows: await parseCaptures(int(c.req.param('id')), text(b.notes, 30_000)) })
})

igRoutes.post('/business/:id/trends', async (c) => c.json(await researchTrends(int(c.req.param('id')))))
