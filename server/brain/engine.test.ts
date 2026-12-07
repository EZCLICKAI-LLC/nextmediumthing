import { describe, expect, it } from 'vitest'
import { extractJson } from './engine.ts'

describe('extractJson', () => {
  it('reads plain JSON', () => {
    expect(extractJson('[{"a":1}]')).toEqual([{ a: 1 }])
  })
  it('reads JSON inside a code fence with prose around it', () => {
    expect(extractJson('Here you go:\n```json\n{"a":[1,2]}\n```\nHope that helps')).toEqual({ a: [1, 2] })
  })
  it('ignores trailing brackets in prose', () => {
    expect(extractJson('[{"a":1}] and then [not json]')).toEqual([{ a: 1 }])
  })
  it('throws when there is no JSON', () => {
    expect(() => extractJson('no data here')).toThrow()
  })
})
