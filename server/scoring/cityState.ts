import { and, eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORM_IDS, PLATFORMS, weekStart, addDays, type PlatformId } from '../../shared/platforms.ts'
import {
  conditionFor,
  levelForXp,
  nextLevelXp,
  townHallFor,
  weeklyXp,
  type BuildingState,
  type CityState,
} from '../../shared/city.ts'
import { postResults, weeklySeries } from './data.ts'
import { getSettings, saveSettings } from '../settings.ts'

const { businesses, accounts, buildingXp, knowledge, goals, contentItems } = schema

/** The metric a building is judged on: the goal's metric if a goal is set, else the platform's main one. */
export function judgedMetric(businessId: number, platform: PlatformId): { metric: string; target: number | null } {
  const main = PLATFORMS[platform].mainMetric
  const all = db.select().from(goals).where(and(eq(goals.businessId, businessId), eq(goals.platform, platform))).all()
  const g = all.find((x) => x.metric === main) ?? all[0]
  return g ? { metric: g.metric, target: g.target } : { metric: main, target: null }
}

/** The real city, straight from the database. */
export function cityState(): CityState {
  const allAccounts = db.select().from(accounts).all()
  const allXp = db.select().from(buildingXp).all()
  let population = 0

  const districts = db
    .select()
    .from(businesses)
    .orderBy(businesses.id)
    .all()
    .map((b) => ({
      id: b.id,
      name: b.name,
      color: b.color,
      buildings: PLATFORM_IDS.map((platform): BuildingState => {
        const account = allAccounts.find((a) => a.businessId === b.id && a.platform === platform)
        const connected = account?.status === 'connected'
        const weeks = allXp.filter((x) => x.businessId === b.id && x.platform === platform).sort((x, y) => x.weekStart.localeCompare(y.weekStart))
        const xp = weeks.reduce((sum, w) => sum + w.total, 0)
        // A building that has earned XP keeps standing even if its login later expires.
        const level = connected || xp > 0 ? levelForXp(xp) : 0
        const followers = weeklySeries(b.id, platform, 'followers')
        if (followers.length) population += followers[followers.length - 1][1]
        return {
          platform,
          accountId: account?.id ?? null,
          connected,
          handle: account?.handle ?? '',
          level,
          xp,
          nextXp: level > 0 ? nextLevelXp(level) : null,
          condition: conditionFor(weeks.map((w) => w.mainMetricValue)),
          lastWeekXp: weeks.length ? weeks[weeks.length - 1].total : 0,
        }
      }),
    }))

  const provenLearnings = db.select({ id: knowledge.id }).from(knowledge).where(and(eq(knowledge.kind, 'learning'), eq(knowledge.status, 'proven'))).all().length
  const levels = districts.flatMap((d) => d.buildings.map((x) => x.level))
  const peak = getSettings().townHallPeak
  const townHall = townHallFor(levels, provenLearnings, districts.length, peak)
  if (townHall.level > peak) saveSettings({ townHallPeak: townHall.level })
  return { districts, townHall, provenLearnings, population: Math.round(population), demo: false }
}

/**
 * Scores one week (given by its Monday) for every building that has anything to score,
 * and stores the XP. Safe to run again for the same week: it replaces that week's score.
 */
export function closeWeek(week: string = addDays(weekStart(), -7)): { scored: number; week: string } {
  const from = new Date(`${week}T00:00:00`).toISOString()
  const to = new Date(`${addDays(week, 7)}T00:00:00`).toISOString()
  let scored = 0

  for (const account of db.select().from(accounts).all()) {
    const platform = account.platform as PlatformId
    if (!PLATFORMS[platform]) continue
    const { metric, target } = judgedMetric(account.businessId, platform)

    const items = db.select().from(contentItems).where(and(eq(contentItems.businessId, account.businessId), eq(contentItems.platform, platform))).all()
    const inWeek = (iso: string | null) => !!iso && iso >= from && iso < to
    const published = items.filter((i) => i.status === 'posted' && inWeek(i.postedAt)).length
    // Planned = everything that was put on the calendar for the week, whether or not it went out.
    const planned = items.filter((i) => i.status !== 'rejected' && (inWeek(i.scheduledAt) || (i.status === 'posted' && inWeek(i.postedAt)))).length

    const series = weeklySeries(account.businessId, platform, metric)
    const current = series.find(([w]) => w === week)?.[1] ?? 0
    const previous = series.find(([w]) => w === addDays(week, -7))?.[1] ?? null
    const postValues = postResults(account.businessId, platform, metric, from).filter((r) => inWeek(r.item.postedAt)).map((r) => r.value)

    if (planned === 0 && published === 0 && current === 0) continue
    const xp = weeklyXp({ planned, published, goalTarget: target, current, previous, postValues })
    db.insert(buildingXp)
      .values({ businessId: account.businessId, platform, weekStart: week, ...xp, mainMetricValue: current })
      .onConflictDoUpdate({
        target: [buildingXp.businessId, buildingXp.platform, buildingXp.weekStart],
        set: { ...xp, mainMetricValue: current },
      })
      .run()
    scored++
  }
  return { scored, week }
}
