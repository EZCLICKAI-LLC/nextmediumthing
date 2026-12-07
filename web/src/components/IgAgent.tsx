// The Instagram agent inside the hub: what it needs to write a draft, everything its tools
// measured on each draft, and per-business training (the voice profile and the owner's notes).
import { useEffect, useState } from 'react'
import { api, useAction, useLoad, type ContentItem } from '../api.ts'
import { useHub } from '../App.tsx'
import { Field } from './bits.tsx'

export type Format = '' | 'reel' | 'post' | 'carousel' | 'story'

interface Status {
  installed: boolean
  home: string
  version: string
}
interface Folder {
  slug: string | null
  voice: string
  notes: string
  blanks: number
  folder?: string
}
interface Human {
  score: number
  verdict: 'PASS' | 'REVIEW' | 'FLAGGED'
  checks: Record<string, { score: number; detail: string }>
}
interface Meta {
  ig: true
  format: Exclude<Format, ''>
  keywords: string[]
  hooks?: { formula: string; spoken: string; onscreen: string; score?: number; verdict?: string; weakest?: string; flags?: string[] }[]
  script?: string
  beats?: { total: number; target?: number; wpm: number; flags: string[]; notes: string[]; beats: { start: number; dur: number; label: string; text: string; flags: string[] }[] }
  onscreen?: { at: string; text: string }[]
  slides?: { n: number; label: string; text: string; visual: string }[]
  visual?: string
  alt?: string
  needs?: string[]
  revised?: string[]
  checks: {
    caption?: { verdict: 'READY' | 'REVIEW' | 'FIX'; checks: { check: string; status: 'PASS' | 'WARN' | 'FAIL'; detail: string }[] }
    human?: Human
    scriptHuman?: Human
    applied: boolean
    cleaned: number
    swaps: string[]
    structures: string[]
  }
}

export const FORMAT_NAMES: Record<Exclude<Format, ''>, string> = { reel: 'Reel', post: 'Photo post', carousel: 'Carousel', story: 'Stories' }
const FEED_CUT = 125

export function useIgAgent(businessId: number | null) {
  const status = useLoad<Status>(businessId === null ? null : '/ig')
  const folder = useLoad<Folder>(businessId === null ? null : `/ig/business/${businessId}`)
  return { status: status.data, folder: folder.data, reload: () => void (status.reload(), folder.reload()) }
}

interface FieldsProps {
  businessId: number | null
  folder: Folder | null
  format: Format
  setFormat: (f: Format) => void
  idea: string
  setIdea: (s: string) => void
  keywords: string
  setKeywords: (s: string) => void
  seconds: number
  setSeconds: (n: number) => void
  onSetUp: () => void
}

/** What the Instagram agent needs for one draft. */
export function IgFields(p: FieldsProps) {
  const setup = useAction()
  if (!p.folder) return null
  if (!p.folder.slug)
    return (
      <div className="note">
        <p>The Instagram agent writes this business's Instagram, from a voice profile: who you talk to, how you sound on camera, what you believe and the proof you can use.</p>
        <div className="actions">
          <button type="button" className="btn" disabled={setup.busy} onClick={() => void setup.run(async () => (await api.post(`/ig/business/${p.businessId}/setup`), p.onSetUp()))}>
            {setup.busy ? 'Setting up…' : 'Set up the Instagram agent for this business'}
          </button>
        </div>
        {setup.error && <p className="note note-bad">{setup.error}</p>}
      </div>
    )
  return (
    <>
      {p.folder.blanks > 0 && (
        <p className="note">
          The voice profile still has {p.folder.blanks} empty {p.folder.blanks === 1 ? 'field' : 'fields'}. Drafts get closer to you as you fill it in under Brain → Instagram → Voice and notes.
        </p>
      )}
      <div className="row row-tight">
        <Field label="Format">
          <select value={p.format} onChange={(e) => p.setFormat(e.target.value as Format)}>
            <option value="">Let the agent choose</option>
            <option value="reel">Reel</option>
            <option value="post">Photo post</option>
            <option value="carousel">Carousel</option>
            <option value="story">Stories for today</option>
          </select>
        </Field>
        {p.format === 'reel' && (
          <Field label="Length">
            <select value={p.seconds} onChange={(e) => p.setSeconds(Number(e.target.value))}>
              {[15, 20, 30, 45].map((s) => (
                <option key={s} value={s}>
                  {s} seconds
                </option>
              ))}
            </select>
          </Field>
        )}
      </div>
      <Field label="The idea" hint="One specific true thing: what happened, to whom, what it cost or returned. Leave empty and the agent picks from your positions and proof.">
        <textarea value={p.idea} onChange={(e) => p.setIdea(e.target.value)} rows={3} />
      </Field>
      {p.format !== 'story' && (
        <Field label="Search phrases (optional)" hint="What people would type into Instagram search to find this, separated by commas. The caption has to contain them.">
          <input value={p.keywords} onChange={(e) => p.setKeywords(e.target.value)} placeholder="office coffee, fresh coffee beans" />
        </Field>
      )}
    </>
  )
}

