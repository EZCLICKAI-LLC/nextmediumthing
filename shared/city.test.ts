import { describe, expect, it } from 'vitest'
import {
  CITY_TIERS,
  LEVEL_XP,
  conditionFor,
  countHits,
  levelForXp,
  median,
  nextLevelXp,
  simulateCity,
  townHallFor,
  weeklyXp,
} from './city.ts'

const week = (over: Partial<Parameters<typeof weeklyXp>[0]> = {}) => ({
  planned: 0,
  published: 0,
  goalTarget: null,
  current: 0,
  previous: null,
  postValues: [],
  ...over,
})

describe('weeklyXp', () => {
  it('gives nothing for an empty week', () => {
    expect(weeklyXp(week()).total).toBe(0)
  })

  it('scores consistency as published over planned, capped at 40', () => {
    expect(weeklyXp(week({ planned: 10, published: 5 })).consistency).toBe(20)
    expect(weeklyXp(week({ planned: 5, published: 9 })).consistency).toBe(40)
  })

  it('scores the goal up to 40, with a bonus to 50 for beating it', () => {
    expect(weeklyXp(week({ goalTarget: 1000, current: 500 })).goal).toBe(20)
    expect(weeklyXp(week({ goalTarget: 1000, current: 1000 })).goal).toBe(40)
    expect(weeklyXp(week({ goalTarget: 1000, current: 5000 })).goal).toBe(50)
  })

  it('rewards improvement relative to the account itself', () => {
    // A small account doubling earns the same as a big one doubling.
    expect(weeklyXp(week({ previous: 50, current: 100 })).improvement).toBe(40)
    expect(weeklyXp(week({ previous: 50000, current: 100000 })).improvement).toBe(40)
    expect(weeklyXp(week({ previous: 100, current: 125 })).improvement).toBe(10)
    expect(weeklyXp(week({ previous: 100, current: 80 })).improvement).toBe(0)
  })

  it('gives a first week with results a starter 20', () => {
    expect(weeklyXp(week({ previous: null, current: 10 })).improvement).toBe(20)
    expect(weeklyXp(week({ previous: 0, current: 10 })).improvement).toBe(20)
  })

  it('counts hits against the median, capped at 30', () => {
    expect(countHits([100, 100, 100])).toBe(0) // too few posts
    expect(countHits([100, 100, 100, 250])).toBe(1)
    expect(weeklyXp(week({ postValues: [10, 10, 10, 10, 10, 50, 50, 50, 50] })).hits).toBe(30)
  })

  it('adds the parts up', () => {
    const xp = weeklyXp(week({ planned: 4, published: 4, goalTarget: 100, current: 100, previous: 50, postValues: [10, 10, 10, 70] }))
    expect(xp).toEqual({ consistency: 40, goal: 40, improvement: 40, hits: 10, total: 130 })
  })
})

describe('levels', () => {
  it('starts a connected platform at level 1', () => {
    expect(levelForXp(0)).toBe(1)
    expect(levelForXp(99)).toBe(1)
  })

  it('crosses each threshold exactly', () => {
    LEVEL_XP.forEach((xp, i) => {
      expect(levelForXp(xp)).toBe(i + 1)
      if (i > 0) expect(levelForXp(xp - 1)).toBe(i)
    })
  })

  it('caps at 10', () => {
    expect(levelForXp(999999)).toBe(10)
    expect(nextLevelXp(10)).toBeNull()
    expect(nextLevelXp(1)).toBe(100)
  })
})

describe('conditionFor', () => {
  it('is steady without enough history', () => {
    expect(conditionFor([])).toBe('steady')
    expect(conditionFor([100])).toBe('steady')
  })
  it('is thriving on a rise above 5%', () => {
    expect(conditionFor([100, 110])).toBe('thriving')
    expect(conditionFor([100, 103])).toBe('steady')
    expect(conditionFor([0, 10])).toBe('thriving')
  })
  it('is neglected only after two falling weeks', () => {
    expect(conditionFor([100, 90])).toBe('steady')
    expect(conditionFor([100, 90, 80])).toBe('neglected')
    expect(conditionFor([100, 90, 95])).toBe('thriving')
  })
})

describe('townHallFor', () => {
  it('starts as a level 1 camp', () => {
    const th = townHallFor([], 0)
    expect(th.level).toBe(1)
    expect(th.tierName).toBe('Camp')
    expect(th.nextTierName).toBe('Hamlet')
    expect(th.nextTierScore).toBe(6)
  })
  it('adds building levels and proven learnings', () => {
    expect(townHallFor([1, 1, 2], 2).score).toBe(6)
    expect(townHallFor([1, 1, 2], 2).tierName).toBe('Hamlet')
  })
  it('averages building levels across businesses, so more businesses do not inflate the city', () => {
    const one = townHallFor([4, 4, 4, 4, 4, 4], 3, 1)
    const two = townHallFor([4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4], 3, 2)
    expect(one.score).toBe(27)
    expect(two.score).toBe(27)
  })
  it('reaches every tier and stops at Metropolis', () => {
    const names = [0, 6, 16, 30, 50, 70].map((s) => townHallFor([s], 0).tierName)
    expect(names).toEqual(CITY_TIERS.map((t) => t.name))
    const top = townHallFor([500], 0)
    expect(top.level).toBe(10)
    expect(top.nextTierName).toBeNull()
    expect(top.nextLevelScore).toBeNull()
  })
  it('never drops below the level it has already reached', () => {
    // A second business with only empty lots halves the average.
    const before = townHallFor([5, 5, 5, 5, 5, 5], 0, 1)
    const after = townHallFor([5, 5, 5, 5, 5, 5, 0, 0, 0, 0, 0, 0], 0, 2, before.level)
    expect(before.level).toBe(7)
    expect(after.score).toBe(15)
    expect(after.level).toBe(7)
    expect(after.tierName).toBe('Town')
    expect(after.nextLevelScore).toBe(40)
  })
})

describe('simulateCity', () => {
  it('goes from empty lots to a maxed city', () => {
    const start = simulateCity(null, 0)
    expect(start.demo).toBe(true)
    expect(start.districts.flatMap((d) => d.buildings).every((b) => b.level === 0)).toBe(true)
    expect(start.townHall.tierName).toBe('Camp')
    const end = simulateCity(null, 1)
    expect(end.districts.flatMap((d) => d.buildings).every((b) => b.level === 10)).toBe(true)
    expect(end.townHall.tierName).toBe('Metropolis')
  })
  it('never shrinks the town hall as progress rises', () => {
    let last = 0
    for (let i = 0; i <= 20; i++) {
      const score = simulateCity(null, i / 20).townHall.score
      expect(score).toBeGreaterThanOrEqual(last)
      last = score
    }
  })
})

describe('median', () => {
  it('handles odd, even and empty', () => {
    expect(median([])).toBe(0)
    expect(median([3, 1, 2])).toBe(2)
    expect(median([4, 1, 2, 3])).toBe(2.5)
  })
})
