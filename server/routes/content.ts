import { Hono } from 'hono'
import { and, desc, eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORMS, type PlatformId } from '../../shared/platforms.ts'
import { bad, int, oneOf, platformOf, text, when } from './util.ts'
import { addOwnerNote, judgeItem } from '../martha/index.ts'
import { recheckReddit, type RedditMeta } from '../martha/reddit.ts'
import { mirrorLater } from '../brain/jobs/mirror.ts'
import { addOwnerNote as addIgNote, humanizeItem, logApproved, parseMeta as igMeta, recheck } from '../igagent/index.ts'

const { contentItems, knowledge } = schema
export const contentRoutes = new Hono()

const STATUSES = ['pending', 'approved', 'posted', 'rejected', 'failed'] as const
type Item = typeof contentItems.$inferSelect

function load(id: number): Item {
  const row = db.select().from(contentItems).where(eq(contentItems.id, id)).get()
  if (!row) throw bad('That item no longer exists.', 404)
  return row
}
const save = (id: number, patch: Partial<typeof contentItems.$inferInsert>) =>
  db.update(contentItems).set({ ...patch, updatedAt: new Date().toISOString() }).where(eq(contentItems.id, id)).returning().get()

/** What you do with a draft is the brain's best teacher, so every decision is kept as feedback. */
function remember(item: Item, title: string, body: string) {
  // Martha's drafts: the verdict goes into her project notes, which she reads before every email.
  if (item.createdBy === 'martha') return addOwnerNote(item.businessId, `**${title}.** ${body}`)
  // The Instagram agent's drafts: the verdict goes into that business's notes, which it reads every time.
  if (item.createdBy === 'igagent') return addIgNote(item.businessId, `**${title}.** ${body}`)
  if (item.createdBy !== 'brain') return
  db.insert(knowledge)
    .values({ scope: 'platform', businessId: item.businessId, platform: item.platform, kind: 'feedback', title, body, source: 'you' })
    .run()
}
const quote = (s: string) => `"""${s.length > 700 ? s.slice(0, 700) + '…' : s}"""`

contentRoutes.get('/', (c) => {
  const q = c.req.query()
  const rows = db
    .select()
    .from(contentItems)
    .where(
      and(
        q.businessId ? eq(contentItems.businessId, int(q.businessId)) : undefined,
        q.platform ? eq(contentItems.platform, platformOf(q.platform)) : undefined,
        q.status ? eq(contentItems.status, oneOf(q.status, STATUSES, 'status')) : undefined,
      ),
    )
    .orderBy(desc(contentItems.id))
    .limit(500)
    .all()
  return c.json(rows)
})

/** A post you wrote yourself. It skips approval because you are the approver. */
contentRoutes.post('/', async (c) => {
  const b = await c.req.json()
  const body = text(b.body)
  if (!body) throw bad('Write the post first.')
  const platform = platformOf(b.platform)
  const row = db
    .insert(contentItems)
    .values({
      businessId: int(b.businessId, 'business'),
      platform,
      kind: platform === 'email' ? 'email' : 'post',
      title: text(b.title, 200),
      body,
      topic: text(b.topic, 80),
      status: 'approved',
      scheduledAt: when(b.scheduledAt),
      createdBy: 'you',
    })
    .returning()
    .get()
  mirrorLater(row)
  return c.json(row)
})

contentRoutes.patch('/:id', async (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.status === 'posted') throw bad('This has already been posted.', 409)
  const b = await c.req.json()
  const patch: Partial<typeof contentItems.$inferInsert> = {}
  if ('title' in b) patch.title = text(b.title, 200)
  if ('topic' in b) patch.topic = text(b.topic, 80)
  if ('body' in b) {
    patch.body = text(b.body)
    if (!patch.body) throw bad('The post cannot be empty.')
  }
  if ('scheduledAt' in b) patch.scheduledAt = when(b.scheduledAt)
  save(id, patch)
  // Instagram drafts: run the caption checks again on the edited text.
  if (patch.body && igMeta(item.meta)) recheck(id)
  if (patch.body) recheckRedditItem(id)
  return c.json(load(id))
})

