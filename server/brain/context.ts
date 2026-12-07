import { and, desc, eq, isNull, or } from 'drizzle-orm'
import { db, schema } from '../db/client.ts'
import { PLATFORMS, metricLabel, type PlatformId } from '../../shared/platforms.ts'
import { companyContext, usesCompanyBrain } from './company.ts'

const { businesses, knowledge, goals } = schema

export const BRAIN_SYSTEM = `You are the head of marketing for the owner's businesses. You run a small team of channel specialists (TikTok, YouTube Shorts, Instagram, Facebook, X, Reddit, cold email) and you are the one who remembers everything: each business, each platform's playbook, what the owner liked and rejected, and what the numbers showed.

How you work:
- Write in the voice of the business you are working on, using only what you have been told about it. Never invent facts, numbers, customers, testimonials or results.
- Follow the owner's playbook and feedback for the platform over your own habits. Recent feedback outranks older notes.
- Every platform is different. Do not paste one platform's post onto another; carry the idea across and rebuild it for the format.
- On Reddit the goal is to be a useful member: answer the question first, follow each subreddit's rules, never disguise promotion, and mention the business only where it is allowed and relevant, saying you are affiliated.
- Cold email is judged on reply rate: short, specific to the recipient, one clear ask, no misleading subject lines.
- When you lack the information to do something well, say what you need instead of guessing.
- Be direct and brief with the owner.`

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + '…' : s)

function section(title: string, lines: string[]): string {
  return lines.length ? `## ${title}\n${lines.join('\n')}\n` : ''
}

function entry(k: typeof knowledge.$inferSelect): string {
  const head = k.title ? `${k.title}: ` : ''
  const tail = k.kind === 'learning' ? ` (${k.status === 'proven' ? 'proven' : `confidence ${Math.round(k.confidence * 100)}%`})` : ''
  // Playbooks are the owner's instructions for a platform, so they are read in full (within reason).
  return `- ${head}${clip(k.body, k.kind === 'playbook' ? 6000 : 900)}${tail}`
}

/** Everything the brain should have in front of it for a task on one business and, optionally, one platform. */
export function buildContext(businessId: number | null, platform: PlatformId | null): string {
  const parts: string[] = []

  if (businessId !== null) {
    const b = db.select().from(businesses).where(eq(businesses.id, businessId)).get()
    if (b) {
      parts.push(
        section(`Business: ${b.name}`, [
          b.description && `What it is: ${b.description}`,
          b.offer && `What it sells: ${b.offer}`,
          b.audience && `Who it is for: ${b.audience}`,
          b.voice && `Voice: ${b.voice}`,
          b.links && `Links: ${b.links}`,
        ].filter(Boolean) as string[]),
      )
      // The founders' brand rules and talking points, for EZCLICK's own products only.
      parts.push(companyContext(b.name))
    }
  } else {
    const all = db.select().from(businesses).all()
    parts.push(section('Businesses', all.map((b) => `- ${b.name}: ${clip(b.description || b.offer || 'no description yet', 300)}`)))
    // Once, even if several businesses use it.
    const first = all.find((b) => usesCompanyBrain(b.name))
    if (first) parts.push(companyContext(first.name).replace(/applies to [^)]*\)/, 'applies to the CollegeSwipe businesses)'))
  }

  const rows = db
    .select()
    .from(knowledge)
    .where(
      and(
        or(eq(knowledge.status, 'active'), eq(knowledge.status, 'proven')),
        businessId !== null ? or(isNull(knowledge.businessId), eq(knowledge.businessId, businessId)) : undefined,
        platform !== null ? or(isNull(knowledge.platform), eq(knowledge.platform, platform)) : undefined,
      ),
    )
    .orderBy(desc(knowledge.updatedAt))
    .all()

  const pick = (kind: string, limit: number) => rows.filter((k) => k.kind === kind).slice(0, limit)

  parts.push(section('Facts', pick('fact', 30).map(entry)))
  parts.push(section('Voice rules', pick('voice', 20).map(entry)))
  if (platform) {
    const p = PLATFORMS[platform]
    parts.push(section(`Platform: ${p.name}`, [`Aim: ${p.aim}`]))
    parts.push(section(`${p.name} playbook`, pick('playbook', 12).map(entry)))
  } else {
    parts.push(section('Platform playbooks', pick('playbook', 20).map((k) => `- [${k.platform ?? 'all'}] ${clip(k.body, 400)}`)))
  }
  parts.push(section('What the results have taught us', pick('learning', 20).map(entry)))
  parts.push(section("The owner's recent feedback on drafts (newest first)", pick('feedback', 15).map(entry)))

  if (businessId !== null && platform) {
    const g = db.select().from(goals).where(and(eq(goals.businessId, businessId), eq(goals.platform, platform))).all()
    parts.push(section('Weekly goals', g.map((x) => `- ${metricLabel(platform, x.metric)}: ${x.target}${x.note ? ` (${x.note})` : ''}`)))
  }

  return parts.filter(Boolean).join('\n') || 'Nothing has been taught to you yet.'
}

/** True once the owner has written at least one playbook entry for this platform. */
export function isTrained(businessId: number, platform: PlatformId): boolean {
  const row = db
    .select({ id: knowledge.id })
    .from(knowledge)
    .where(
      and(
        eq(knowledge.kind, 'playbook'),
        eq(knowledge.platform, platform),
        or(isNull(knowledge.businessId), eq(knowledge.businessId, businessId)),
        or(eq(knowledge.status, 'active'), eq(knowledge.status, 'proven')),
      ),
    )
    .get()
  return !!row
}
