import { and, eq, inArray } from 'drizzle-orm'
import { db, schema } from '../../db/client.ts'
import { PLATFORMS, metricLabel, type PlatformId } from '../../../shared/platforms.ts'
import { median } from '../../../shared/city.ts'
import { judgedMetric } from '../../scoring/cityState.ts'
import { postResults } from '../../scoring/data.ts'
import { bestTimes } from '../../scoring/timing.ts'
import { ask, extractJson } from '../engine.ts'
import { BRAIN_SYSTEM, buildContext } from '../context.ts'
import { Skip, withRun } from '../runs.ts'

const { knowledge } = schema
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

interface Analysis {
  learnings?: { title?: string; body?: string; evidence?: string; confidence?: number }[]
  confirmed?: number[]
  contradicted?: number[]
}

/**
 * Looks at the last four weeks of results on one platform and turns them into learnings.
 * A learning the new results back up again is marked proven; one they contradict is retired.
 */
export function analyzeResults(businessId: number, platform: PlatformId) {
  const p = PLATFORMS[platform]
  return withRun('Learn from results', { businessId, platform }, async () => {
    const { metric } = judgedMetric(businessId, platform)
    const since = new Date(Date.now() - 28 * 86400_000).toISOString()
    const results = postResults(businessId, platform, metric, since)
    if (results.length < 4) throw new Skip(`Needs at least 4 posts with results on ${p.name}; there ${results.length === 1 ? 'is' : 'are'} ${results.length}.`)

    const med = median(results.map((r) => r.value))
    const table = results
      .sort((a, b) => b.value - a.value)
      .map((r) => `- ${metricLabel(platform, metric)} ${r.value} | posted ${r.item.postedAt} | topic: ${r.item.topic || 'none'}\n  ${r.item.body.slice(0, 500).replace(/\n/g, ' ')}`)
      .join('\n')
    const times = bestTimes(results).slice(0, 3).map((t) => `${DAYS[t.day]} ${t.hour}:00 (avg ${Math.round(t.average)} over ${t.posts} posts)`)

    const open = db
      .select()
      .from(knowledge)
      .where(and(eq(knowledge.kind, 'learning'), eq(knowledge.platform, platform), eq(knowledge.businessId, businessId), eq(knowledge.status, 'active')))
      .all()

    const prompt = `${buildContext(businessId, platform)}
# Results on ${p.name}, last four weeks (best first). Median ${metricLabel(platform, metric)}: ${med}
${table}

Best posting times so far: ${times.length ? times.join('; ') : 'not enough repeat slots to say'}

# Learnings still waiting to be proven
${open.map((k) => `- id ${k.id}: ${k.body}`).join('\n') || '(none)'}

# Task
Compare what did well with what did not. Reply with only a JSON object:
- "learnings": up to 3 new, specific, reusable lessons not already listed, each {"title", "body", "evidence", "confidence" (0 to 1)}. Only claim what these results support; with this little data, keep confidence modest.
- "confirmed": ids of waiting learnings that these results back up again
- "contradicted": ids of waiting learnings that these results go against`

    const a = extractJson<Analysis>(await ask({ system: BRAIN_SYSTEM, prompt }))
    const openIds = new Set(open.map((k) => k.id))
    const ids = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter((n) => openIds.has(n)) : [])
    const confirmed = ids(a.confirmed)
    const contradicted = ids(a.contradicted).filter((n) => !confirmed.includes(n))
    const stamp = new Date().toISOString()
    if (confirmed.length) db.update(knowledge).set({ status: 'proven', updatedAt: stamp }).where(inArray(knowledge.id, confirmed)).run()
    if (contradicted.length) db.update(knowledge).set({ status: 'retired', updatedAt: stamp }).where(inArray(knowledge.id, contradicted)).run()

    const fresh = (a.learnings ?? []).filter((l) => l && typeof l.body === 'string' && l.body.trim()).slice(0, 3)
    for (const l of fresh) {
      db.insert(knowledge)
        .values({
          scope: 'platform',
          businessId,
          platform,
          kind: 'learning',
          title: String(l.title ?? '').slice(0, 200),
          body: String(l.body),
          evidence: String(l.evidence ?? '').slice(0, 1000),
          confidence: Math.min(1, Math.max(0, Number(l.confidence) || 0.5)),
          source: 'brain',
        })
        .run()
    }
    return {
      summary: `${p.name}: ${fresh.length} new, ${confirmed.length} proven, ${contradicted.length} retired`,
      value: { added: fresh.length, confirmed: confirmed.length, retired: contradicted.length },
    }
  })
}
