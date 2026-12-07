import { execFile } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'

/**
 * The shared company brain (the private repo EZCLICKAI-LLC/ezclick-brain): brand rules and
 * talking points decided by the founders for EZCLICK AI's products (College Swipe Scholars,
 * CollegeSwipe). The hub reads its BRAND.md and MARKETING.md into the context of every task
 * for those businesses, so drafts follow the same pitch lines and rules as the products.
 *
 * - Where: HUB_COMPANY_BRAIN, else a sibling folder of this repo, `../ezclick-brain`.
 * - Which businesses: names matching HUB_COMPANY_BRAIN_MATCH (a case-insensitive regex),
 *   by default CollegeSwipe or Scholars. Other businesses get nothing from it.
 * - If the folder is missing, nothing changes: the context is exactly what it was before.
 * - It's pulled from GitHub at most once an hour, in the background; a failed pull is ignored.
 */

const ROOT = path.resolve(import.meta.dirname, '..', '..')
export const companyBrainDir = () => process.env.HUB_COMPANY_BRAIN || path.resolve(ROOT, '..', 'ezclick-brain')
const matcher = () => new RegExp(process.env.HUB_COMPANY_BRAIN_MATCH || 'college\\s*swipe|scholar', 'i')

/** The brain files the hub reads, in order, and how much of each. */
export const COMPANY_FILES = [
  { file: 'BRAND.md', limit: 6000 },
  { file: 'MARKETING.md', limit: 6000 },
] as const

export function usesCompanyBrain(businessName: string | null | undefined): boolean {
  return !!businessName && matcher().test(businessName)
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + '…' : s)

/**
 * The context section for a business, or '' when it doesn't use the company brain or the
 * brain isn't there. `read` returns a file's text or null; it's injectable for tests.
 */
export function companySection(businessName: string | null | undefined, read: (file: string) => string | null): string {
  if (!usesCompanyBrain(businessName)) return ''
  const docs = COMPANY_FILES.map(({ file, limit }) => {
    const text = read(file)?.trim()
    return text ? `### From ${file}\n${clip(text, limit)}` : ''
  }).filter(Boolean)
  if (!docs.length) return ''
  return `## Company brand and talking points (the founders' shared brain; applies to ${businessName})
These are fixed company decisions: never break them (for example, never promise a student will win money, and never write the mascot's name as a possessive). Within them, the owner's playbook and recent feedback for each platform still guide the details.

${docs.join('\n\n')}
`
}

let lastPull = 0
function pullNowAndThen(dir: string) {
  const now = Date.now()
  if (now - lastPull < 60 * 60_000) return
  lastPull = now
  // Background, best effort: a fast-forward pull only, never blocking a task.
  execFile('git', ['-C', dir, 'pull', '--ff-only', '-q'], { timeout: 30_000 }, () => undefined)
}

/** The section read from disk, for buildContext. */
export function companyContext(businessName: string | null | undefined): string {
  if (!usesCompanyBrain(businessName)) return ''
  const dir = companyBrainDir()
  if (!existsSync(dir)) return ''
  if (existsSync(path.join(dir, '.git'))) pullNowAndThen(dir)
  return companySection(businessName, (file) => {
    try {
      return readFileSync(path.join(dir, file), 'utf8')
    } catch {
      return null
    }
  })
}
