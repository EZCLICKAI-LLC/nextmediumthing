// The Instagram agent's research skills, run from the hub:
//   /ig-plan   the week: what to post, which format, when, and who to engage with
//   /ig-audit  a post-mortem on what has been posted, ranked by outlier multiple
//   /ig-viral  trend research: the owner captures reels while browsing; the hub ranks
//              them with swipe.py and the agent says what they mean
// Each result is kept in the business folder as JSON (for the hub) and Markdown (for the
// other skills, which read plan.md, audit.md and swipe.md before they write).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { and, desc, eq } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { addDays, weekStart } from '../../shared/platforms.ts'
import { buildContext } from '../brain/context.ts'
import { withRun } from '../brain/runs.ts'
import { dirOf, folderOf, need, parseMeta, runResearch, tool, words, type Format } from './index.ts'

const { contentItems, metricSnapshots, goals, knowledge, businesses } = schema

function folder(businessId: number): string {
  need()
  const slug = folderOf(businessId)
  if (!slug) throw new Error('Set up the Instagram agent for this business first.')
  return slug
}
const file = (slug: string, name: string) => path.join(dirOf(slug), name)
function readJson<T>(slug: string, name: string): T | null {
  try {
    return existsSync(file(slug, name)) ? (JSON.parse(readFileSync(file(slug, name), 'utf8')) as T) : null
  } catch {
    return null
  }
}
const writeJson = (slug: string, name: string, v: unknown) => writeFileSync(file(slug, name), JSON.stringify(v, null, 2))
const nameOf = (businessId: number) => db.select().from(businesses).where(eq(businesses.id, businessId)).get()?.name ?? 'this business'

/* ---------- what the hub knows about posted Instagram content ---------- */

interface PostRow {
  id: number
  date: string
  format: string
  formula: string
  firstLine: string
  results: Record<string, number>
}

function postedInstagram(businessId: number): PostRow[] {
  const posts = db
    .select()
    .from(contentItems)
    .where(and(eq(contentItems.businessId, businessId), eq(contentItems.platform, 'instagram'), eq(contentItems.status, 'posted')))
    .orderBy(desc(contentItems.postedAt))
    .limit(60)
    .all()
  const snaps = db.select().from(metricSnapshots).where(and(eq(metricSnapshots.businessId, businessId), eq(metricSnapshots.platform, 'instagram'))).orderBy(metricSnapshots.id).all()
  return posts.map((p) => {
    const results: Record<string, number> = {}
    for (const s of snaps) if (s.contentItemId === p.id) results[s.metric] = s.value // latest wins
    const meta = parseMeta(p.meta)
    return {
      id: p.id,
      // local calendar date, not UTC
      date: p.postedAt ? new Date(p.postedAt).toLocaleDateString('en-CA') : '',
      format: meta?.format ?? p.kind,
      formula: meta?.hooks?.[0]?.formula ?? '',
      firstLine: (meta?.hooks?.[0]?.spoken || p.title || p.body.split('\n')[0]).slice(0, 120),
      results,
    }
  })
}

