import { and, eq } from 'drizzle-orm'
import { db, schema } from '../../db/client.ts'
import { PLATFORMS, type PlatformId } from '../../../shared/platforms.ts'
import { ask, extractJson } from '../engine.ts'
import { BRAIN_SYSTEM, buildContext } from '../context.ts'
import { withRun } from '../runs.ts'
import { installed as marthaInstalled, writeEmails, type EmailRequest } from '../../martha/index.ts'
import { ready as igReady, writeInstagram, type IgRequest } from '../../igagent/index.ts'
import { writeReddit, type RedditRequest } from '../../martha/reddit.ts'
import { mirrorLater } from './mirror.ts'

const { contentItems, accounts, businesses } = schema

interface Draft {
  title?: string
  body?: string
  topic?: string
  why?: string
}

const FORMAT: Record<PlatformId, string> = {
  tiktok: 'a short video: give the hook (first 2 seconds), the beats of the script, on-screen text, and the caption with hashtags',
  youtube:
    'a YouTube Short (vertical video, three minutes at most, and usually better short): start with the public title (100 characters at most, the words people would search for first), then the hook (first 2 seconds), the beats of the script, on-screen text, and the description with up to three hashtags',
  instagram: 'a post or reel: say which, then the script or slide text, and the caption with hashtags',
  facebook: 'a Facebook page post: the text as it would be published',
  x: 'a post for X (or a short thread if the idea needs it): the text as it would be published',
  reddit: 'a Reddit contribution: name the kind of subreddit and thread it fits, then the comment or post text',
  email: 'a cold email: subject line, then the body',
}

export interface DraftRequest {
  businessId: number
  platform: PlatformId
  count?: number
  /** What the owner asked for, if anything. */
  brief?: string
  /** Set when carrying a winning post over from another platform. */
  parent?: { id: number; platform: PlatformId; body: string; topic: string }
  /** Cold email only: who it's to and what kind of email. Martha writes these. */
  email?: Omit<EmailRequest, 'businessId' | 'count' | 'brief'>
  /** Instagram only: format, search phrases and Reel length. The Instagram agent writes these. */
  instagram?: Pick<IgRequest, 'format' | 'keywords' | 'seconds' | 'formula'> & { scheduledAt?: string | null }
  /** Reddit only: post or comment, the subreddit, and the thread being answered. Martha writes these. */
  reddit?: Pick<RedditRequest, 'type' | 'subreddit' | 'thread'>
  /** Facebook following Instagram: the same post, reworked lightly. Set with parent. */
  mirror?: { format: string; scheduledAt?: string | null }
}

const statusFor = (businessId: number, platform: PlatformId) => {
  const account = db
    .select()
    .from(accounts)
    .where(and(eq(accounts.businessId, businessId), eq(accounts.platform, platform)))
    .get()
  // On automatic, drafts skip the approval step.
  return account?.autonomy === 'auto' ? 'approved' : 'pending'
}

/** Cold email is written by Martha, the owner's own cold-email agent, when she is installed. */
function draftWithMartha(req: DraftRequest, count: number) {
  return withRun('Martha writes cold email', req, async () => {
    const business = db.select().from(businesses).where(eq(businesses.id, req.businessId)).get()
    if (!business) throw new Error('That business no longer exists.')
    const drafts = await writeEmails({
      businessId: req.businessId,
      scenario: req.email?.scenario ?? 'first_touch',
      prospect: req.email?.prospect ?? '',
      theirMessage: req.email?.theirMessage,
      thread: req.email?.thread,
      brief: req.brief,
      count,
    })
    const status = statusFor(req.businessId, 'email')
    const rows = drafts.map((d) =>
      db
        .insert(contentItems)
        .values({
          businessId: req.businessId,
          platform: 'email',
          kind: 'email',
          title: d.title,
          body: d.body,
          topic: req.email?.scenario === 'reply' ? 'reply' : 'outreach',
          rationale: d.rationale,
          meta: JSON.stringify(d.meta),
          status,
          createdBy: 'martha',
        })
        .returning()
        .get(),
    )
    return { summary: `${rows.length} ${rows.length === 1 ? 'email' : 'emails'} by Martha for ${business.name}`, value: rows }
  })
}

/** Reddit is written by Martha, with the owner's Reddit playbook as the channel's rules. */
function draftRedditWithMartha(req: DraftRequest, count: number) {
  return withRun('Martha writes for Reddit', req, async () => {
    const business = db.select().from(businesses).where(eq(businesses.id, req.businessId)).get()
    if (!business) throw new Error('That business no longer exists.')
    const drafts = await writeReddit({ businessId: req.businessId, brief: req.brief, count, ...req.reddit })
    const status = statusFor(req.businessId, 'reddit')
    const rows = drafts.map((d) =>
      db
        .insert(contentItems)
        .values({
          businessId: req.businessId,
          platform: 'reddit',
          kind: d.kind,
          title: d.title,
          body: d.body,
          topic: d.topic,
          rationale: d.rationale,
          meta: JSON.stringify(d.meta),
          parentId: req.parent?.id ?? null,
          status,
          createdBy: 'martha',
        })
        .returning()
        .get(),
    )
    return { summary: `${rows.length} Reddit ${rows.length === 1 ? 'draft' : 'drafts'} by Martha for ${business.name}`, value: rows }
  })
}

