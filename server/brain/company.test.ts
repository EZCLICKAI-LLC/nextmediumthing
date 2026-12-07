import { describe, expect, it } from 'vitest'
import { companySection, usesCompanyBrain } from './company.ts'

const files: Record<string, string> = {
  'BRAND.md': '# Brand\n- The pitch: "Bold.org shows you a list. Bucks goes looking for you."',
  'MARKETING.md': '# Marketing\n| For parents | "One local award can pay for the whole season." |',
}
const read = (f: string) => files[f] ?? null

describe('company brain', () => {
  it('applies to CollegeSwipe businesses only', () => {
    expect(usesCompanyBrain('CollegeSwipe Scholars: Bucks')).toBe(true)
    expect(usesCompanyBrain('College Swipe')).toBe(true)
    expect(usesCompanyBrain('Another Business')).toBe(false)
    expect(usesCompanyBrain(null)).toBe(false)
  })

  it('adds nothing for another business', () => {
    expect(companySection('Another Business', read)).toBe('')
  })

  it('adds the brand and talking points for a CollegeSwipe business', () => {
    const s = companySection('CollegeSwipe Scholars: Bucks', read)
    expect(s).toContain('## Company brand and talking points')
    expect(s).toContain('Bucks goes looking for you')
    expect(s).toContain('One local award can pay for the whole season.')
    expect(s.indexOf('From BRAND.md')).toBeLessThan(s.indexOf('From MARKETING.md'))
  })

  it('adds nothing when the brain is missing', () => {
    expect(companySection('CollegeSwipe Scholars: Bucks', () => null)).toBe('')
  })

  it('reads whichever files exist', () => {
    const s = companySection('CollegeSwipe Scholars: Bucks', (f) => (f === 'BRAND.md' ? files[f] : null))
    expect(s).toContain('From BRAND.md')
    expect(s).not.toContain('From MARKETING.md')
  })
})
