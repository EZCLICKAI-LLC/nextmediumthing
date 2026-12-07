// The Instagram agent (https://github.com/Jakeschincariol/instagram-agent-skill), installed as a
// git clone in ./instagram-agent. It is a set of Claude skills (reel, caption, carousel, story and a
// humanizer) plus five local Python tools. The hub runs the skills through the local Claude Code CLI
// with read-only access to its folder, then runs the Python tools itself on every draft: the
// humanizer cleans the text, and the hook, beat, caption and human-score checks are kept with the
// draft. Each business gets its own folder with a voice profile, the owner's notes and a log.
import { execFileSync, spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { and, eq } from 'drizzle-orm'
import { DATA_DIR, ROOT, db, schema } from '../db/client.ts'
import { getSettings, saveSettings } from '../settings.ts'
import { ask } from '../brain/engine.ts'
import { buildContext } from '../brain/context.ts'

const { businesses, accounts, contentItems } = schema
type Business = typeof businesses.$inferSelect

export const IG_HOME = path.resolve(process.env.IG_AGENT_HOME || path.join(ROOT, 'instagram-agent'))
const SKILLS = path.join(IG_HOME, 'skills')
const BUSINESSES = path.join(IG_HOME, 'businesses')

export class IgAgentMissing extends Error {
  constructor() {
    super(`The Instagram agent isn't installed. Clone its repo into ${IG_HOME} (or set IG_AGENT_HOME), then try again.`)
  }
}

export function installed(): boolean {
  return existsSync(path.join(SKILLS, 'ig-reel', 'SKILL.md')) && existsSync(path.join(SKILLS, 'ig-human', 'humanize.py'))
}
export function need() {
  if (!installed()) throw new IgAgentMissing()
}

export function status() {
  const ok = installed()
  let version = ''
  if (ok) {
    try {
      version = execFileSync('git', ['-C', IG_HOME, 'log', '-1', '--format=%h %cs'], { encoding: 'utf8' }).trim()
    } catch {
      version = ''
    }
  }
  return { installed: ok, home: IG_HOME, version }
}

/* ---------- one folder per business: voice, owner notes, log ---------- */

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 40) || 'business'

/** The business's folder name, or null if the agent hasn't been set up for it. */
export function folderOf(businessId: number): string | null {
  const slug = getSettings().igBusinesses[String(businessId)]
  return slug && existsSync(path.join(BUSINESSES, slug, 'voice.md')) ? slug : null
}
export const ready = (businessId: number) => installed() && folderOf(businessId) !== null

export const dirOf = (slug: string) => path.join(BUSINESSES, slug)
const voicePath = (slug: string) => path.join(dirOf(slug), 'voice.md')
const notesPath = (slug: string) => path.join(dirOf(slug), 'OWNER-NOTES.md')
const logPath = (slug: string) => path.join(dirOf(slug), 'log.md')

/** Fields in voice.md still empty or only holding the template's guidance. */
export function blanks(text: string): number {
  let n = 0
  for (const line of text.split('\n')) {
    const field = line.match(/^- \*\*[^*]+:\*\*\s*(.*)$/)
    if (field && (!field[1].trim() || field[1].trim().startsWith('('))) n++
    else if (/^(\d+\.|-)\s*$/.test(line.trim())) n++
  }
  return n
}