/** Instagram is written by the Instagram agent once it is set up for the business. */
function draftWithIgAgent(req: DraftRequest, count: number) {
  return withRun('Instagram agent writes', req, async () => {
    const business = db.select().from(businesses).where(eq(businesses.id, req.businessId)).get()
    if (!business) throw new Error('That business no longer exists.')
    const drafts = await writeInstagram({
      businessId: req.businessId,
      idea: req.brief,
      count,
      format: req.instagram?.format,
      keywords: req.instagram?.keywords,
      seconds: req.instagram?.seconds,
      formula: req.instagram?.formula,
      parent: req.parent ? { platform: PLATFORMS[req.parent.platform].name, body: req.parent.body } : undefined,
    })
    const status = statusFor(req.businessId, 'instagram')
    const rows = drafts.map((d) =>
      db
        .insert(contentItems)
        .values({
          businessId: req.businessId,
          platform: 'instagram',
          kind: d.kind,
          title: d.title,
          body: d.body,
          topic: String(req.parent?.topic ?? d.meta.idea ?? '').slice(0, 80),
          rationale: d.rationale,
          meta: JSON.stringify(d.meta),
          parentId: req.parent?.id ?? null,
          scheduledAt: req.instagram?.scheduledAt ?? null,
          status,
          createdBy: 'igagent',
        })
        .returning()
        .get(),
    )
    if (status === 'approved') for (const r of rows) mirrorLater(r)
    return { summary: `${rows.length} Instagram ${rows.length === 1 ? 'draft' : 'drafts'} for ${business.name}`, value: rows }
  })
}

/** Asks the brain for drafts and puts them in the queue. Returns the new rows. */
export function draftPosts(req: DraftRequest) {
  const count = Math.min(5, Math.max(1, Math.round(req.count ?? 1)))
  if (req.platform === 'email' && marthaInstalled()) return draftWithMartha(req, Math.min(3, count))
  if (req.platform === 'instagram' && igReady(req.businessId)) return draftWithIgAgent(req, Math.min(3, count))
  if (req.platform === 'reddit' && marthaInstalled()) return draftRedditWithMartha(req, Math.min(3, count))
  const p = PLATFORMS[req.platform]
  return withRun('Write drafts', req, async () => {
    const business = db.select().from(businesses).where(eq(businesses.id, req.businessId)).get()
    if (!business) throw new Error('That business no longer exists.')

    const task = req.mirror && req.parent
      ? `The owner is posting this on Instagram (${req.mirror.format}):\n\"\"\"\n${req.parent.body}\n\"\"\"\nThe same post goes on the business's Facebook page, with the same ${req.mirror.format === 'reel' ? 'video' : req.mirror.format === 'carousel' ? 'slides' : 'photo'}. Write the Facebook version of the text: same idea, same facts, and keep most of the owner's wording. Change only what works better on Facebook, and follow what the Facebook playbook above says about the audience there. Use at most three hashtags. Add nothing that isn't in the original or the context above.`
      : req.parent
      ? `This ${PLATFORMS[req.parent.platform].name} post did better than usual:\n"""\n${req.parent.body}\n"""\nCarry the idea over to ${p.name}. Rebuild it for the format; do not copy it.`
      : req.brief
        ? `The owner asked for: ${req.brief}`
        : 'Choose the ideas yourself, using what has worked and what the goals are.'

    const prompt = `${buildContext(req.businessId, req.platform)}
# Task
Write ${count} ${count === 1 ? 'draft' : 'different drafts'} for ${business.name} on ${p.name}. Each is ${FORMAT[req.platform]}.
${task}

Reply with only a JSON array of ${count} ${count === 1 ? 'object' : 'objects'}, each with:
- "title": a short internal name for the draft
- "body": the full draft, ready for the owner to read
- "topic": two to four words naming the idea, so results can be compared across platforms
- "why": one sentence on why this should work, pointing to the playbook, feedback or results you used`

    const drafts = extractJson<Draft[] | Draft>(await ask({ system: BRAIN_SYSTEM, prompt }))
    const list = (Array.isArray(drafts) ? drafts : [drafts]).filter((d) => d && typeof d.body === 'string' && d.body.trim())
    if (list.length === 0) throw new Error('The brain came back without a usable draft.')

    const status = statusFor(req.businessId, req.platform)

    const rows = list.slice(0, count).map((d) =>
      db
        .insert(contentItems)
        .values({
          businessId: req.businessId,
          platform: req.platform,
          kind: req.platform === 'email' ? 'email' : req.platform === 'reddit' ? 'reply' : 'post',
          title: String(d.title ?? '').slice(0, 200),
          body: String(d.body),
          topic: String(d.topic ?? req.parent?.topic ?? '').slice(0, 80),
          rationale: String(d.why ?? '').slice(0, 600),
          parentId: req.parent?.id ?? null,
          scheduledAt: req.mirror?.scheduledAt ?? null,
          status,
          createdBy: 'brain',
        })
        .returning()
        .get(),
    )
    return { summary: `${rows.length} ${rows.length === 1 ? 'draft' : 'drafts'} for ${business.name} on ${p.name}`, value: rows }
  })
}
