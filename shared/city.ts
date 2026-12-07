// The city's growth rules. Pure functions, shared by the server (real scoring)
// and the browser (demo mode), so both always agree on what a number means.

import { PLATFORM_IDS, type PlatformId } from './platforms.ts'

export type Condition = 'thriving' | 'steady' | 'neglected'

export interface WeekInput {
  /** Posts that were on the calendar for the week. */
  planned: number
  /** Posts that actually went out. */
  published: number
  /** Weekly goal target for the main metric, if one is set. */
  goalTarget: number | null
  /** Main metric value this week and last week. */
  current: number
  previous: number | null
  /** Main metric per post this week, used to spot hits. */
  postValues: number[]
}

export interface WeekXp {
  consistency: number
  goal: number
  improvement: number
  hits: number
  total: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/** Posts that did at least double the account's own median that week. Needs 4+ posts to mean anything. */
export function countHits(postValues: number[]): number {
  if (postValues.length < 4) return 0
  const m = median(postValues)
  if (m <= 0) return 0
  return postValues.filter((v) => v >= 2 * m).length
}

export function weeklyXp(w: WeekInput): WeekXp {
  // Showing up: up to 40.
  const consistency = w.planned > 0 ? Math.round(40 * clamp(w.published / w.planned, 0, 1)) : 0
  // Hitting the goal: up to 40, with a bonus to 50 for beating it by 25%.
  const goal = w.goalTarget && w.goalTarget > 0 ? Math.round(40 * clamp(w.current / w.goalTarget, 0, 1.25)) : 0
  // Getting better than last week: up to 40 for doubling. A first week with any result earns 20.
  let improvement = 0
  if (w.previous !== null && w.previous > 0) {
    improvement = Math.round(40 * clamp((w.current - w.previous) / w.previous, 0, 1))
  } else if (w.current > 0) {
    improvement = 20
  }
  // Standout posts: 10 each, up to 30.
  const hits = Math.min(30, countHits(w.postValues) * 10)
  return { consistency, goal, improvement, hits, total: consistency + goal + improvement + hits }
}

/** Total XP needed to reach level index+1. Level 10 is the cap. */
export const LEVEL_XP = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500, 3200]
export const MAX_LEVEL = LEVEL_XP.length

/** A connected platform starts at level 1. XP never goes down, so neither does the level. */
export function levelForXp(xp: number): number {
  let level = 1
  for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) level = i + 1
  return level
}

export function nextLevelXp(level: number): number | null {
  return level >= MAX_LEVEL ? null : LEVEL_XP[level]
}

export const BUILDING_STAGES = [
  'Tent',
  'Market stall',
  'Small shop',
  'Corner building',
  'Two-floor building',
  'Expanded building',
  'Local landmark',
  'Flagship',
  'Headquarters',
  'City icon',
]

/**
 * Momentum, separate from level. `history` is the main metric per week, oldest first.
 * Two falling weeks in a row means neglected; a rise of more than 5% means thriving.
 */
export function conditionFor(history: number[]): Condition {
  if (history.length < 2) return 'steady'
  const n = history.length
  const last = history[n - 1]
  const prev = history[n - 2]
  if (n >= 3 && last < prev && prev < history[n - 3]) return 'neglected'
  if (prev > 0 ? (last - prev) / prev > 0.05 : last > 0) return 'thriving'
  return 'steady'
}

/** Town hall score needed for each town hall level (index+1). */
export const TOWN_HALL_SCORE = [0, 3, 6, 11, 16, 23, 30, 40, 50, 70]

export const CITY_TIERS = [
  { name: 'Camp', minLevel: 1, unlocks: 'Dirt paths and a campfire' },
  { name: 'Hamlet', minLevel: 3, unlocks: 'Paved roads and the first trees' },
  { name: 'Village', minLevel: 5, unlocks: 'Street lamps and people out walking' },
  { name: 'Town', minLevel: 7, unlocks: 'Parks and a fountain on the plaza' },
  { name: 'City', minLevel: 9, unlocks: 'Traffic, a ring road and night lighting' },
  { name: 'Metropolis', minLevel: 10, unlocks: 'A skyline on the horizon' },
] as const

export interface TownHall {
  score: number
  level: number
  tier: number
  tierName: string
  /** Score at which the next town hall level arrives, or null at the cap. */
  nextLevelScore: number | null
  nextTierName: string | null
  nextTierScore: number | null
}

