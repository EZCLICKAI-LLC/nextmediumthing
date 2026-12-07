import { and, eq, gte, isNotNull, isNull } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'

const { contentItems, metricSnapshots } = schema

export interface PostResult {
  item: typeof contentItems.$inferSelect
  value: number
}

/** Posted items since `sinceIso` with the latest reading of `metric` for each. Posts with no reading are left out. */
export function postResults(businessId: number, platform: string, metric: string, sinceIso: string): PostResult[] {
  const items = db
    .select()
    .from(contentItems)
    .where(
      and(
        eq(contentItems.businessId, businessId),
        eq(contentItems.platform, platform),
        eq(contentItems.status, 'posted'),
        gte(contentItems.postedAt, sinceIso),
      ),
    )
    .all()
  const snaps = db
    .select()
    .from(metricSnapshots)
    .where(
      and(
        eq(metricSnapshots.businessId, businessId),
        eq(metricSnapshots.platform, platform),
        eq(metricSnapshots.metric, metric),
        isNotNull(metricSnapshots.contentItemId),
      ),
    )
    .orderBy(metricSnapshots.id)
    .all()
  const latest = new Map<number, number>()
  for (const s of snaps) latest.set(s.contentItemId!, s.value)
  return items.filter((i) => latest.has(i.id)).map((item) => ({ item, value: latest.get(item.id)! }))
}

/** Whole-account weekly numbers for one metric, oldest first, as [weekStart, value]. Latest entry per week wins. */
export function weeklySeries(businessId: number, platform: string, metric: string): [string, number][] {
  const snaps = db
    .select()
    .from(metricSnapshots)
    .where(
      and(
        eq(metricSnapshots.businessId, businessId),
        eq(metricSnapshots.platform, platform),
        eq(metricSnapshots.metric, metric),
        isNull(metricSnapshots.contentItemId),
      ),
    )
    .orderBy(metricSnapshots.id)
    .all()
  const byWeek = new Map<string, number>()
  for (const s of snaps) byWeek.set(s.weekStart, s.value)
  return [...byWeek.entries()].sort((a, b) => a[0].localeCompare(b[0]))
}
