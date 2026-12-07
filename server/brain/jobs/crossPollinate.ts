import { and, eq } from 'drizzle-orm'
import { db, schema } from '../../db/client.ts'
import { PLATFORMS, type PlatformId } from '../../../shared/platforms.ts'
import { median } from '../../../shared/city.ts'
import { judgedMetric } from '../../scoring/cityState.ts'
import { postResults, type PostResult } from '../../scoring/data.ts'
import { isTrained } from '../context.ts'
import { draftPosts } from './draft.ts'

const { accounts, contentItems } = schema

/** Posts from the last two weeks that did at least 1.5× the platform's median. Needs 4+ posts to judge. */
export function winners(results: PostResult[]): PostResult[] {
  if (results.length < 4) return []
  const med = median(results.map((r) => r.value))
  if (med <= 0) return []
  return results.filter((r) => r.value >= 1.5 * med).sort((a, b) => b.value - a.value)
}

/**
 * When an idea beats the usual on one platform, try it on the business's other
 * connected, trained platforms. Each winner is carried to each platform once.
 */
export async function crossPollinate(businessId: number): Promise<number> {
  const connected = db
    .select()
    .from(accounts)
    .where(and(eq(accounts.businessId, businessId), eq(accounts.status, 'connected')))
    .all()
    .map((a) => a.platform as PlatformId)
    .filter((p) => PLATFORMS[p] && p !== 'email')
  const since = new Date(Date.now() - 14 * 86400_000).toISOString()
  let made = 0

  for (const from of connected) {
    const top = winners(postResults(businessId, from, judgedMetric(businessId, from).metric, since)).slice(0, 2)
    for (const win of top) {
      for (const to of connected) {
        if (to === from || !isTrained(businessId, to)) continue
        const already = db.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.parentId, win.item.id), eq(contentItems.platform, to))).get()
        if (already) continue
        try {
          await draftPosts({ businessId, platform: to, count: 1, parent: { id: win.item.id, platform: from, body: win.item.body, topic: win.item.topic } })
          made++
        } catch {
          // Logged in the activity log by draftPosts; move on to the next one.
        }
      }
    }
  }
  return made
}
