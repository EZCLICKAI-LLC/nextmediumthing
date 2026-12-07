// Martha, the owner's cold-email agent, inside the hub: the fields she needs to write an
// email, her self-score and her judge's score on each draft, and her per-business training.
import { useEffect, useState } from 'react'
import { api, useAction, useLoad, type ContentItem } from '../api.ts'
import { useHub } from '../App.tsx'
import { Field } from './bits.tsx'

export type Scenario = 'first_touch' | 'follow_up' | 'reply'

interface Status {
  installed: boolean
  home: string
  version: string
  projects: string[]
}
export interface Project {
  slug: string | null
  context: string
  notes: string
  blanks: number
  folder?: string
}
type Scores = Partial<Record<(typeof CRITERIA)[number][0], number>>
interface Meta {
  martha?: boolean
  scenario?: Scenario
  prospect?: string
  theirMessage?: string
  stage?: string
  gate?: string
  selfScore?: Scores
  threadCard?: string
  judge?: { scores: Scores; total: number; pass: boolean; autoFail: string[]; notes: string; at: string }
}

const CRITERIA = [
  ['relevance', 'Relevance'],
  ['specificity', 'Specific'],
  ['brevity', 'Brief'],
  ['curiosity', 'Curiosity'],
  ['one_ask', 'One ask'],
  ['low_pressure', 'Low pressure'],
  ['honesty', 'Honest'],
  ['tone', 'Tone'],
  ['objection_skill', 'Objections'],
  ['reply_likelihood', 'Gets a reply'],
] as const

const AUTO_FAIL: Record<string, string> = {
  tool_words: 'talks about tools instead of their result',
  client_story: 'mentions other clients',
  unapproved_price: 'a price or term not in the context file',
  upfront_charge: 'an upfront charge not in the context file',
  invented_number: 'a number with no source',
  over_110_words: 'over 110 words',
  multiple_asks: 'more than one ask',
  missing_opt_out: 'no opt-out line',
  pressure: 'pressure or fake urgency',
  lying: 'something untrue or deceptive',
}

/** Martha's install status, and the chosen business's project. */
export function useMartha(businessId: number | null) {
  const status = useLoad<Status>(businessId === null ? null : '/martha')
  const project = useLoad<Project>(businessId === null ? null : `/martha/business/${businessId}`)
  return {
    status: status.data,
    project: project.data,
    reload: () => void (status.reload(), project.reload()),
  }
}

interface FieldsProps {
  businessId: number | null
  project: Project | null
  scenario: Scenario
  setScenario: (s: Scenario) => void
  prospect: string
  setProspect: (s: string) => void
  theirMessage: string
  setTheirMessage: (s: string) => void
  thread: string
  setThread: (s: string) => void
  brief: string
  setBrief: (s: string) => void
  onSetUp: () => void
}

/** What Martha needs to write one email. She invents nothing, so the facts come from you. */
export function MarthaFields(p: FieldsProps) {
  const setup = useAction()
  if (!p.project) return null
  if (!p.project.slug) {
    return (
      <div className="note">
        <p>Martha writes this business's cold email, but she needs her context file for it first: what you sell, prices, proof you're allowed to use, and your postal address for the opt-out footer.</p>
        <div className="actions">
          <button type="button" className="btn" disabled={setup.busy} onClick={() => void setup.run(async () => (await api.post(`/martha/business/${p.businessId}/setup`), p.onSetUp()))}>
            {setup.busy ? 'Setting up…' : 'Set up Martha for this business'}
          </button>
        </div>
        {setup.error && <p className="note note-bad">{setup.error}</p>}
      </div>
    )
  }
  return (
    <>
      {p.project.blanks > 0 && (
        <p className="note">
          Martha's context file for this business still has {p.project.blanks} {p.project.blanks === 1 ? 'blank' : 'blanks'}. She won't claim anything that isn't filled in, so
          fill it in under Brain → Cold email with Martha before sending real emails.
        </p>
      )}
      <div className="row row-tight">
        <Field label="Kind of email">
          <select className="wide-select" value={p.scenario} onChange={(e) => p.setScenario(e.target.value as Scenario)}>
            <option value="first_touch">First email to a new prospect</option>
            <option value="follow_up">Follow-up, no answer yet</option>
            <option value="reply">Reply to someone who wrote back</option>
          </select>
        </Field>
      </div>
      <Field
        label="Who is it to, and what have you checked about them?"
        hint="Name, business, role, and facts you verified yourself: something on their site, their reviews, their hours. Martha uses only what you write here."
      >
        <textarea value={p.prospect} onChange={(e) => p.setProspect(e.target.value)} rows={4} required={p.scenario !== 'reply'} />
      </Field>
      {p.scenario === 'reply' && (
        <Field label="Their message">
          <textarea value={p.theirMessage} onChange={(e) => p.setTheirMessage(e.target.value)} rows={4} required />
        </Field>
      )}
      {p.scenario !== 'first_touch' && (
        <Field label="Earlier emails in the thread (optional)" hint="Paste them oldest first, so she doesn't repeat herself.">
          <textarea value={p.thread} onChange={(e) => p.setThread(e.target.value)} rows={3} />
        </Field>
      )}
      <Field label="Anything else? (optional)">
        <input value={p.brief} onChange={(e) => p.setBrief(e.target.value)} />
      </Field>
    </>
  )
}

const parse = (s: string): Meta | null => {
  try {
    return s ? (JSON.parse(s) as Meta) : null
  } catch {
    return null
  }
}

