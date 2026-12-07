import { describe, expect, it, vi } from 'vitest'

vi.mock('../../db/client.ts', () => ({ db: {}, schema: { accounts: {}, contentItems: {}, knowledge: {}, businesses: {}, goals: {}, buildingXp: {}, brainRuns: {} }, DATA_DIR: '/tmp', ROOT: '/tmp' }))

const { winners } = await import('./crossPollinate.ts')
const r = (id: number, value: number) => ({ item: { id } as any, value })

describe('winners', () => {
  it('needs four posts before calling anything a winner', () => {
    expect(winners([r(1, 10), r(2, 10), r(3, 900)])).toEqual([])
  })
  it('picks posts at 1.5× the median or better, best first', () => {
    const out = winners([r(1, 100), r(2, 100), r(3, 100), r(4, 160), r(5, 400), r(6, 140)])
    expect(out.map((x) => x.item.id)).toEqual([5])
    const out2 = winners([r(1, 100), r(2, 100), r(3, 100), r(4, 100), r(5, 400), r(6, 150)])
    expect(out2.map((x) => x.item.id)).toEqual([5, 6])
  })
})
