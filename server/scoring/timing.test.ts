import { describe, expect, it } from 'vitest'
import { bestTimes } from './timing.ts'

const post = (iso: string, value: number) => ({ item: { postedAt: iso } as any, value })

describe('bestTimes', () => {
  it('ranks day and hour slots by average result and ignores one-off posts', () => {
    // 2026-11-30 is a Monday, 2026-12-01 a Tuesday (local time).
    const slots = bestTimes([
      post(new Date(2026, 10, 30, 9).toISOString(), 100),
      post(new Date(2026, 11, 7, 9).toISOString(), 300),
      post(new Date(2026, 11, 1, 18).toISOString(), 500),
      post(new Date(2026, 11, 8, 18).toISOString(), 700),
      post(new Date(2026, 11, 2, 12).toISOString(), 99999),
    ])
    expect(slots).toEqual([
      { day: 1, hour: 18, average: 600, posts: 2 },
      { day: 0, hour: 9, average: 200, posts: 2 },
    ])
  })
})