/** Martha's Reddit drafts: run the link, vote and disclosure checks again on the edited text. */
function recheckRedditItem(id: number) {
  const item = load(id)
  let meta: RedditMeta
  try {
    meta = JSON.parse(item.meta || 'null')
  } catch {
    return
  }
  if (!meta?.marthaReddit) return
  const name = db.select().from(schema.businesses).where(eq(schema.businesses.id, item.businessId)).get()?.name ?? ''
  save(id, { meta: JSON.stringify(recheckReddit(meta, item.body, name)) })
}

/** Approve a draft, optionally with your edits and a time to post. */
contentRoutes.post('/:id/approve', async (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.status !== 'pending' && item.status !== 'rejected') throw bad('Only drafts waiting for you can be approved.', 409)
  const b = await c.req.json().catch(() => ({}))
  const body = 'body' in b ? text(b.body) : item.body
  if (!body) throw bad('The post cannot be empty.')
  const p = PLATFORMS[item.platform as PlatformId].name
  if (body !== item.body) {
    remember(item, `Edited before approving (${p})`, `The draft was:\n${quote(item.body)}\nThe owner changed it to:\n${quote(body)}\nWrite closer to the edited version next time.`)
  } else {
    remember(item, `Approved as written (${p})`, `The owner approved this without changes:\n${quote(body)}`)
  }
  const approved = save(id, { status: 'approved', body, scheduledAt: 'scheduledAt' in b ? when(b.scheduledAt) : item.scheduledAt })
  if (body !== item.body) recheckRedditItem(id)
  if (item.createdBy === 'igagent') {
    if (body !== item.body) recheck(id)
    logApproved(approved)
  }
  mirrorLater(load(id))
  return c.json(load(id))
})

/** Instagram: apply the humanizer's automatic fixes to the text. */
contentRoutes.post('/:id/humanize', (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.platform !== 'instagram') throw bad('The humanizer is part of the Instagram agent.')
  if (item.status === 'posted') throw bad('This has already been posted.', 409)
  humanizeItem(id)
  return c.json(load(id))
})

contentRoutes.post('/:id/reject', async (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.status === 'posted') throw bad('This has already been posted.', 409)
  const b = await c.req.json().catch(() => ({}))
  const note = text(b.note, 1000)
  const p = PLATFORMS[item.platform as PlatformId].name
  remember(item, `Rejected (${p})`, `The owner rejected this draft:\n${quote(item.body)}\n${note ? `Reason: ${note}` : 'No reason given.'}\nAvoid this next time.`)
  return c.json(save(id, { status: 'rejected', feedback: note }))
})

/** Record that something went out (posted by hand, or later by the hub itself). */
contentRoutes.post('/:id/posted', async (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.status !== 'approved' && item.status !== 'failed') throw bad('Approve this before marking it as posted.', 409)
  const b = await c.req.json().catch(() => ({}))
  const url = text(b.url, 500)
  if (url && !/^https?:\/\//i.test(url)) throw bad('The link should start with http:// or https://')
  return c.json(save(id, { status: 'posted', postedAt: when(b.postedAt) ?? new Date().toISOString(), externalUrl: url || null }))
})

/** Martha's judge scores one cold email blind against her rubric. */
contentRoutes.post('/:id/judge', async (c) => {
  const id = int(c.req.param('id'))
  const item = load(id)
  if (item.platform !== 'email') throw bad("Martha's judge only scores cold email.")
  await judgeItem(id)
  return c.json(load(id))
})

contentRoutes.delete('/:id', (c) => {
  db.delete(contentItems).where(eq(contentItems.id, int(c.req.param('id')))).run()
  return c.json({ ok: true })
})
