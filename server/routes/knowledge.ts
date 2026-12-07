import { Hono } from 'hono'
import { and, desc, eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { bad, int, oneOf, optInt, platformOf, text } from './util.ts'

const { knowledge } = schema
export const knowledgeRoutes = new Hono()

const KINDS = ['fact', 'voice', 'playbook', 'learning', 'feedback'] as const
const STATUSES = ['active', 'proven', 'retired'] as const

knowledgeRoutes.get('/', (c) => {
  const q = c.req.query()
  const rows = db
    .select()
    .from(knowledge)
    .where(
      and(
        q.businessId ? eq(knowledge.businessId, int(q.businessId)) : undefined,
        q.platform ? eq(knowledge.platform, platformOf(q.platform)) : undefined,
        q.kind ? eq(knowledge.kind, oneOf(q.kind, KINDS, 'kind')) : undefined,
      ),
    )
    .orderBy(desc(knowledge.updatedAt))
    .all()
  return c.json(rows)
})

knowledgeRoutes.post('/', async (c) => {
  const b = await c.req.json()
  const body = text(b.body)
  if (!body) throw bad('Write something for the brain to remember.')
  const businessId = optInt(b.businessId)
  const platform = b.platform ? platformOf(b.platform) : null
  const row = db
    .insert(knowledge)
    .values({
      scope: platform ? 'platform' : businessId ? 'business' : 'global',
      businessId,
      platform,
      kind: oneOf(b.kind ?? 'fact', KINDS, 'kind'),
      title: text(b.title, 200),
      body,
      source: 'you',
    })
    .returning()
    .get()
  return c.json(row)
})

knowledgeRoutes.patch('/:id', async (c) => {
  const id = int(c.req.param('id'))
  const b = await c.req.json()
  const patch: Partial<typeof knowledge.$inferInsert> = { updatedAt: new Date().toISOString() }
  if ('title' in b) patch.title = text(b.title, 200)
  if ('body' in b) {
    patch.body = text(b.body)
    if (!patch.body) throw bad('Write something for the brain to remember.')
  }
  if ('status' in b) patch.status = oneOf(b.status, STATUSES, 'status')
  const row = db.update(knowledge).set(patch).where(eq(knowledge.id, id)).returning().get()
  if (!row) throw bad('That entry no longer exists.', 404)
  return c.json(row)
})

knowledgeRoutes.delete('/:id', (c) => {
  db.delete(knowledge).where(eq(knowledge.id, int(c.req.param('id')))).run()
  return c.json({ ok: true })
})
