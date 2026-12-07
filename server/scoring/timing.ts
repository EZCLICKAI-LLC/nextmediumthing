import type { PostResult } from './data.ts'

export interface TimeSlot {
  /** 0 = Monday … 6 = Sunday */
  day: number
  hour: number
  average: number
  posts: number
}

/**
 * Best posting times from the account's own results: average result per day × hour,
 * best first. A slot needs at least two posts so one lucky post does not decide it.
 */
export function bestTimes(results: PostResult[], minPosts = 2): TimeSlot[] {
  const slots = new Map<string, { day: number; hour: number; sum: number; posts: number }>()
  for (const r of results) {
    if (!r.item.postedAt) continue
    const d = new Date(r.item.postedAt)
    const day = (d.getDay() + 6) % 7
    const hour = d.getHours()
    const key = `${day}-${hour}`
    const s = slots.get(key) ?? { day, hour, sum: 0, posts: 0 }
    s.sum += r.value
    s.posts += 1
    slots.set(key, s)
  }
  return [...slots.values()]
    .filter((s) => s.posts >= minPosts)
    .map((s) => ({ day: s.day, hour: s.hour, average: s.sum / s.posts, posts: s.posts }))
    .sort((a, b) => b.average - a.average)
}