/** Creates the business's folder, with a voice profile prefilled from what the hub already knows. */
export function setUp(businessId: number): string {
  need()
  const existing = folderOf(businessId)
  if (existing) return existing
  const b = db.select().from(businesses).where(eq(businesses.id, businessId)).get()
  if (!b) throw new Error('That business no longer exists.')
  let slug = slugify(b.name)
  if (Object.values(getSettings().igBusinesses).includes(slug) || existsSync(dirOf(slug))) slug = `${slug}-${b.id}`
  mkdirSync(dirOf(slug), { recursive: true })
  writeFileSync(voicePath(slug), prefill(readFileSync(path.join(IG_HOME, 'templates', 'voice.md'), 'utf8'), b))
  writeFileSync(
    notesPath(slug),
    `# Owner notes: ${b.name}\n\nWritten by the marketing hub each time the owner approves, edits or rejects an Instagram draft. Newest first. Treat these as the owner's rules for this account.\n\n`,
  )
  writeFileSync(logPath(slug), `# Approved Instagram content: ${b.name}\n\n`)
  // Real business details stay on this computer: keep the folders out of the agent's own git history.
  try {
    const exclude = path.join(IG_HOME, '.git', 'info', 'exclude')
    if (!readFileSync(exclude, 'utf8').includes('businesses/')) appendFileSync(exclude, '\nbusinesses/\n')
  } catch {
    // not a git clone; nothing to exclude from
  }
  saveSettings({ igBusinesses: { ...getSettings().igBusinesses, [String(businessId)]: slug } })
  return slug
}

function prefill(template: string, b: Business): string {
  // Drop the "copy this file to ~/.claude" preamble: inside the hub the file already lives in the right place.
  const cut = template.indexOf('\n---\n')
  let text = `# voice.md: ${b.name}\n\nThe Instagram agent reads this before every draft. Fill in every field; it never invents proof, so an empty "Proof I can use" means every draft comes back with {{your number}} in it.\n${cut >= 0 ? template.slice(cut + 4) : template}`
  const handle = db
    .select()
    .from(accounts)
    .where(and(eq(accounts.businessId, b.id), eq(accounts.platform, 'instagram')))
    .get()?.handle
  const fill = (label: string, value: string | undefined | null) => {
    if (!value?.trim()) return
    const filled = value.trim().replace(/\n+/g, ' ')
    text = text.replace(new RegExp(`^(- \\*\\*${label}:\\*\\*)[^\\n]*(\\n  [^\\n]*)*`, 'm'), (_m, head: string) => `${head} ${filled}`)
  }
  fill('Name', b.name)
  fill('Handle', handle)
  fill('What I do, in one sentence', b.description)
  fill('Who I am talking to', b.audience)
  fill('What I sell', b.offer)
  fill('Where my link goes', b.links)
  if (b.voice?.trim()) text = text.replace('## What I sound like\n', () => `## What I sound like\n\n- **Voice, as written in the hub:** ${b.voice.trim().replace(/\n+/g, ' ')}`)
  return text
}

export function readFolder(businessId: number) {
  const slug = folderOf(businessId)
  if (!slug) return { slug: null, voice: '', notes: '', blanks: 0 }
  const voice = readFileSync(voicePath(slug), 'utf8')
  const notes = existsSync(notesPath(slug)) ? readFileSync(notesPath(slug), 'utf8') : ''
  return { slug, voice, notes, blanks: blanks(voice), folder: dirOf(slug) }
}

export function saveFile(businessId: number, file: 'voice' | 'notes', text: string) {
  const slug = folderOf(businessId)
  if (!slug) throw new Error('Set up the Instagram agent for this business first.')
  writeFileSync(file === 'voice' ? voicePath(slug) : notesPath(slug), text.replace(/\r\n/g, '\n'))
  return readFolder(businessId)
}

