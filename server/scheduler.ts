import cron from 'node-cron'
import { and, eq, isNotNull, lte } from 'drizzle-orm'
import { db, schema } from './db/client.ts'
import { PLATFORMS, weekStart, type PlatformId } from '../shared/platforms.ts'
import { connectors } from './connectors/index.ts'
import { NotSetUpYet } from './connectors/types.ts'
import { isTrained } from './brain/context.ts'
import { ready as igReady } from './igagent/index.ts'
import { markSlot, nextOpenSlot, planWeek, readPlan, slotTime } from './igagent/research.ts'
import { analyzeResults } from './brain/jobs/analyze.ts'
import { crossPollinate } from './brain/jobs/crossPollinate.ts'
import { draftPosts } from './brain/jobs/draft.ts'
import { followsInstagram } from './brain/jobs/mirror.ts'
import { weeklyReview } from './brain/jobs/weeklyReview.ts'
import { withRun } from './brain/runs.ts'
import { getSettings } from './settings.ts'

const { accounts, contentItems } = schema

/**
 * The daily routine, for every platform that is both connected and trained:
 * learn from results, carry winners across platforms, then write tomorrow's drafts.
 * Platforms that are not ready are left alone.
 */
/**
 * Instagram, once its agent is set up: plan the week if it has no plan yet (Monday to Wednesday),
 * then write the next planned post that has no draft. Without a plan, one draft on an idea it picks.
 */
async function instagramDay(businessId: number): Promise<number> {
  const day = new Date().getDay()
  if (readPlan(businessId)?.weekOf !== weekStart() && day >= 1 && day <= 3) await planWeek(businessId, {}).catch(() => undefined)
  const open = nextOpenSlot(businessId)
  if (!open) {
    if (readPlan(businessId)) return 0 // the plan's posts are all drafted
    return (await draftPosts({ businessId, platform: 'instagram', count: 1 }).catch(() => [])).length
  }
  const { slot, index } = open
  const made = await draftPosts({
    businessId,
    platform: 'instagram',
    brief: `${slot.angle}${slot.type ? ` (this week's ${slot.type.toUpperCase()} post)` : ''}`,
    instagram: { format: slot.format as 'reel' | 'carousel' | 'post', formula: slot.formula || undefined, scheduledAt: slotTime(slot) },
  }).catch(() => [])
  if (made[0]) markSlot(businessId, index, made[0].id)
  return made.length
}

export async function runDailyLoop(): Promise<{ platforms: number; drafts: number }> {
  return withRun('Daily routine', {}, async () => {
    const ready = db
      .select()
      .from(accounts)
      .where(eq(accounts.status, 'connected'))
      .all()
      .filter((a) => PLATFORMS[a.platform as PlatformId] && (isTrained(a.businessId, a.platform as PlatformId) || (a.platform === 'instagram' && igReady(a.businessId))))
    let drafts = 0
    for (const a of ready) {
      const platform = a.platform as PlatformId
      // Not enough results yet is normal early on; it is recorded as skipped and the routine continues.
      await analyzeResults(a.businessId, platform).catch(() => undefined)
    }
    for (const businessId of new Set(ready.map((a) => a.businessId))) drafts += await crossPollinate(businessId)
    for (const a of ready) {
      // Cold email needs a real prospect's facts, so it is only written when you ask.
      if (a.platform === 'email') continue
      // Facebook following Instagram gets its posts from Instagram's, not on its own.
      if (a.platform === 'facebook' && followsInstagram(a.businessId)) continue
      // Don't pile up drafts nobody has looked at yet.
      const waiting = db.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.businessId, a.businessId), eq(contentItems.platform, a.platform), eq(contentItems.status, 'pending'))).all().length
      if (waiting >= 5) continue
      if (a.platform === 'instagram' && igReady(a.businessId)) {
        drafts += await instagramDay(a.businessId)
        continue
      }
      const made = await draftPosts({ businessId: a.businessId, platform: a.platform as PlatformId, count: 1 }).catch(() => [])
      drafts += made.length
    }
    return {
      summary: ready.length ? `${ready.length} ${ready.length === 1 ? 'platform' : 'platforms'} ready, ${drafts} ${drafts === 1 ? 'draft' : 'drafts'} written` : 'No platform is both connected and trained yet',
      value: { platforms: ready.length, drafts },
    }
  })
}

/** Posts approved items whose time has come, on platforms where posting has been set up. */
export async function publishDue() {
  const due = db
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.status, 'approved'), isNotNull(contentItems.scheduledAt), lte(contentItems.scheduledAt, new Date().toISOString())))
    .all()
  for (const item of due) {
    const account = db.select().from(accounts).where(and(eq(accounts.businessId, item.businessId), eq(accounts.platform, item.platform))).get()
    if (!account || account.status !== 'connected') continue
    try {
      const result = await connectors[item.platform as PlatformId].publish({ accountId: account.id, title: item.title, body: item.body })
      db.update(contentItems).set({ status: 'posted', postedAt: new Date().toISOString(), externalUrl: result.url }).where(eq(contentItems.id, item.id)).run()
    } catch (e) {
      // Until a platform's posting is built, approved posts simply wait as "ready to post".
      if (e instanceof NotSetUpYet) continue
      db.update(contentItems).set({ status: 'failed', feedback: e instanceof Error ? e.message : String(e) }).where(eq(contentItems.id, item.id)).run()
    }
  }
}

export function startScheduler() {
  cron.schedule('*/5 * * * *', () => void publishDue().catch((e) => console.error('[publish]', e)))
  // Checked hourly so a change to the chosen hour takes effect without a restart.
  cron.schedule('0 * * * *', () => {
    const s = getSettings()
    if (s.dailyLoop && new Date().getHours() === s.dailyHour) void runDailyLoop().catch((e) => console.error('[daily]', e))
  })
  // Monday, just after midnight: score the week that ended.
  cron.schedule('10 0 * * 1', () => void weeklyReview().catch((e) => console.error('[weekly]', e)))
}