/**
 * Town hall score = building levels added up per business, averaged across businesses,
 * plus learnings the brain has proven. Averaging keeps the bar the same whether you run
 * one business or five: a maxed district is worth 70 either way.
 *
 * `peakLevel` is the highest level the town hall has reached before. It never drops below
 * that, so adding a new business (seven empty lots) cannot knock the city back a stage.
 */
export function townHallFor(buildingLevels: number[], provenLearnings: number, districts = 1, peakLevel = 1): TownHall {
  const built = buildingLevels.reduce((a, b) => a + b, 0)
  const score = Math.round(built / Math.max(1, districts)) + provenLearnings
  let level = 1
  for (let i = 0; i < TOWN_HALL_SCORE.length; i++) if (score >= TOWN_HALL_SCORE[i]) level = i + 1
  level = Math.min(TOWN_HALL_SCORE.length, Math.max(level, peakLevel))
  let tier = 0
  for (let i = 0; i < CITY_TIERS.length; i++) if (level >= CITY_TIERS[i].minLevel) tier = i
  const next = CITY_TIERS[tier + 1]
  return {
    score,
    level,
    tier,
    tierName: CITY_TIERS[tier].name,
    nextLevelScore: level >= TOWN_HALL_SCORE.length ? null : TOWN_HALL_SCORE[level],
    nextTierName: next ? next.name : null,
    nextTierScore: next ? TOWN_HALL_SCORE[next.minLevel - 1] : null,
  }
}

export interface BuildingState {
  platform: PlatformId
  accountId: number | null
  connected: boolean
  handle: string
  /** 0 = empty lot (not connected). */
  level: number
  xp: number
  nextXp: number | null
  condition: Condition
  lastWeekXp: number
}

export interface DistrictState {
  id: number
  name: string
  color: string
  buildings: BuildingState[]
}

export interface CityState {
  districts: DistrictState[]
  townHall: TownHall
  provenLearnings: number
  population: number
  demo: boolean
}

const EXAMPLE_DISTRICTS: Pick<DistrictState, 'id' | 'name' | 'color'>[] = [
  { id: -1, name: 'Example business', color: '#2f9e73' },
  { id: -2, name: 'Second example', color: '#c2572b' },
]

/**
 * Demo mode: a made-up city at `progress` (0–1) so every stage can be previewed
 * before real numbers exist. Uses your real districts when you have some.
 */
export function simulateCity(real: CityState | null, progress: number): CityState {
  const p = clamp(progress, 0, 1)
  const base = real && real.districts.length > 0 ? real.districts : EXAMPLE_DISTRICTS
  const districts: DistrictState[] = base.map((d, di) => ({
    id: d.id,
    name: d.name,
    color: d.color,
    buildings: PLATFORM_IDS.map((platform, pi) => {
      // Platforms come online one at a time and grow at slightly different speeds.
      const start = (pi * 0.06 + di * 0.03) % 0.4
      const local = clamp((p - start) / (1 - start), 0, 1)
      const connected = p > start || p >= 1
      const level = connected ? clamp(Math.round(1 + local * 9 * (0.85 + ((pi * 7 + di * 3) % 4) * 0.05)), 1, MAX_LEVEL) : 0
      const condition: Condition = !connected ? 'steady' : (pi + di) % 5 === 4 && p < 0.9 ? 'neglected' : (pi + di) % 2 === 0 ? 'thriving' : 'steady'
      const xp = level > 0 ? LEVEL_XP[level - 1] : 0
      return {
        platform,
        accountId: null,
        connected,
        handle: connected ? 'demo' : '',
        level: p >= 1 ? MAX_LEVEL : level,
        xp,
        nextXp: nextLevelXp(level),
        condition: p >= 1 ? 'thriving' : condition,
        lastWeekXp: connected ? Math.round(40 + local * 90) : 0,
      }
    }),
  }))
  const provenLearnings = Math.round(p * p * 24)
  const levels = districts.flatMap((d) => d.buildings.map((b) => b.level))
  return {
    districts,
    townHall: townHallFor(levels, provenLearnings, districts.length),
    provenLearnings,
    population: Math.round(Math.pow(p, 2.2) * 250000),
    demo: true,
  }
}