const median = (xs: number[]) => {
  if (!xs.length) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

function postsTable(rows: PostRow[]) {
  const med = median(rows.map((r) => r.results.views).filter((v) => v > 0))
  const lines = rows.map((r) => {
    const v = r.results.views
    const mult = v && med ? `${(v / med).toFixed(1)}x` : '?'
    const other = Object.entries(r.results)
      .filter(([k]) => k !== 'views')
      .map(([k, n]) => `${k} ${n}`)
      .join(', ')
    return `| ${r.date} | ${r.format} | ${r.formula || '-'} | ${v ?? '-'} | ${mult} | ${other || '-'} | ${r.firstLine.replace(/\|/g, '/')} |`
  })
  return {
    median: med,
    withViews: rows.filter((r) => r.results.views > 0).length,
    table: `| posted | format | hook formula | views | multiple of median | other results | first line |\n|---|---|---|---|---|---|---|\n${lines.join('\n')}`,
  }
}

/* ---------- /ig-plan: the week ---------- */

export interface PlanSlot {
  date: string
  time: string
  format: Format | 'stories' | 'engage' | 'rest'
  type: string
  formula: string
  angle: string
  /** The draft written from this slot, once the owner asks for it. */
  draftId?: number
}
export interface Plan {
  weekOf: string
  slots: PlanSlot[]
  stories: string
  engage: { reach: string[]; peers: string[]; buyers: string[] }
  timing: string
  notes: string[]
  at: string
}

/** The week to plan: this week until Wednesday, after that next week. */
function weekToPlan(): string {
  const day = new Date().getDay() // 0 Sunday
  return day >= 1 && day <= 3 ? weekStart() : addDays(weekStart(), 7)
}

export function planWeek(businessId: number, input: { happened?: string; accounts?: string }) {
  const slug = folder(businessId)
  return withRun('Instagram agent plans the week', { businessId, platform: 'instagram' }, async () => {
    const weekOf = weekToPlan()
    const dates = Array.from({ length: 7 }, (_, i) => addDays(weekOf, i))
    const posts = postedInstagram(businessId)
    const { table } = postsTable(posts.slice(0, 20))
    const goal = db.select().from(goals).where(and(eq(goals.businessId, businessId), eq(goals.platform, 'instagram'))).all()
    const prompt = [
      `# What the hub knows about this business on Instagram\n${buildContext(businessId, 'instagram')}`,
      goal.length && `Weekly goals: ${goal.map((g) => `${g.metric} ${g.target}`).join(', ')}`,
      posts.length ? `# Recent Instagram posts and results\n${table}` : '# Recent Instagram posts\nNone recorded in the hub yet.',
      `# What actually happened this week, from the owner\n${input.happened?.trim() || '(nothing given: take angles from voice.md, the log and the research files, and say in notes that real events make better posts)'}`,
      `# Accounts the owner wants to be visible to\n${input.accounts?.trim() || '(none given)'}`,
      `# Task
Plan the week of ${weekOf} (${dates[0]} to ${dates[6]}) as /ig-plan says. Read voice.md, log.md, and swipe.md and audit.md if they exist. One slot per day: a post (reel, carousel or post), "stories" only, "engage" only, or "rest". Times are the audience's local time, 24-hour.
For the engagement list, use only accounts the owner named or that appear in swipe.md. For any of the 10 places you can't fill, write "Find: " and what kind of account to look for.

Finish with a JSON object and nothing after it:
{"slots": [{"date": "YYYY-MM-DD", "time": "19:30 or empty", "format": "reel|carousel|post|stories|engage|rest", "type": "proof|teach|opinion|story|offer or empty", "formula": "#n Name from hooks.json, or empty", "angle": "the specific angle, from what actually happened"}], "stories": "the daily Stories plan in one or two sentences", "engage": {"reach": ["5"], "peers": ["3"], "buyers": ["2"]}, "timing": "one sentence on why these times, and how much they matter", "notes": ["anything missing that would make the plan better"]}`,
    ]
      .filter(Boolean)
      .join('\n\n')

    const out = await runResearch<Partial<Plan>>(slug, ['ig-plan'], prompt, 'slots')
    const slots = (out.slots ?? [])
      .filter((s) => dates.includes(String(s.date)))
      .map((s) => ({
        date: String(s.date),
        time: /^\d{1,2}:\d{2}$/.test(String(s.time ?? '')) ? String(s.time).padStart(5, '0') : '',
        format: (['reel', 'carousel', 'post', 'stories', 'engage', 'rest'].includes(String(s.format)) ? s.format : 'rest') as PlanSlot['format'],
        type: String(s.type ?? ''),
        formula: String(s.formula ?? ''),
        angle: String(s.angle ?? ''),
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
    if (!slots.length) throw new Error('The plan came back empty. Try again.')
    const list = (x: unknown) => (Array.isArray(x) ? x.map(String).filter(Boolean).slice(0, 10) : [])
    const plan: Plan = {
      weekOf,
      slots,
      stories: String(out.stories ?? ''),
      engage: { reach: list(out.engage?.reach), peers: list(out.engage?.peers), buyers: list(out.engage?.buyers) },
      timing: String(out.timing ?? ''),
      notes: list(out.notes),
      at: new Date().toISOString(),
    }
    savePlan(slug, plan)
    const posting = slots.filter((s) => ['reel', 'carousel', 'post'].includes(s.format)).length
    return { summary: `Week of ${weekOf} for ${nameOf(businessId)}: ${posting} ${posting === 1 ? 'post' : 'posts'} planned`, value: plan }
  })
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function savePlan(slug: string, plan: Plan) {
  writeJson(slug, 'plan.json', plan)
  const md = [
    `# Plan: week of ${plan.weekOf}`,
    '',
    ...plan.slots.map((s) => `- ${DAY[new Date(`${s.date}T12:00:00`).getDay()]} ${s.date} ${s.time || ''} ${s.format.toUpperCase()} ${s.type.toUpperCase()} ${s.formula} - ${s.angle}`.replace(/\s+/g, ' ')),
    '',
    `Stories: ${plan.stories}`,
    '',
    `Engage: reach ${plan.engage.reach.join(', ')}; peers ${plan.engage.peers.join(', ')}; buyers ${plan.engage.buyers.join(', ')}`,
  ].join('\n')
  writeFileSync(file(slug, 'plan.md'), `${md}\n`)
}

export const readPlan = (businessId: number) => {
  const slug = folderOf(businessId)
  return slug ? readJson<Plan>(slug, 'plan.json') : null
}

/** Marks a plan slot as drafted, so the plan shows the draft and the daily routine skips it. */
export function markSlot(businessId: number, index: number, draftId: number) {
  const slug = folder(businessId)
  const plan = readJson<Plan>(slug, 'plan.json')
  if (!plan?.slots[index]) return
  plan.slots[index].draftId = draftId
  savePlan(slug, plan)
}

/** Local date and time of a slot as an ISO timestamp, or null if it has no time. */
export const slotTime = (s: PlanSlot) => (s.time ? new Date(`${s.date}T${s.time}:00`).toISOString() : null)

/** The daily routine's pick: the next post slot from today on that has no draft yet. */
export function nextOpenSlot(businessId: number): { index: number; slot: PlanSlot } | null {
  const plan = readPlan(businessId)
  if (!plan) return null
  const today = new Date().toLocaleDateString('en-CA')
  const index = plan.slots.findIndex((s) => s.date >= today && !s.draftId && ['reel', 'carousel', 'post'].includes(s.format))
  return index >= 0 ? { index, slot: plan.slots[index] } : null
}

/* ---------- /ig-audit: what has worked on this account ---------- */

export interface Audit {
  period: string
  posts: number
  medianViews: number
  top: { label: string; multiple: string; detail: string }[]
  bottom: { label: string; multiple: string; detail: string }[]
  findings: { claim: string; evidence: string; confidence: 'high' | 'medium' | 'low'; gap?: boolean }[]
  stop: string
  more: string
  profileProblem: boolean
  sample: string
  at: string
}

export function auditPosts(businessId: number, input: { insights?: string }) {
  const slug = folder(businessId)
  return withRun('Instagram agent audits posts', { businessId, platform: 'instagram' }, async () => {
    const posts = postedInstagram(businessId)
    const { table, median: med, withViews } = postsTable(posts)
    const pasted = input.insights?.trim() ?? ''
    if (withViews < 3 && words(pasted) < 20)
      throw new Error('There is not enough to audit yet. Add views to at least three posted Instagram posts on the Content page, or paste your Instagram insights here.')

    const prompt = [
      `# What the hub knows about this business on Instagram\n${buildContext(businessId, 'instagram')}`,
      posts.length
        ? `# Posts recorded in the hub (the multiple is computed by the hub against the median of ${med} views)\n${table}`
        : '# Posts recorded in the hub\nNone.',
      pasted && `# Insights the owner pasted\n"""\n${pasted}\n"""`,
      `# Task
Audit this account as /ig-audit says. Read log.md for the hook formula each post used. Combine both sources; if the same post appears in both, count it once. Compute what you can from the numbers given and say which metrics were missing. State every finding with its evidence and how confident it is; with few posts, say so rather than inventing a pattern.

Finish with a JSON object and nothing after it:
{"findings": [{"claim": "the finding, plainly", "evidence": "the numbers behind it", "confidence": "high|medium|low", "kind": "pattern (something about what works or doesn't on this account) or gap (data that is missing)"}], "period": "first to last post date", "posts": 0, "median_views": 0, "top": [{"label": "format, formula and first words", "multiple": "18.2x", "detail": "views, non-follower share, hold at 3s, sends: whatever is known"}], "bottom": [same shape], "stop": "one line", "more": "one line", "profile_problem": false, "sample": "one sentence on sample size and what it supports"}`,
    ]
      .filter(Boolean)
      .join('\n\n')

    const out = await runResearch<Record<string, unknown>>(slug, ['ig-audit'], prompt, 'findings')
    const rows = (x: unknown) =>
      (Array.isArray(x) ? x : []).slice(0, 5).map((r) => ({ label: String(r?.label ?? ''), multiple: String(r?.multiple ?? ''), detail: String(r?.detail ?? '') }))
    const findings = (Array.isArray(out.findings) ? out.findings : [])
      .filter((f) => f?.claim)
      .slice(0, 8)
      .map((f) => ({ claim: String(f.claim), evidence: String(f.evidence ?? ''), gap: f.kind === 'gap', confidence: (['high', 'medium', 'low'].includes(f.confidence) ? f.confidence : 'low') as Audit['findings'][number]['confidence'] }))
    if (!findings.length) throw new Error('The audit came back without findings. Try again.')
    const audit: Audit = {
      period: String(out.period ?? ''),
      posts: Number(out.posts) || posts.length,
      medianViews: Number(out.median_views) || med,
      top: rows(out.top),
      bottom: rows(out.bottom),
      findings,
      stop: String(out.stop ?? ''),
      more: String(out.more ?? ''),
      profileProblem: out.profile_problem === true,
      sample: String(out.sample ?? ''),
      at: new Date().toISOString(),
    }
    writeJson(slug, 'audit.json', audit)
    writeFileSync(
      file(slug, 'audit.md'),
      `# Audit: ${audit.posts} posts, ${audit.period}, median views ${audit.medianViews}\n\n${audit.findings.map((f, i) => `${i + 1}. ${f.claim} (${f.confidence}) Evidence: ${f.evidence}`).join('\n')}\n\nSTOP: ${audit.stop}\nDO MORE: ${audit.more}\n${audit.sample}\n`,
    )
    toBrain(businessId, audit)
    return { summary: `${audit.posts} posts audited for ${nameOf(businessId)}, ${findings.length} findings`, value: audit }
  })
}

/** The findings become the brain's Instagram learnings, replacing the last audit's. */
function toBrain(businessId: number, audit: Audit) {
  const prefix = 'Instagram audit: '
  for (const k of db.select().from(knowledge).where(and(eq(knowledge.businessId, businessId), eq(knowledge.platform, 'instagram'), eq(knowledge.kind, 'learning'))).all())
    if (k.title.startsWith(prefix) && k.status === 'active') db.update(knowledge).set({ status: 'retired', updatedAt: new Date().toISOString() }).where(eq(knowledge.id, k.id)).run()
  // Only patterns become learnings; notes about missing data stay in the audit.
  for (const f of audit.findings.filter((x) => !x.gap))
    db.insert(knowledge)
      .values({
        scope: 'platform',
        businessId,
        platform: 'instagram',
        kind: 'learning',
        title: `${prefix}${f.claim.slice(0, 120)}`,
        body: f.claim,
        evidence: f.evidence,
        confidence: f.confidence === 'high' ? 0.8 : f.confidence === 'medium' ? 0.6 : 0.4,
        source: 'brain',
      })
      .run()
}

/** How many posted Instagram posts have views recorded: what an audit can work from. */
export const postsWithViews = (businessId: number) => postedInstagram(businessId).filter((r) => r.results.views > 0).length

export const readAudit = (businessId: number) => {
  const slug = folderOf(businessId)
  return slug ? readJson<Audit>(slug, 'audit.json') : null
}

/* ---------- /ig-viral: trend research ---------- */

export interface Capture {
  account: string
  followers: string
  median: string
  views: string
  hook: string
  length: string
  cta: string
}
const COLS: (keyof Capture)[] = ['account', 'followers', 'median', 'views', 'hook', 'length', 'cta']
const clean = (s: unknown) => String(s ?? '').replace(/[\t\n\r]+/g, ' ').trim()

export function readCaptures(businessId: number): Capture[] {
  const slug = folderOf(businessId)
  if (!slug || !existsSync(file(slug, 'captures.tsv'))) return []
  const [, ...lines] = readFileSync(file(slug, 'captures.tsv'), 'utf8').split('\n').filter((l) => l.trim())
  return lines.map((l) => {
    const cells = l.split('\t')
    return Object.fromEntries(COLS.map((c, i) => [c, cells[i] ?? ''])) as unknown as Capture
  })
}

export function saveCaptures(businessId: number, rows: Partial<Capture>[]) {
  const slug = folder(businessId)
  const keep = rows.map((r) => COLS.map((c) => clean(r[c]))).filter((cells) => cells.some(Boolean)).slice(0, 500)
  writeFileSync(file(slug, 'captures.tsv'), `${COLS.join('\t')}\n${keep.map((c) => c.join('\t')).join('\n')}\n`)
  return readCaptures(businessId)
}

/** Turns notes the owner copied while browsing into capture rows. Not saved: the owner checks them first. */
export async function parseCaptures(businessId: number, notes: string): Promise<Capture[]> {
  const slug = folder(businessId)
  if (words(notes) < 5) throw new Error('Paste what you copied while browsing: handles, follower counts, view counts and the first line of each reel.')
  const out = await runResearch<{ rows?: Partial<Capture>[] }>(
    slug,
    [],
    `The owner browsed Instagram and copied these notes about reels in their niche:\n"""\n${notes.trim()}\n"""\n\nTurn them into one row per reel. Copy numbers exactly as written (expand 48K to 48000, 1.2M to 1200000). "median" is the account's typical recent views, only if the notes give it. "hook" is the reel's first line in the creator's words. Leave a field empty when the notes don't say; never estimate.\n\nAnswer with only: {"rows": [{"account": "@handle", "followers": "", "median": "", "views": "", "hook": "", "length": "seconds", "cta": ""}]}`,
    'rows',
  )
  return (out.rows ?? []).map((r) => Object.fromEntries(COLS.map((c) => [c, clean(r[c])])) as unknown as Capture)
}

interface SwipeOut {
  baseline: string
  n: number
  accounts: number
  reels: { account: string; views: number; baseline: number; outlier: number | null; formula: string; formula_id: number | null; hook: string; hook_score: number | null; words: number }[]
  top_formulas: [string, number][]
  top_hook_score: number | null
  bottom_hook_score: number | null
  top_words: number | null
  bottom_words: number | null
  unclassified: number
}
export interface Trends {
  swipe: SwipeOut
  overIndex: { formula: string; note: string }[]
  structure: string[]
  unclassified: string
  yours: { formula: string; hook: string; onscreen: string }[]
  confidence: string
  at: string
}

export function researchTrends(businessId: number) {
  const slug = folder(businessId)
  return withRun('Instagram agent reads the trends', { businessId, platform: 'instagram' }, async () => {
    const rows = readCaptures(businessId).filter((r) => Number(r.views.replace(/\D/g, '')) > 0 && r.hook.trim())
    if (rows.length < 6) throw new Error(`Capture at least 6 reels with views and a hook first (${rows.length} so far). Forty across six accounts is what supports a claim.`)
    const tsv = `${COLS.join('\t')}\n${rows.map((r) => COLS.map((c) => r[c]).join('\t')).join('\n')}\n`
    const swipe = tool<SwipeOut>('ig-viral/swipe.py', tsv, ['--out', file(slug, 'swipe.md')])
    if (!swipe) throw new Error("swipe.py couldn't read the captures. Check that views are numbers.")

    const prompt = `# swipe.py output (outlier multiple = views / the account's ${swipe.baseline})
${JSON.stringify({ ...swipe, reels: swipe.reels.map((r) => ({ ...r, length: rows.find((x) => x.hook === r.hook)?.length, cta: rows.find((x) => x.hook === r.hook)?.cta })) })}

# Task
Do steps 4 and 5 of /ig-viral for this batch. Read voice.md so "your version" is in the owner's voice, with their own story and proof (placeholders like {{your number}} where they have none). Be plain about sample size.

Finish with a JSON object and nothing after it:
{"over_index": [{"formula": "#n Name", "note": "counts top vs bottom, and why it matters"}], "structure": ["what the top third share that the bottom third don't"], "unclassified": "what the unclassified hooks have in common, or that they are noise", "yours": [{"formula": "#n Name", "hook": "a hook line the owner could say tomorrow", "onscreen": "the on-screen card"}], "confidence": "one sentence on sample size and what it supports"}`
    const out = await runResearch<Record<string, unknown>>(slug, ['ig-viral'], prompt, 'over_index')
    const arr = (x: unknown) => (Array.isArray(x) ? x : [])
    const trends: Trends = {
      swipe,
      overIndex: arr(out.over_index).slice(0, 5).map((o) => ({ formula: String(o?.formula ?? ''), note: String(o?.note ?? '') })),
      structure: arr(out.structure).map(String).slice(0, 5),
      unclassified: String(out.unclassified ?? ''),
      yours: arr(out.yours).filter((y) => y?.hook).slice(0, 5).map((y) => ({ formula: String(y.formula ?? ''), hook: String(y.hook), onscreen: String(y.onscreen ?? '') })),
      confidence: String(out.confidence ?? ''),
      at: new Date().toISOString(),
    }
    writeJson(slug, 'trends.json', trends)
    // swipe.py wrote the ranked file; add what it means so /ig-reel and /ig-plan read that too.
    const md = readFileSync(file(slug, 'swipe.md'), 'utf8')
    writeFileSync(
      file(slug, 'swipe.md'),
      `${md}\n# What it means\n\n${trends.overIndex.map((o) => `- ${o.formula}: ${o.note}`).join('\n')}\n${trends.structure.map((x) => `- ${x}`).join('\n')}\n\nUnclassified: ${trends.unclassified}\n\n${trends.confidence}\n\n# Our versions\n\n${trends.yours.map((y) => `- ${y.formula}: "${y.hook}" (on screen: ${y.onscreen})`).join('\n')}\n`,
    )
    return { summary: `${swipe.n} reels from ${swipe.accounts} accounts ranked for ${nameOf(businessId)}`, value: trends }
  })
}

export const readTrends = (businessId: number) => {
  const slug = folderOf(businessId)
  return slug ? readJson<Trends>(slug, 'trends.json') : null
}