function ScoreRow({ scores }: { scores: Scores }) {
  return (
    <ul className="scores">
      {CRITERIA.map(([k, label]) => {
        const v = scores[k]
        return (
          <li key={k} className={v === undefined ? '' : v >= 4 ? 'score-good' : v === 3 ? 'score-ok' : 'score-bad'}>
            <span>{label}</span>
            <strong>{v ?? '–'}</strong>
          </li>
        )
      })}
    </ul>
  )
}

/** Martha's own score, and her judge's blind score, on one email. */
export function EmailReview({ item, onChange }: { item: ContentItem; onChange: () => void }) {
  const meta = parse(item.meta)
  const act = useAction()
  const self = meta?.selfScore
  const selfTotal = self ? Object.values(self).reduce((a, b) => a + (Number(b) || 0), 0) : 0
  const judge = meta?.judge
  return (
    <div className="email-review">
      {meta?.prospect && (
        <details>
          <summary>Prospect facts she used</summary>
          <p className="item-text">{meta.prospect}</p>
          {meta.theirMessage && <p className="item-text">Their message: {meta.theirMessage}</p>}
          {meta.threadCard && <p className="item-text">Thread card: {meta.threadCard}</p>}
        </details>
      )}
      {self && (
        <div>
          <p className="muted">
            Martha's own score: <strong>{selfTotal} of 50</strong>
            {meta?.stage && `, written for a ${meta.stage} prospect`}
            {meta?.gate && !/^pass/i.test(meta.gate) && `. Her checks flagged: ${meta.gate}`}
          </p>
        </div>
      )}
      {judge ? (
        <div>
          <p className={judge.pass ? 'note' : 'note note-bad'}>
            Judge: <strong>{judge.pass ? 'pass' : 'fail'}</strong>, {judge.total} of 50.
            {judge.autoFail.length > 0 && ` Failed on: ${judge.autoFail.map((f) => AUTO_FAIL[f] ?? f).join('; ')}.`} {judge.notes}
          </p>
          <ScoreRow scores={judge.scores} />
        </div>
      ) : (
        item.status !== 'rejected' && (
          <div className="actions">
            <button type="button" className="btn btn-quiet btn-small" disabled={act.busy} onClick={() => void act.run(async () => (await api.post(`/content/${item.id}/judge`), onChange()))}>
              {act.busy ? 'The judge is reading…' : 'Get a second opinion from her judge'}
            </button>
            {act.busy && <span className="muted">A separate agent scores it blind against her rubric. About a minute.</span>}
          </div>
        )
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
    </div>
  )
}

/** Brain page: train Martha per business by editing her context file and reading your notes. */
export function MarthaTraining() {
  const { businesses } = useHub()
  const status = useLoad<Status>('/martha')
  const [businessId, setBusinessId] = useState<number | null>(businesses[0]?.id ?? null)
  const project = useLoad<Project>(businessId === null ? null : `/martha/business/${businessId}`)
  const [context, setContext] = useState('')
  const [notes, setNotes] = useState('')
  const act = useAction()
  useEffect(() => {
    setContext(project.data?.context ?? '')
    setNotes(project.data?.notes ?? '')
  }, [project.data])

  if (!status.data) return status.error ? <p className="note note-bad">{status.error}</p> : null
  if (!status.data.installed)
    return (
      <p className="note">
        Martha isn't installed. Clone her repo into <code>{status.data.home}</code> and reload this page.
      </p>
    )
  const p = project.data
  const save = (file: 'context' | 'notes', text: string) => void act.run(async () => (await api.put(`/martha/business/${businessId}/${file}`, { text }), await project.reload()))
  return (
    <>
      <p className="muted">
        Martha writes every cold email. She reads her playbooks and, for each business, this context file before every email, and claims nothing that isn't in it.
        Installed at <code>{status.data.home}</code>
        {status.data.version && `, version ${status.data.version}`}.
      </p>
      <div className="row row-tight">
        <Field label="Business">
          <select value={businessId ?? ''} onChange={(e) => setBusinessId(Number(e.target.value))}>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
      </div>
      {p && !p.slug && (
        <div className="actions">
          <button type="button" className="btn" disabled={act.busy} onClick={() => void act.run(async () => (await api.post(`/martha/business/${businessId}/setup`), await project.reload()))}>
            Set up Martha for this business
          </button>
          <span className="muted">Creates her context file from her template, with what the hub already knows about the business filled in.</span>
        </div>
      )}
      {p?.slug && (
        <>
          <Field
            label={`Context file${p.blanks ? `: ${p.blanks} ${p.blanks === 1 ? 'blank' : 'blanks'} left` : ''}`}
            hint={`Fill in every {{ }}. Your customers, how they talk, prices, real offers and deadlines, proof you can back up, red lines. Saved to ${p.folder}/CONTEXT.md`}
          >
            <textarea className="mono-area" value={context} onChange={(e) => setContext(e.target.value)} rows={22} spellCheck />
          </Field>
          <div className="actions">
            <button type="button" className="btn" disabled={act.busy || context === p.context} onClick={() => save('context', context)}>
              Save context file
            </button>
          </div>
          <Field label="Your notes to Martha" hint="Every approve, edit and reject on her drafts lands here, newest first. She treats them as your rules for this business. Edit or add your own.">
            <textarea className="mono-area" value={notes} onChange={(e) => setNotes(e.target.value)} rows={10} />
          </Field>
          <div className="actions">
            <button type="button" className="btn btn-quiet" disabled={act.busy || notes === p.notes} onClick={() => save('notes', notes)}>
              Save notes
            </button>
          </div>
        </>
      )}
      {(act.error || project.error) && <p className="note note-bad">{act.error || project.error}</p>}
    </>
  )
}
