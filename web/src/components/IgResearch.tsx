// Brain → Instagram: the agent's weekly plan, post audit and trend research for one business,
// with its voice profile and notes alongside.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useAction, useLoad } from '../api.ts'
import { useHub } from '../App.tsx'
import { BusinessSelect, Field, NeedBusiness, fmtNum, fmtWhen } from './bits.tsx'
import { IgTraining, useIgAgent } from './IgAgent.tsx'

interface Slot {
  date: string
  time: string
  format: 'reel' | 'carousel' | 'post' | 'stories' | 'engage' | 'rest'
  type: string
  formula: string
  angle: string
  draftId?: number
}
interface Plan {
  weekOf: string
  slots: Slot[]
  stories: string
  engage: { reach: string[]; peers: string[]; buyers: string[] }
  timing: string
  notes: string[]
  at: string
}
interface Row {
  label: string
  multiple: string
  detail: string
}
interface Audit {
  period: string
  posts: number
  medianViews: number
  top: Row[]
  bottom: Row[]
  findings: { claim: string; evidence: string; confidence: 'high' | 'medium' | 'low'; gap?: boolean }[]
  stop: string
  more: string
  profileProblem: boolean
  sample: string
  at: string
}
interface Capture {
  account: string
  followers: string
  median: string
  views: string
  hook: string
  length: string
  cta: string
}
interface Trends {
  swipe: {
    baseline: string
    n: number
    accounts: number
    reels: { account: string; views: number; baseline: number; outlier: number | null; formula: string; formula_id: number | null; hook: string; hook_score: number | null }[]
  }
  overIndex: { formula: string; note: string }[]
  structure: string[]
  unclassified: string
  yours: { formula: string; hook: string; onscreen: string }[]
  confidence: string
  at: string
}
interface Research {
  plan: Plan | null
  audit: Audit | null
  trends: Trends | null
  captures: Capture[]
  postsWithViews: number
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const POSTS = ['reel', 'carousel', 'post']
const FORMAT = { reel: 'Reel', carousel: 'Carousel', post: 'Photo post', stories: 'Stories only', engage: 'Engage only', rest: 'Rest' }
const time12 = (t: string) => (t ? new Date(`2000-01-01T${t}:00`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '')
const LONG = 'Takes two to four minutes.'

function PlanSection({ businessId, plan, reload }: { businessId: number; plan: Plan | null; reload: () => void }) {
  const [happened, setHappened] = useState('')
  const [accounts, setAccounts] = useState('')
  const make = useAction()
  const write = useAction()
  const [writing, setWriting] = useState<number | null>(null)
  return (
    <section className="ig-research">
      <h2>Weekly plan</h2>
      <p className="muted">
        What to post, in which format and when, built from your voice, the log of what you've approved, your audit and your trend research. Each post day can be written with one click; the daily routine writes the next one on its own.
      </p>
      {plan && (
        <>
          <h3>
            Week of {new Date(`${plan.weekOf}T12:00:00`).toLocaleDateString([], { month: 'long', day: 'numeric' })} <span className="muted">planned {fmtWhen(plan.at)}</span>
          </h3>
          <table className="ig-plan">
            <tbody>
              {plan.slots.map((s, i) => {
                const isPost = POSTS.includes(s.format)
                return (
                  <tr key={s.date} className={isPost ? '' : 'is-quiet'}>
                    <th>
                      {DAY[new Date(`${s.date}T12:00:00`).getDay()]} {Number(s.date.slice(8))}
                    </th>
                    <td className="muted">{time12(s.time)}</td>
                    <td>
                      <strong>{FORMAT[s.format]}</strong>
                      {s.type && <span className="muted"> · {s.type}</span>}
                    </td>
                    <td>
                      {s.angle}
                      {s.formula && <span className="muted"> · hook {s.formula}</span>}
                    </td>
                    <td className="ig-plan-act">
                      {isPost &&
                        (s.draftId ? (
                          <Link to="/content">In the queue</Link>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-quiet btn-small"
                            disabled={write.busy}
                            onClick={() => {
                              setWriting(i)
                              void write.run(async () => (await api.post(`/ig/business/${businessId}/plan/${i}/draft`), reload())).finally(() => setWriting(null))
                            }}
                          >
                            {writing === i ? 'Writing…' : 'Write it'}
                          </button>
                        ))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {write.busy && <p className="muted">The agent is writing it, timed for that slot. {LONG}</p>}
          {write.error && <p className="note note-bad">{write.error}</p>}
          {plan.stories && <p>Stories: {plan.stories}</p>}
          <div className="ig-engage">
            {(
              [
                ['Reach', plan.engage.reach, 'Comment early, where a good comment gets seen'],
                ['Peers', plan.engage.peers, 'Same size, same field'],
                ['Buyers', plan.engage.buyers, 'Comment for weeks before any DM'],
              ] as const
            ).map(([label, list, hint]) => (
              <div key={label}>
                <h4>{label}</h4>
                <p className="muted">{hint}</p>
                <ul>
                  {list.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {plan.timing && <p className="muted">{plan.timing}</p>}
          {plan.notes.length > 0 && (
            <ul className="muted">
              {plan.notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
        </>
      )}
      <Field label="What actually happened this week?" hint="A customer call, a number, a mistake, something new. Real events make the angles; without them the plan works from your voice profile.">
        <textarea value={happened} onChange={(e) => setHappened(e.target.value)} rows={3} />
      </Field>
      <Field label="Accounts you want to be seen by (optional)" hint="Handles, separated by commas. The engagement list only names accounts you give it or that are in your trend research.">
        <input value={accounts} onChange={(e) => setAccounts(e.target.value)} placeholder="@account, @another" />
      </Field>
      <div className="actions">
        <button type="button" className="btn" disabled={make.busy} onClick={() => void make.run(async () => (await api.post(`/ig/business/${businessId}/plan`, { happened, accounts }), setHappened(''), reload()))}>
          {make.busy ? 'Planning the week…' : plan ? 'Plan the week again' : 'Plan the week'}
        </button>
        {make.busy && <span className="muted">{LONG}</span>}
      </div>
      {make.error && <p className="note note-bad">{make.error}</p>}
    </section>
  )
}

const CONF = { high: 'good', medium: 'ok', low: 'bad' } as const

function AuditSection({ businessId, audit, withViews, reload }: { businessId: number; audit: Audit | null; withViews: number; reload: () => void }) {
  const [insights, setInsights] = useState('')
  const run = useAction()
  const rows = (title: string, list: Row[]) =>
    list.length > 0 && (
      <div>
        <h4>{title}</h4>
        <table className="ig-ranked">
          <tbody>
            {list.map((r, i) => (
              <tr key={i}>
                <td className="mono">{r.multiple}</td>
                <td>
                  {r.label}
                  {r.detail && <span className="muted"> · {r.detail}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  return (
    <section className="ig-research">
      <h2>Post audit</h2>
      <p className="muted">
        Ranks what you've posted by how far each post beat your own median, not by raw views, and says what separates the hits from the misses. Its findings go into the brain as Instagram learnings and into the next plan.
      </p>
      {audit && (
        <>
          <h3>
            {audit.posts} posts{audit.period && `, ${audit.period}`}, median {fmtNum(audit.medianViews)} views <span className="muted">audited {fmtWhen(audit.at)}</span>
          </h3>
          <ol className="ig-findings">
            {audit.findings.map((f, i) => (
              <li key={i}>
                <p>
                  {f.gap ? <span className="pill pill-ok">missing data</span> : <span className={`pill pill-${CONF[f.confidence]}`}>{f.confidence}</span>} {f.claim}
                </p>
                {f.evidence && <p className="muted">{f.evidence}</p>}
              </li>
            ))}
          </ol>
          {(audit.stop || audit.more) && (
            <div className="ig-verdict">
              {audit.stop && (
                <p>
                  <strong>Stop:</strong> {audit.stop}
                </p>
              )}
              {audit.more && (
                <p>
                  <strong>Do more:</strong> {audit.more}
                </p>
              )}
            </div>
          )}
          {audit.profileProblem && <p className="note">Posts are reaching new people but not turning them into followers. That's a profile problem, not a hook problem.</p>}
          <div className="ig-two">
            {rows('Top', audit.top)}
            {rows('Bottom', audit.bottom)}
          </div>
          {audit.sample && <p className="muted">{audit.sample}</p>}
        </>
      )}
      <Field
        label="Paste your Instagram insights (optional)"
        hint={`The hub has views for ${withViews} posted ${withViews === 1 ? 'post' : 'posts'}. Paste more from Instagram's insights for each post: views, reach, non-follower share, watch time, saves, shares, follows. Hold at 3 seconds matters most.`}
      >
        <textarea value={insights} onChange={(e) => setInsights(e.target.value)} rows={4} />
      </Field>
      <div className="actions">
        <button type="button" className="btn" disabled={run.busy} onClick={() => void run.run(async () => (await api.post(`/ig/business/${businessId}/audit`, { insights }), reload()))}>
          {run.busy ? 'Auditing…' : audit ? 'Audit again' : 'Audit my posts'}
        </button>
        {run.busy && <span className="muted">{LONG}</span>}
      </div>
      {run.error && <p className="note note-bad">{run.error}</p>}
    </section>
  )
}

const COLS: [keyof Capture, string, string][] = [
  ['account', 'Account', '@handle'],
  ['followers', 'Followers', '48000'],
  ['median', 'Typical views', '11000'],
  ['views', 'This reel', '412000'],
  ['hook', 'First line, as they said it', ''],
  ['length', 'Seconds', '22'],
  ['cta', 'Their ask', ''],
]
const blank = (): Capture => ({ account: '', followers: '', median: '', views: '', hook: '', length: '', cta: '' })

function TrendSection({ businessId, saved, trends, reload }: { businessId: number; saved: Capture[]; trends: Trends | null; reload: () => void }) {
  const [rows, setRows] = useState<Capture[]>(saved.length ? saved : [blank()])
  const [notes, setNotes] = useState('')
  const act = useAction()
  const parse = useAction()
  const write = useAction()
  const [writing, setWriting] = useState<number | null>(null)
  useEffect(() => setRows(saved.length ? saved : [blank()]), [saved])
  const dirty = JSON.stringify(rows.filter((r) => Object.values(r).some(Boolean))) !== JSON.stringify(saved)
  const usable = saved.filter((r) => Number(r.views.replace(/\D/g, '')) > 0 && r.hook.trim()).length
  const set = (i: number, k: keyof Capture, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))

  return (
    <section className="ig-research">
      <h2>Trend search</h2>
      <p className="muted">
        Finds the hook formulas working in your niche by how far each reel beat its own account's typical views. You do the looking: browse 6 to 12 accounts in your own Instagram (4 in your niche, 4 with the same audience in another niche, 2 to 4 much bigger
        ones for format only), about a dozen reels each, and note each one here. The hub never browses Instagram for you, because automated collection gets accounts blocked.
      </p>

      {trends && (
        <>
          <h3>
            {trends.swipe.n} reels from {trends.swipe.accounts} accounts <span className="muted">ranked {fmtWhen(trends.at)}, against each account's {trends.swipe.baseline === 'account median' ? 'typical views' : 'follower count'}</span>
          </h3>
          <table className="ig-ranked">
            <tbody>
              {trends.swipe.reels.map((r, i) => (
                <tr key={i}>
                  <td className="mono">{r.outlier ? `${r.outlier.toFixed(1)}x` : '?'}</td>
                  <td>
                    “{r.hook}”
                    <span className="muted">
                      {' '}
                      · {r.account} · {fmtNum(r.views)} views · {r.formula_id ? `#${r.formula_id} ${r.formula}` : 'no formula'}
                      {r.hook_score !== null && ` · hook ${Math.round(r.hook_score)}`}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {trends.overIndex.length > 0 && (
            <>
              <h4>What's over-indexing</h4>
              <ul>
                {trends.overIndex.map((o, i) => (
                  <li key={i}>
                    <strong>{o.formula}</strong> {o.note}
                  </li>
                ))}
              </ul>
            </>
          )}
          {trends.structure.length > 0 && (
            <ul>
              {trends.structure.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
          {trends.unclassified && <p className="muted">Hooks with no formula: {trends.unclassified}</p>}
          {trends.confidence && <p className="muted">{trends.confidence}</p>}
          {trends.yours.length > 0 && (
            <>
              <h4>Your versions</h4>
              <ul className="ig-yours">
                {trends.yours.map((y, i) => (
                  <li key={i}>
                    <div>
                      <p>“{y.hook}”</p>
                      <p className="muted">
                        {y.formula}
                        {y.onscreen && ` · on screen: ${y.onscreen}`}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn btn-quiet btn-small"
                      disabled={write.busy}
                      onClick={() => {
                        setWriting(i)
                        void write
                          .run(() => api.post('/brain/draft', { businessId, platform: 'instagram', count: 1, brief: `Hook to build on: "${y.hook}"`, instagram: { format: 'reel', formula: y.formula } }))
                          .finally(() => setWriting(null))
                      }}
                    >
                      {writing === i ? 'Writing…' : 'Write this Reel'}
                    </button>
                  </li>
                ))}
              </ul>
              {write.busy && <p className="muted">{LONG} It lands in Content, waiting for you.</p>}
              {write.error && <p className="note note-bad">{write.error}</p>}
            </>
          )}
        </>
      )}

      <h3>Reels you've captured</h3>
      <div className="ig-capture-wrap">
        <table className="ig-capture">
          <thead>
            <tr>
              {COLS.map(([, label]) => (
                <th key={label}>{label}</th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {COLS.map(([k, label, ph]) => (
                  <td key={k} className={`cap-${k}`}>
                    <input aria-label={`${label}, row ${i + 1}`} value={r[k]} placeholder={ph} onChange={(e) => set(i, k, e.target.value)} />
                  </td>
                ))}
                <td>
                  <button type="button" className="btn btn-quiet btn-small" aria-label={`Remove row ${i + 1}`} onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [blank()])}>
                    Remove
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="actions">
        <button type="button" className="btn btn-quiet" onClick={() => setRows([...rows, blank()])}>
          Add a row
        </button>
        <button type="button" className="btn" disabled={act.busy || !dirty} onClick={() => void act.run(async () => (await api.put(`/ig/business/${businessId}/captures`, { rows }), reload()))}>
          Save reels
        </button>
        <button type="button" className="btn" disabled={act.busy || dirty || usable < 6} onClick={() => void act.run(async () => (await api.post(`/ig/business/${businessId}/trends`), reload()))}>
          {act.busy ? 'Ranking…' : 'Rank them and say what it means'}
        </button>
        <span className="muted">{dirty ? 'Save first.' : usable < 6 ? `Needs 6 reels with views and a first line (${usable} so far).` : act.busy ? LONG : `${usable} reels ready.`}</span>
      </div>
      {act.error && <p className="note note-bad">{act.error}</p>}
      <Field label="Or paste your notes" hint="Whatever you copied while browsing: handles, follower counts, view counts, first lines. The agent turns it into rows above for you to check and save. It copies numbers as written and never guesses.">
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} />
      </Field>
      <div className="actions">
        <button
          type="button"
          className="btn btn-quiet"
          disabled={parse.busy || !notes.trim()}
          onClick={() =>
            void parse.run(async () => {
              const r = await api.post<{ rows: Capture[] }>(`/ig/business/${businessId}/captures/parse`, { notes })
              setRows([...rows.filter((x) => Object.values(x).some(Boolean)), ...r.rows])
              setNotes('')
            })
          }
        >
          {parse.busy ? 'Reading your notes…' : 'Turn my notes into rows'}
        </button>
      </div>
      {parse.error && <p className="note note-bad">{parse.error}</p>}
    </section>
  )
}

const SECTIONS = [
  { id: 'plan', label: 'Weekly plan' },
  { id: 'audit', label: 'Post audit' },
  { id: 'trends', label: 'Trend search' },
  { id: 'voice', label: 'Voice and notes' },
] as const

/** Brain → Instagram. */
export function InstagramTab() {
  const { businesses, loaded } = useHub()
  const [businessId, setBusinessId] = useState<number | null>(businesses[0]?.id ?? null)
  const [section, setSection] = useState<(typeof SECTIONS)[number]['id']>('plan')
  const ig = useIgAgent(businessId)
  const research = useLoad<Research>(businessId !== null && ig.folder?.slug ? `/ig/business/${businessId}/research` : null)
  useEffect(() => {
    if (businessId === null && businesses[0]) setBusinessId(businesses[0].id)
  }, [businesses, businessId])

  if (loaded && businesses.length === 0) return <NeedBusiness what="The Instagram agent works per business. Add one first." />
  if (ig.status && !ig.status.installed)
    return (
      <p className="note">
        The Instagram agent isn't installed. Clone its repo into <code>{ig.status.home}</code> and reload this page.
      </p>
    )
  const ready = !!ig.folder?.slug
  return (
    <>
      <div className="row row-tight">
        <Field label="Business">
          <BusinessSelect value={businessId} onChange={setBusinessId} />
        </Field>
      </div>
      {ig.folder && !ready ? (
        <IgTraining fixed={businessId} key={businessId} onSetUp={ig.reload} />
      ) : (
        <>
          <div className="tabs tabs-sub" role="tablist">
            {SECTIONS.map((s) => (
              <button key={s.id} type="button" role="tab" aria-selected={section === s.id} className="tab" onClick={() => setSection(s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          {section === 'voice' && <IgTraining fixed={businessId} key={businessId} />}
          {businessId !== null && research.data && (
            <>
              {section === 'plan' && <PlanSection businessId={businessId} plan={research.data.plan} reload={research.reload} />}
              {section === 'audit' && <AuditSection businessId={businessId} audit={research.data.audit} withViews={research.data.postsWithViews} reload={research.reload} />}
              {section === 'trends' && <TrendSection businessId={businessId} saved={research.data.captures} trends={research.data.trends} reload={research.reload} />}
            </>
          )}
          {research.error && <p className="note note-bad">{research.error}</p>}
        </>
      )}
    </>
  )
}
