import { and, eq } from 'drizzle-orm'
import { db, schema } from '../../db/client.ts'
import { getSettings } from '../../settings.ts'
import { draftPosts } from './draft.ts'

const { contentItems } = schema
type Item = typeof contentItems.$inferSelect

export const followsInstagram = (businessId: number) => !!getSettings().facebookFollowsIg[String(businessId)]

/**
 * Facebook following Instagram: once an Instagram post is approved (or written by the owner),
 * the brain writes the Facebook version, leaning a little more toward parents. One per post.
 * Stories are left out: they're shared as they are, not rewritten.
 */
export async function mirrorToFacebook(item: Item): Promise<void> {
  if (item.platform !== 'instagram' || item.kind === 'story' || !followsInstagram(item.businessId)) return
  const already = db.select({ id: contentItems.id }).from(contentItems).where(and(eq(contentItems.parentId, item.id), eq(contentItems.platform, 'facebook'))).get()
  if (already) return
  await draftPosts({
    businessId: item.businessId,
    platform: 'facebook',
    count: 1,
    parent: { id: item.id, platform: 'instagram', body: item.body, topic: item.topic },
    mirror: { format: item.kind === 'reel' || item.kind === 'carousel' ? item.kind : 'post', scheduledAt: item.scheduledAt },
  })
}

/** Runs it in the background: approving shouldn't wait a minute for the Facebook version. */
export function mirrorLater(item: Item) {
  void mirrorToFacebook(item).catch(() => undefined) // a failure is in the activity log
}