const parse = (s: string): Meta | null => {
  try {
    const m = s ? JSON.parse(s) : null
    return m?.ig ? (m as Meta) : null
  } catch {
    return null
  }
}

const clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
const tone = (status: string) => (status === 'PASS' || status === 'READY' || status === 'STRONG' ? 'good' : status === 'WARN' || status === 'REVIEW' || status === 'OK' ? 'ok' : 'bad')

function Copy({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="btn btn-quiet btn-small"
      onClick={() =>
        void navigator.clipboard?.writeText(text).then(() => {
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        })
      }
    >
      {done ? 'Copied' : label}
    </button>
  )
}

/** Above the text box: what to fill in, the scored hooks, the timed script, on-screen text and slides. */
export function IgPlan({ item }: { item: ContentItem }) {
  const meta = parse(item.meta)
  if (!meta) return null
  const c = meta.checks
  const isStory = meta.format === 'story'
  return (
    <div className="ig-review">
      {meta.needs && meta.needs.length > 0 && (
        <div className="note">
          <strong>Before you post, fill in or confirm:</strong>
          <ul>
            {meta.needs.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}

      {meta.hooks && meta.hooks.length > 0 && (
        <section>
          <h4>Hooks, scored</h4>
          <ol className="ig-hooks">
            {meta.hooks.map((h, i) => (
              <li key={i} className={i === 0 ? 'is-pick' : ''}>
                <span className={`pill pill-${tone(h.verdict ?? '')}`}>{h.score !== undefined ? Math.round(h.score) : '–'}</span>
                <div>
                  <p>
                    “{h.spoken}”{i === 0 && <span className="muted"> (used)</span>}
                  </p>
                  <p className="muted">
                    On screen: {h.onscreen || '–'}
                    {h.formula && ` · ${h.formula}`}
                    {h.weakest && ` · weakest: ${h.weakest.toLowerCase()}`}
                  </p>
                  {h.flags?.map((f) => (
                    <p key={f} className="ig-flag">
                      {f}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {meta.script && (
        <section>
          <div className="ig-section-head">
            <h4>
              Script
              {meta.beats && (
                <span className="muted">
                  {' '}
                  ~{meta.beats.total.toFixed(1)}s at {meta.beats.wpm} words a minute{meta.beats.target ? `, target ${meta.beats.target}s` : ''}
                </span>
              )}
            </h4>
            <Copy text={meta.script} label="Copy script" />
          </div>
          {meta.beats ? (
            <table className="ig-beats">
              <tbody>
                {meta.beats.beats.map((b, i) => (
                  <tr key={i} className={b.flags.length ? 'has-flag' : ''}>
                    <td className="mono">{clock(b.start)}</td>
                    <td className="mono muted">{b.dur.toFixed(1)}s</td>
                    <td className="muted">{b.label}</td>
                    <td>
                      {b.text}
                      {b.flags.map((f) => (
                        <span key={f} className="ig-flag">
                          {f}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="item-text">{meta.script}</p>
          )}
          {meta.beats?.notes.map((n) => (
            <p key={n} className="muted">
              {n}
            </p>
          ))}
          {c.scriptHuman && (
            <p className="muted">
              Script human score: <strong>{Math.round(c.scriptHuman.score)}</strong> {c.scriptHuman.verdict.toLowerCase()}
            </p>
          )}
        </section>
      )}

      {meta.onscreen && meta.onscreen.length > 0 && (
        <details>
          <summary>On-screen text, {meta.onscreen.length} cards</summary>
          <ul className="ig-cards">
            {meta.onscreen.map((o, i) => (
              <li key={i}>
                <span className="mono muted">{o.at}</span> {o.text}
              </li>
            ))}
          </ul>
        </details>
      )}

      {meta.slides && meta.slides.length > 0 && !isStory && (
        <section>
          <div className="ig-section-head">
            <h4>Slides</h4>
            <Copy text={meta.slides.map((s) => `${s.n}. ${s.text}`).join('\n\n')} label="Copy slides" />
          </div>
          <ol className="ig-slides">
            {meta.slides.map((s) => (
              <li key={s.n}>
                <span className="mono muted">
                  {s.n}/{meta.slides!.length}
                </span>
                {s.label && <span className="muted"> {s.label.toLowerCase()}</span>}
                <p>{s.text}</p>
                {s.visual && <p className="muted">{s.visual}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

    </div>
  )
}

/** Below the text box: the feed preview of the caption as typed, its checks, and the humanizer. */
export function IgCaption({ item, body, onChange }: { item: ContentItem; body: string; onChange: () => void }) {
  const meta = parse(item.meta)
  const act = useAction()
  if (!meta) return null
  const c = meta.checks
  const flat = body.trim()
  const isStory = meta.format === 'story'
  const edited = body !== item.body
  return (
    <div className="ig-review">
      {meta.visual && <p className="muted">The photo: {meta.visual}</p>}
      {meta.alt && <p className="muted">Alt text: {meta.alt}</p>}

      {!isStory && flat && (
        <section>
          <div className="ig-section-head">
            <h4>What the feed shows before “… more”</h4>
            <Copy text={body} label="Copy caption" />
          </div>
          <p className="ig-feed">
            {flat.slice(0, FEED_CUT)}
            {flat.length > FEED_CUT && <span className="muted"> … more</span>}
          </p>
          {c.caption && (
            <>
              <p className="muted">
                Caption checks{edited ? ' (as last saved)' : ''}: <span className={`pill pill-${tone(c.caption.verdict)}`}>{c.caption.verdict.toLowerCase()}</span>
                {c.human && (
                  <>
                    {' '}
                    Human score <span className={`pill pill-${tone(c.human.verdict)}`}>{Math.round(c.human.score)}</span>
                  </>
                )}
              </p>
              <ul className="ig-checks">
                {c.caption.checks
                  .filter((k) => k.status !== 'PASS')
                  .map((k) => (
                    <li key={k.check} className={`ig-${tone(k.status)}`}>
                      <strong>{k.check.toLowerCase()}</strong>: {k.detail}
                    </li>
                  ))}
              </ul>
            </>
          )}
        </section>
      )}

      {(c.structures.length > 0 || c.swaps.length > 0) && (
        <section>
          <h4>Humanizer notes</h4>
          {c.swaps.length > 0 && <p className="muted">{c.applied ? 'Already cleaned' : 'Would still change'}: {c.swaps.join(', ')}</p>}
          {c.structures.map((s) => (
            <p key={s} className="ig-flag">
              {s}
            </p>
          ))}
          {c.applied === false && c.cleaned > 0 && item.status !== 'posted' && (
            <div className="actions">
              <button type="button" className="btn btn-quiet btn-small" disabled={act.busy || edited} onClick={() => void act.run(async () => (await api.post(`/content/${item.id}/humanize`), onChange()))}>
                Apply the humanizer's fixes
              </button>
              {edited && <span className="muted">Save your edits first.</span>}
            </div>
          )}
        </section>
      )}

      {meta.revised && meta.revised.length > 0 && (
        <details>
          <summary>The agent rewrote it once to fix {meta.revised.length === 1 ? 'one flag' : `${meta.revised.length} flags`}</summary>
          <ul>
            {meta.revised.map((r, i) => (
              <li key={i} className="muted">
                {r}
              </li>
            ))}
          </ul>
        </details>
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
    </div>
  )
}

/** The label over the text box: what the editable text is for this format. */
export const igTextLabel = (item: ContentItem) => (parse(item.meta)?.format === 'story' ? 'Story frames' : 'Caption')

/** Brain page: train the agent per business with its voice profile and your notes. */
export function IgTraining({ fixed, onSetUp }: { fixed?: number | null; onSetUp?: () => void }) {
  const { businesses } = useHub()
  const status = useLoad<Status>('/ig')
  const [picked, setBusinessId] = useState<number | null>(businesses[0]?.id ?? null)
  const businessId = fixed !== undefined ? fixed : picked
  const folder = useLoad<Folder>(businessId === null ? null : `/ig/business/${businessId}`)
  const [voice, setVoice] = useState('')
  const [notes, setNotes] = useState('')
  const [samples, setSamples] = useState('')
  const [drafted, setDrafted] = useState(false)
  const act = useAction()
  const learn = useAction()
  useEffect(() => {
    setVoice(folder.data?.voice ?? '')
    setNotes(folder.data?.notes ?? '')
    setDrafted(false)
  }, [folder.data])

  if (!status.data) return status.error ? <p className="note note-bad">{status.error}</p> : null
  if (!status.data.installed)
    return (
      <p className="note">
        The Instagram agent isn't installed. Clone its repo into <code>{status.data.home}</code> and reload this page.
      </p>
    )
  const f = folder.data
  const save = (file: 'voice' | 'notes', text: string) => void act.run(async () => (await api.put(`/ig/business/${businessId}/${file}`, { text }), await folder.reload()))
  return (
    <>
      <p className="muted">
        Writes every Instagram draft: Reels with scored hooks and a timed script, captions checked against the feed cut, carousels and Stories, each cleaned by its humanizer. It reads this voice profile and your notes before every draft. Installed at <code>{status.data.home}</code>
        {status.data.version && `, version ${status.data.version}`}.
      </p>
      {fixed === undefined && (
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
      )}
      {f && !f.slug && (
        <div className="actions">
          <button type="button" className="btn" disabled={act.busy} onClick={() => void act.run(async () => (await api.post(`/ig/business/${businessId}/setup`), await folder.reload(), onSetUp?.()))}>
            Set up the Instagram agent for this business
          </button>
          <span className="muted">Creates the voice profile, with what the hub already knows about the business filled in.</span>
        </div>
      )}
      {f?.slug && (
        <>
          <Field
            label="Write the voice from your own posts"
            hint="Paste three or more of your own captions or Reel transcripts, the ones that sound most like you. The agent drafts the profile below from them; nothing is saved until you press Save."
          >
            <textarea value={samples} onChange={(e) => setSamples(e.target.value)} rows={5} />
          </Field>
          <div className="actions">
            <button
              type="button"
              className="btn btn-quiet"
              disabled={learn.busy || !samples.trim()}
              onClick={() =>
                void learn.run(async () => {
                  const r = await api.post<{ voice: string }>(`/ig/business/${businessId}/voice-from-samples`, { samples })
                  setVoice(r.voice)
                  setDrafted(true)
                })
              }
            >
              {learn.busy ? 'Reading your posts…' : 'Draft my voice profile'}
            </button>
            {learn.busy && <span className="muted">About half a minute.</span>}
          </div>
          {learn.error && <p className="note note-bad">{learn.error}</p>}
          {drafted && <p className="note">Drafted from your posts. Read it over, fix anything that isn't you, then save it.</p>}
          <Field
            label={`Voice profile${f.blanks ? `: ${f.blanks} empty ${f.blanks === 1 ? 'field' : 'fields'}` : ''}`}
            hint={`Who you talk to, how you sound on camera, your positions, what's off limits, and proof you'll put your name on. It never invents proof. Saved to ${f.folder}/voice.md`}
          >
            <textarea className="mono-area" value={voice} onChange={(e) => setVoice(e.target.value)} rows={22} spellCheck />
          </Field>
          <div className="actions">
            <button type="button" className="btn" disabled={act.busy || voice === f.voice} onClick={() => save('voice', voice)}>
              Save voice profile
            </button>
          </div>
          <Field label="Your notes to the agent" hint="Every approve, edit and reject on its drafts lands here, newest first, and it treats them as rules. Edit or add your own.">
            <textarea className="mono-area" value={notes} onChange={(e) => setNotes(e.target.value)} rows={10} />
          </Field>
          <div className="actions">
            <button type="button" className="btn btn-quiet" disabled={act.busy || notes === f.notes} onClick={() => save('notes', notes)}>
              Save notes
            </button>
          </div>
        </>
      )}
      {(act.error || folder.error) && <p className="note note-bad">{act.error || folder.error}</p>}
    </>
  )
}
