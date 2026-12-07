import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DATA_DIR } from './db/client.ts'

export interface Settings {
  /** When on, the brain runs its daily routine on its own for platforms that are connected and trained. */
  dailyLoop: boolean
  /** Hour of the day (0–23, local time) the daily routine runs. */
  dailyHour: number
  /** Highest town hall level reached so far. The town hall never drops below it. */
  townHallPeak: number
  /** Which Martha project folder belongs to which business (business id → folder name). */
  marthaProjects: Record<string, string>
  /** Which Instagram agent folder belongs to which business (business id → folder name). */
  igBusinesses: Record<string, string>
  /** Businesses whose Facebook follows Instagram: each Instagram post the owner approves gets a Facebook version. */
  facebookFollowsIg: Record<string, boolean>
}

const FILE = path.join(DATA_DIR, 'settings.json')
const DEFAULTS: Settings = { dailyLoop: false, dailyHour: 6, townHallPeak: 1, marthaProjects: {}, igBusinesses: {}, facebookFollowsIg: {} }

export function getSettings(): Settings {
  if (!existsSync(FILE)) return { ...DEFAULTS }
  try {
    return { ...DEFAULTS, ...JSON.parse(readFileSync(FILE, 'utf8')) }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next = { ...getSettings(), ...patch }
  next.dailyLoop = !!next.dailyLoop
  next.dailyHour = Math.min(23, Math.max(0, Math.round(Number(next.dailyHour) || 0)))
  next.townHallPeak = Math.min(10, Math.max(1, Math.round(Number(next.townHallPeak) || 1)))
  writeFileSync(FILE, JSON.stringify(next, null, 2))
  return next
}