/** Keeps the owner's verdict where the agent reads it: newest first, under the heading. */
export function addOwnerNote(businessId: number, note: string) {
  const slug = folderOf(businessId)
  if (!slug) return
  const file = notesPath(slug)
  const text = existsSync(file) ? readFileSync(file, 'utf8') : ''
  const entry = `## ${new Date().toLocaleDateString('en-CA')}\n${note.trim()}\n\n`
  const cut = text.search(/^## /m)
  writeFileSync(file, cut >= 0 ? text.slice(0, cut) + entry + text.slice(cut) : text + entry)
}

/** What /ig-reel asks for on "yes": the date, the format, the hook formula and the first line. */
export function logApproved(item: typeof contentItems.$inferSelect) {
  const slug = folderOf(item.businessId)
  const meta = parseMeta(item.meta)
  if (!slug || !meta) return
  const first = (meta.hooks?.[0]?.spoken || item.body.split('\n')[0]).slice(0, 140)
  appendFileSync(logPath(slug), `- ${new Date().toLocaleDateString('en-CA')} · ${meta.format}${meta.hooks?.[0]?.formula ? ` · ${meta.hooks[0].formula}` : ''} · "${first}"\n`)
}

/* ---------- the five local tools ---------- */

export function tool<T>(script: string, input: string, args: string[] = []): T | null {
  // -I: ignore Python env vars and the user's site-packages. Each tool reads stdin with "-".
  const r = spawnSync('python3', ['-I', path.join(SKILLS, script), '-', ...args, '--json'], { input, encoding: 'utf8', timeout: 20_000 })
  try {
    return r.stdout ? (JSON.parse(r.stdout) as T) : null
  } catch {
    return null
  }
}

interface Humanized {
  text: string
  report: {
    invisible: { name?: string; count: number }[]
    typographic: { name: string; count: number; to: string }[]
    lexical: { find: string; replace: string; count: number }[]
    structures: { name: string; count: number; fix: string }[]
  }
}
interface Detected {
  checks: Record<string, { score: number; detail: string }>
  human_score: number
  verdict: 'PASS' | 'REVIEW' | 'FLAGGED'
}
interface CaptionLint {
  visible: string
  truncated: boolean
  checks: { check: string; status: 'PASS' | 'WARN' | 'FAIL'; detail: string }[]
  verdict: 'READY' | 'REVIEW' | 'FIX'
}
interface HookScore {
  hook: string
  score: number
  verdict: string
  weakest: string
  flags: string[]
}
interface BeatSheet {
  wpm: number
  target?: number
  total_seconds: number
  beats: { n: number; start: number; dur: number; label: string; text: string; flags: string[] }[]
  notes?: string[]
}

const sum = (xs: { count: number }[]) => xs.reduce((a, x) => a + x.count, 0)
export const words = (s: string) => s.split(/\s+/).filter(Boolean).length

/** Cleans text with humanize.py and returns the clean text plus what it changed and flagged. */
function humanize(text: string) {
  const h = tool<Humanized>('ig-human/humanize.py', text)
  if (!h) return { text, cleaned: 0, swaps: [] as string[], structures: [] as string[] }
  const r = h.report
  return {
    text: h.text.replace(/\n+$/, ''),
    cleaned: sum(r.invisible) + sum(r.typographic) + sum(r.lexical),
    swaps: [
      ...r.lexical.map((l) => `"${l.find}" → ${l.replace === '(deleted)' ? 'deleted' : `"${l.replace}"`}`),
      ...r.typographic.map((t) => `${t.name.replace(/^\S+\s/, '').toLowerCase()} ×${t.count}`),
      ...(sum(r.invisible) ? [`${sum(r.invisible)} invisible characters`] : []),
    ],
    structures: r.structures.map((s) => `${s.name}: ${s.fix}`),
  }
}

const human = (text: string) => {
  if (words(text) < 12) return undefined
  const d = tool<Detected>('ig-human/detect.py', text)
  return d ? { score: d.human_score, verdict: d.verdict, checks: Object.fromEntries(Object.entries(d.checks).map(([k, v]) => [k, { score: v.score, detail: v.detail }])) } : undefined
}

const lintCaption = (caption: string, keywords: string[]) => {
  const c = tool<CaptionLint>('ig-caption/caption.py', caption, keywords.length ? ['--keywords', keywords.join(',')] : [])
  return c ? { verdict: c.verdict, visible: c.visible, truncated: c.truncated, checks: c.checks.filter((k) => k.status !== 'PASS').concat(c.checks.filter((k) => k.status === 'PASS')) } : undefined
}

/** Speaking pace from the voice file, if the owner timed it. */
function paceOf(voice: string): number | undefined {
  const m = voice.match(/\*\*Pace:\*\*[^\n]*?(\d{3})/)
  const n = m ? Number(m[1]) : NaN
  return n >= 100 && n <= 260 ? n : undefined
}

/* ---------- writing ---------- */

export type Format = 'reel' | 'post' | 'carousel' | 'story'
export const FORMATS: Record<Format, string> = {
  reel: 'a Reel: three scored hooks, the spoken script, on-screen text, and the caption (Job A)',
  post: 'a single photo post: the caption is the content (Job B), plus what the photo should show and its alt text',
  carousel: 'a carousel: slide-by-slide copy (6 to 10 slides), the caption (Job B) and alt text for the cover',
  story: "the day's Story sequence: 3 to 7 frames, which sticker goes where, and the one that moves people into the DMs",
}

export interface IgRequest {
  businessId: number
  format?: Format
  /** The idea. Empty: the agent picks one from the voice file's positions, proof and what has worked. */
  idea?: string
  /** Phrases the owner wants to be found for in Instagram search. */
  keywords?: string[]
  /** Target length of a Reel in seconds. */
  seconds?: number
  /** A hook formula from hooks.json to lead with, e.g. "#5 Time Collapse" (from the weekly plan or trend research). */
  formula?: string
  count?: number
  /** Set when carrying a winning post over from another platform. */
  parent?: { platform: string; body: string }
}

interface AgentDraft {
  format?: Format
  title?: string
  hooks?: { formula?: string; spoken?: string; onscreen?: string }[]
  script?: string
  onscreen?: { at?: string; text?: string }[]
  slides?: { n?: number; label?: string; text?: string; visual?: string }[]
  caption?: string
  alt?: string
  visual?: string
  keywords?: string[]
  why?: string
  needs?: string[]
}

export interface IgMeta {
  ig: true
  folder: string
  format: Format
  idea: string
  keywords: string[]
  hooks?: { formula: string; spoken: string; onscreen: string; score?: number; verdict?: string; weakest?: string; flags?: string[] }[]
  script?: string
  beats?: { total: number; target?: number; wpm: number; flags: string[]; notes: string[]; beats: { start: number; dur: number; label: string; text: string; flags: string[] }[] }
  onscreen?: { at: string; text: string }[]
  slides?: { n: number; label: string; text: string; visual: string }[]
  visual?: string
  alt?: string
  needs?: string[]
  checks: Checks
  /** What the first round's checks flagged, which the agent then rewrote. */
  revised?: string[]
}
interface Checks {
  caption?: ReturnType<typeof lintCaption>
  human?: ReturnType<typeof human>
  scriptHuman?: ReturnType<typeof human>
  /** true: the hub already applied the humanizer's fixes. false: they are waiting (the owner edited the text). */
  applied: boolean
  cleaned: number
  swaps: string[]
  structures: string[]
}

export function skill(name: string, slug: string): string {
  const raw = readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8').replace(/^---[\s\S]*?\n---\n/, '')
  return raw.replaceAll('~/.claude/instagram/', `${dirOf(slug)}/`)
}

function systemPrompt(slug: string): string {
  return `You are the Instagram agent inside the owner's marketing hub. Your instructions are the skills below. They were written for an interactive Claude Code session; inside the hub these differences apply, and they win wherever a skill says otherwise:

- You can read files (Read, Glob, Grep) but you cannot run commands or write files. Do not try to run the Python tools. The hub runs humanize.py, detect.py, caption.py, hookscore.py and beats.py on your answer as soon as you finish and shows the owner every result, so write as if they will run, because they will.
- This business's files are in ${dirOf(slug)}: voice.md (read it first, every time), OWNER-NOTES.md (the owner's verdicts on your earlier drafts, newest first: treat them as rules), log.md (what has been approved), and, if they exist, swipe.md (trend research: formulas working in the niche), audit.md (what has worked on this account, from its own results) and plan.md (this week's plan).
- The skill folder is ${SKILLS}. Read ig-reel/hooks.json before writing hooks.
- You cannot ask the owner anything. If the idea is thin or a number is missing, write the best honest draft with {{your number}}-style placeholders and list what you need in "needs".
- Never fabricate: no invented numbers, clients, outcomes or quotes under the owner's name.
- You never post and you skip logging; the hub logs on approval. Do not build carousel image files: slide copy only.

${['ig-human', 'ig-reel', 'ig-caption', 'ig-carousel', 'ig-story'].map((s) => `\n\n======== SKILL: /${s} ========\n\n${skill(s, slug)}`).join('')}`
}

const JSON_SHAPE = `{"drafts": [{
  "format": "reel|post|carousel|story",
  "title": "short internal name",
  "hooks": [{"formula": "#n Name from hooks.json", "spoken": "the spoken hook line", "onscreen": "the on-screen hook card"}],
  "script": "Reels: the spoken script, one beat per line, starting with the winning hook",
  "onscreen": [{"at": "0:00", "text": "Reels: on-screen card, six words or fewer"}],
  "slides": [{"n": 1, "label": "COVER|STAKE|RECAP|CTA|OPEN|ASK|CLOSE or empty", "text": "carousel slide or story frame copy", "visual": "what is on screen, and the sticker for a story frame"}],
  "caption": "the caption exactly as it would be posted (empty for stories)",
  "visual": "posts: what the photo shows",
  "alt": "alt text for the photo or cover",
  "keywords": ["the search phrases used in the caption"],
  "why": "one or two sentences: the approach and which file, note or result it comes from",
  "needs": ["each placeholder or fact the owner must fill in before posting"]
}]}`

/** The agent writes the draft(s); the hub runs the tools, and once more if the checks flag something. */
export async function writeInstagram(req: IgRequest) {
  need()
  const slug = folderOf(req.businessId)
  if (!slug) throw new Error('Set up the Instagram agent for this business first: Brain → Instagram.')
  const count = Math.min(3, Math.max(1, Math.round(req.count ?? 1)))
  const format = req.format
  const keywords = (req.keywords ?? []).map((k) => k.trim()).filter(Boolean).slice(0, 5)
  const voice = readFileSync(voicePath(slug), 'utf8')
  const wpm = paceOf(voice)

  const task = [
    `# What the hub knows about this business on Instagram\n${buildContext(req.businessId, 'instagram')}`,
    `# Task`,
    format ? `Write ${count === 1 ? '' : `${count} genuinely different versions of `}${FORMATS[format]}.` : `Write ${count === 1 ? 'one draft' : `${count} different drafts`}. Pick the format per idea (reel, post, carousel or story), as the skills say.`,
    req.parent
      ? `This ${req.parent.platform} post did better than usual:\n"""\n${req.parent.body}\n"""\nCarry the idea over to Instagram. Rebuild it for the format; do not copy it.`
      : req.idea?.trim()
        ? `The idea: ${req.idea.trim()}`
        : 'No idea was given: pick one from the voice file (positions, proof) and from what has worked, and say which in "why".',
    keywords.length && `Search phrases the owner wants to be found for: ${keywords.join(', ')}.`,
    req.seconds && `Target Reel length: ${req.seconds} seconds.`,
    req.formula && `Lead with hook formula ${req.formula} from hooks.json; the other hook options can use other formulas.`,
    `Finish your answer with a JSON object and nothing after it. Leave out fields that don't apply to the format:\n${JSON_SHAPE}`,
  ]
    .filter(Boolean)
    .join('\n\n')

  const system = systemPrompt(slug)
  const files = { cwd: IG_HOME, tools: ['Read', 'Glob', 'Grep'] as ('Read' | 'Glob' | 'Grep')[] }
  const run = async (prompt: string) => {
    const reply = await ask({ system, prompt, files, timeoutMs: 8 * 60_000 })
    const parsed = answerJson<{ drafts?: AgentDraft[] }>(reply, 'drafts')
    const list = (parsed.drafts ?? []).filter((d) => (d.caption ?? '').trim() || (d.script ?? '').trim() || d.slides?.length)
    if (!list.length) throw new Error('The Instagram agent came back without a usable draft.')
    return list.slice(0, count)
  }

  let drafts = (await run(task)).map((d) => check(d, format, keywords, req.seconds, wpm))
  // The skills' loop: fix what the tools flag. One automatic round; the owner sees the rest.
  const problems = drafts.map((d) => d.problems)
  if (problems.some((p) => p.length)) {
    const revise = `${task}

# Your first answer, after the hub cleaned it with humanize.py
${JSON.stringify({ drafts: drafts.map((d) => d.agent) })}

# What the tools flagged
${problems.map((p, i) => `Draft ${i + 1}:\n${p.length ? p.map((x) => `- ${x}`).join('\n') : '- nothing; keep it as it is'}`).join('\n\n')}

Rewrite to fix every flag, keeping what works and the same facts. Same JSON shape, same number of drafts, in the same order.`
    const second = await run(revise).catch(() => null)
    if (second && second.length === drafts.length) {
      const redone = second.map((d) => check(d, format, keywords, req.seconds, wpm))
      drafts = redone.map((d, i) => ({ ...d, meta: { ...d.meta, revised: problems[i].length ? problems[i] : undefined } }))
    }
  }

  return drafts.map((d) => ({
    kind: d.meta.format,
    title: String(d.agent.title || `${d.meta.format[0].toUpperCase()}${d.meta.format.slice(1)}`).slice(0, 200),
    body: d.body,
    rationale: String(d.agent.why ?? '').slice(0, 600),
    meta: { ...d.meta, folder: slug, idea: req.idea?.trim() ?? '' },
  }))
}

/** Runs the five tools over one draft: cleans its text and records every score. */
function check(d: AgentDraft, asked: Format | undefined, keywords: string[], seconds?: number, wpm?: number) {
  const format: Format = (['reel', 'post', 'carousel', 'story'] as const).includes(d.format as Format) ? (d.format as Format) : (asked ?? 'post')
  const kw = keywords.length ? keywords : (d.keywords ?? []).filter(Boolean).slice(0, 5)
  const problems: string[] = []
  let cleaned = 0
  const swaps: string[] = []
  const structures: string[] = []
  const clean = (text: string | undefined) => {
    if (!text?.trim()) return ''
    const h = humanize(text)
    cleaned += h.cleaned
    swaps.push(...h.swaps)
    structures.push(...h.structures)
    return h.text
  }

  const caption = clean(d.caption)
  const script = clean(d.script)
  const hooks = (d.hooks ?? [])
    .filter((h) => h.spoken?.trim())
    .map((h) => ({ formula: String(h.formula ?? ''), spoken: clean(h.spoken), onscreen: String(h.onscreen ?? '') }))
  const slides = (d.slides ?? []).map((s, i) => ({ n: Number(s.n) || i + 1, label: String(s.label ?? ''), text: clean(s.text), visual: String(s.visual ?? '') }))
  const onscreen = (d.onscreen ?? []).filter((o) => o.text?.trim()).map((o) => ({ at: String(o.at ?? ''), text: String(o.text) }))

  // Hooks: score them all and put the strongest first.
  if (hooks.length) {
    const scored = tool<HookScore[] | HookScore>('ig-reel/hookscore.py', hooks.map((h) => h.spoken.replace(/\n/g, ' ')).join('\n'))
    const list = Array.isArray(scored) ? scored : scored ? [scored] : []
    hooks.forEach((h, i) => Object.assign(h, list[i] ? { score: list[i].score, verdict: list[i].verdict, weakest: list[i].weakest, flags: list[i].flags } : {}))
    hooks.sort((a, b) => ((b as { score?: number }).score ?? 0) - ((a as { score?: number }).score ?? 0))
    const top = hooks[0] as { score?: number; spoken: string }
    if (format === 'reel' && top.score !== undefined && top.score < 50) problems.push(`The best hook scores ${top.score} (under 50 means there is no hook yet): "${top.spoken}"`)
  }

  let beats: IgMeta['beats']
  if (script) {
    const args = [...(seconds ? ['--target', String(seconds)] : []), ...(wpm ? ['--wpm', String(wpm)] : [])]
    const b = tool<BeatSheet>('ig-reel/beats.py', script, args)
    if (b) {
      const flags = b.beats.flatMap((x) => x.flags.map((f) => `Beat ${x.n} (${x.label || 'mid'}): ${f}`))
      beats = { total: b.total_seconds, target: b.target, wpm: b.wpm, flags, notes: b.notes ?? [], beats: b.beats.map((x) => ({ start: x.start, dur: x.dur, label: x.label, text: x.text, flags: x.flags })) }
      problems.push(...flags.slice(0, 6))
    }
  }

  const captionLint = caption ? lintCaption(caption, kw) : undefined
  for (const c of captionLint?.checks ?? []) if (c.status === 'FAIL') problems.push(`Caption ${c.check}: ${c.detail}`)
  const captionHuman = caption ? human(caption) : undefined
  if (captionHuman?.verdict === 'FLAGGED') problems.push(`Caption human score ${captionHuman.score} (FLAGGED): ${Object.entries(captionHuman.checks).sort((a, b) => a[1].score - b[1].score)[0]?.[1].detail}`)
  const scriptHuman = script ? human(script) : undefined
  if (scriptHuman?.verdict === 'FLAGGED') problems.push(`Script human score ${scriptHuman.score} (FLAGGED)`)
  problems.push(...[...new Set(structures)].map((s) => `Structural tell, rewrite by hand: ${s}`))

  // What goes in the queue's text box is what gets posted: the caption, or for a story the frames.
  const body =
    caption ||
    (format === 'story' ? slides.map((s) => `${s.n}. ${s.text}${s.visual ? `\n   (${s.visual})` : ''}`).join('\n') : '') ||
    script ||
    slides.map((s) => `${s.n}. ${s.text}`).join('\n')

  const meta: Omit<IgMeta, 'folder' | 'idea'> = {
    ig: true,
    format,
    keywords: kw,
    hooks: hooks.length ? hooks : undefined,
    script: script || undefined,
    beats,
    onscreen: onscreen.length ? onscreen : undefined,
    slides: slides.length ? slides : undefined,
    visual: d.visual?.trim() || undefined,
    alt: d.alt?.trim() || undefined,
    needs: (d.needs ?? []).filter(Boolean).slice(0, 10),
    checks: { caption: captionLint, human: captionHuman, scriptHuman, applied: true, cleaned, swaps: [...new Set(swaps)].slice(0, 20), structures: [...new Set(structures)] },
  }
  const agent: AgentDraft = { ...d, caption, script, hooks, slides }
  return { body, agent, problems, meta: meta as IgMeta }
}

/** Runs the caption checks again after the owner edits the text. Cheap and local. */
export function recheck(contentId: number) {
  const item = db.select().from(contentItems).where(eq(contentItems.id, contentId)).get()
  const meta = item && parseMeta(item.meta)
  if (!item || !meta) return null
  const h = humanize(item.body)
  const isCaption = meta.format !== 'story'
  meta.checks = {
    ...meta.checks,
    caption: isCaption ? lintCaption(item.body, meta.keywords) : undefined,
    human: human(item.body),
    // What the humanizer would still change in the owner's text, without changing it.
    applied: h.cleaned === 0,
    swaps: h.swaps,
    structures: h.structures,
    cleaned: h.cleaned,
  }
  db.update(contentItems).set({ meta: JSON.stringify(meta) }).where(eq(contentItems.id, contentId)).run()
  return meta
}

/** Applies the humanizer's automatic fixes to a draft's text. */
export function humanizeItem(contentId: number) {
  const item = db.select().from(contentItems).where(eq(contentItems.id, contentId)).get()
  if (!item) throw new Error('That draft no longer exists.')
  const h = humanize(item.body)
  db.update(contentItems).set({ body: h.text, updatedAt: new Date().toISOString() }).where(eq(contentItems.id, contentId)).run()
  recheck(contentId)
}

export function parseMeta(text: string): IgMeta | null {
  if (!text) return null
  try {
    const m = JSON.parse(text)
    return m && m.ig ? (m as IgMeta) : null
  } catch {
    return null
  }
}

/* ---------- research: the weekly plan, the post audit and trend search ---------- */

export const readFiles = { tools: ['Read', 'Glob', 'Grep'] as ('Read' | 'Glob' | 'Grep')[] }

/** System prompt for the skills that plan and analyse rather than write a post. */
export function researchSystem(slug: string, skills: string[]): string {
  return `You are the Instagram agent inside the owner's marketing hub. Your instructions are the skills below. They were written for an interactive Claude Code session; inside the hub these differences apply, and they win wherever a skill says otherwise:

- You can read files (Read, Glob, Grep) but you cannot run commands, write files or browse. The hub has already run any Python tool the skill needs and gives you the output. The hub writes your result to the business folder for the other skills to read.
- This business's files are in ${dirOf(slug)}: voice.md, OWNER-NOTES.md, log.md, and if they exist swipe.md, audit.md and plan.md. The skill folder is ${SKILLS}; hook formulas are in ig-reel/hooks.json.
- You cannot ask the owner anything. Work from what you are given, and say plainly what is missing and how much that limits the answer.
- Never fabricate: no invented numbers, accounts, results or quotes. Name only accounts the owner gave you or that appear in their data.
${skills.map((x) => `\n\n======== SKILL: /${x} ========\n\n${skill(x, slug)}`).join('')}`
}

/**
 * The JSON object an answer ends with, found by its first key. Tries each place it could start, last
 * first, and shrinks the end until it parses. On failure the raw reply is kept for diagnosis.
 */
export function answerJson<T>(reply: string, marker: string): T {
  const text = reply.replace(/```(?:json)?/gi, '')
  const starts = [...text.matchAll(new RegExp(`\\{\\s*"${marker}"`, 'g'))].map((m) => m.index!).reverse()
  for (const start of starts) {
    for (let end = text.lastIndexOf('}'); end > start; end = text.lastIndexOf('}', end - 1)) {
      try {
        return JSON.parse(text.slice(start, end + 1)) as T
      } catch {
        // keep shrinking
      }
    }
  }
  try {
    writeFileSync(path.join(DATA_DIR, 'last-unreadable-agent-reply.txt'), reply)
  } catch {
    // diagnosis only
  }
  throw new Error("The Instagram agent's answer couldn't be read. Try again.")
}

/** Runs a research skill and returns the JSON object its answer ends with. */
export async function runResearch<T>(slug: string, skills: string[], prompt: string, marker: string): Promise<T> {
  const reply = await ask({ system: researchSystem(slug, skills), prompt, files: { cwd: IG_HOME, ...readFiles }, timeoutMs: 8 * 60_000 })
  return answerJson<T>(reply, marker)
}

/* ---------- training: a voice profile from the owner's own posts ---------- */

/** Drafts voice.md from three or more of the owner's own captions or reel transcripts. The owner reviews it before saving. */
export async function voiceFromSamples(businessId: number, samples: string): Promise<string> {
  need()
  const slug = folderOf(businessId)
  if (!slug) throw new Error('Set up the Instagram agent for this business first.')
  if (words(samples) < 40) throw new Error('Paste at least three of your own captions or reel transcripts, so there is enough to hear the voice in.')
  const current = readFileSync(voicePath(slug), 'utf8')
  const template = readFileSync(path.join(IG_HOME, 'templates', 'voice.md'), 'utf8')
  const system = `You write voice.md, the voice profile an Instagram agent reads before every draft. The blank template, with the guidance for each field:\n\n${template}\n\nRules: infer only what the samples show. Keep every field the current file already fills in unless the samples clearly contradict it. Put two or three of the samples, verbatim, under "Three of my own reels or captions that sound most like me". Never invent proof, numbers, clients or positions: leave those fields empty if the samples and the business facts don't state them. Answer with the complete file in Markdown and nothing else.`
  const prompt = `# What the hub knows about the business\n${buildContext(businessId, 'instagram')}\n\n# The current voice.md\n${current}\n\n# The owner's own posts\n"""\n${samples.trim()}\n"""\n\nWrite the complete updated voice.md.`
  const reply = await ask({ system, prompt, timeoutMs: 4 * 60_000 })
  const text = reply.replace(/^```(?:markdown|md)?\n/, '').replace(/\n```\s*$/, '').trim()
  if (!text.includes('##')) throw new Error("The voice profile came back empty. Try again with a few more samples.")
  return `${text}\n`
}
