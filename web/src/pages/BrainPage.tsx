import { useEffect, useRef, useState } from 'react'
import { MarthaTraining } from '../components/Martha.tsx'
import { InstagramTab } from '../components/IgResearch.tsx'
import { api, useAction, useLoad, type BrainRun, type ChatMessage, type Knowledge } from '../api.ts'
import { useHub } from '../App.tsx'
import { PLATFORMS, PLATFORM_LIST, type PlatformId } from '../../../shared/platforms.ts'
import { BusinessSelect, ConfirmButton, Field, PlatformSelect, PlatformSign, fmtWhen } from '../components/bits.tsx'

const KINDS: { id: Knowledge['kind']; label: string; hint: string }[] = [
  { id: 'fact', label: 'Fact', hint: 'Something true about the business: prices, story, proof, what makes it different.' },
  { id: 'voice', label: 'Voice rule', hint: 'How to sound, words to use or avoid.' },
  { id: 'playbook', label: 'Platform playbook', hint: 'How you want posting done on one platform: formats, length, hooks, rules, what never to do.' },
  { id: 'learning', label: 'Learning', hint: 'Something the results showed.' },
  { id: 'feedback', label: 'Your feedback', hint: 'Saved automatically when you approve, edit or reject a draft.' },
]
const kindLabel = (k: string) => KINDS.find((x) => x.id === k)?.label ?? k

function AddKnowledge({ onAdded, preset }: { onAdded: () => void; preset?: { body: string; businessId: number | null } }) {
  const [kind, setKind] = useState('fact')
  const [businessId, setBusinessId] = useState<number | null>(preset?.businessId ?? null)
  const [platform, setPlatform] = useState<PlatformId | null>(null)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState(preset?.body ?? '')
  const act = useAction()
  const needsPlatform = kind === 'playbook'
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    void act.run(async () => {
      await api.post('/knowledge', { kind, businessId, platform: needsPlatform || platform ? platform : null, title, body })
      setTitle('')
      setBody('')
      onAdded()
    })
  }
  return (
    <form className="panel" onSubmit={submit}>
      <div className="row row-tight">
        <Field label="Kind">
          <select value={kind} onChange={(e) => (setKind(e.target.value), e.target.value === 'playbook' && !platform && setPlatform('tiktok'))}>
            {KINDS.filter((k) => k.id !== 'feedback').map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Applies to">
          <BusinessSelect value={businessId} onChange={setBusinessId} allowAll="Every business" />
        </Field>
        <Field label="Platform">
          <PlatformSelect value={platform} onChange={setPlatform} allowAll={needsPlatform ? undefined : 'Every platform'} />
        </Field>
      </div>
      <Field label="Short name (optional)">
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
      </Field>
      <Field label="What the brain should know" hint={KINDS.find((k) => k.id === kind)?.hint}>
        <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} required />
      </Field>
      {act.error && <p className="note note-bad">{act.error}</p>}
      <div className="actions">
        <button className="btn" disabled={act.busy}>
          {act.busy ? 'Saving…' : 'Teach the brain'}
        </button>
      </div>
    </form>
  )
}

function Entry({ k, onChange }: { k: Knowledge; onChange: () => void }) {
  const { businesses } = useHub()
  const [editing, setEditing] = useState(false)
  const [body, setBody] = useState(k.body)
  const act = useAction()
  const go = (fn: () => Promise<unknown>) => void act.run(async () => (await fn(), onChange()))
  const business = businesses.find((b) => b.id === k.businessId)
  return (
    <li className={`entry${k.status === 'retired' ? ' is-retired' : ''}`}>
      <header className="item-head">
        <span className="tag">{kindLabel(k.kind)}</span>
        {k.platform && <PlatformSign platform={k.platform as PlatformId} small />}
        <span className="muted">
          {business ? business.name : 'Every business'}
          {k.source === 'brain' ? ', found by the brain' : ''}
        </span>
        {k.kind === 'learning' && <span className={`status status-${k.status === 'proven' ? 'on' : k.status === 'retired' ? 'off' : 'wait'}`}>{k.status === 'proven' ? 'Proven' : k.status === 'retired' ? 'Retired' : `Being tested, ${Math.round(k.confidence * 100)}% sure`}</span>}
      </header>
      {k.title && <strong>{k.title}</strong>}
      {editing ? <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} aria-label="Entry text" /> : <p className="item-text">{k.body}</p>}
      {k.evidence && <p className="item-why">Evidence: {k.evidence}</p>}
      <div className="actions">
        {editing ? (
          <>
            <button type="button" className="btn" disabled={act.busy} onClick={() => go(async () => (await api.patch(`/knowledge/${k.id}`, { body }), setEditing(false)))}>
              Save changes
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => (setEditing(false), setBody(k.body))}>
              Cancel
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-quiet" onClick={() => setEditing(true)}>
            Edit
          </button>
        )}
        {k.kind === 'learning' && k.status !== 'proven' && (
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.patch(`/knowledge/${k.id}`, { status: 'proven' }))}>
            Mark as proven
          </button>
        )}
        {k.kind === 'learning' && k.status === 'proven' && (
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.patch(`/knowledge/${k.id}`, { status: 'active' }))}>
            Back to testing
          </button>
        )}
        <ConfirmButton label="Forget" confirm="Forget this for good" disabled={act.busy} onConfirm={() => go(() => api.del(`/knowledge/${k.id}`))} />
      </div>
      {act.error && <p className="note note-bad">{act.error}</p>}
    </li>
  )
}

function KnowledgeTab() {
  const { businesses } = useHub()
  const all = useLoad<Knowledge[]>('/knowledge')
  const igOn = !!useLoad<{ installed: boolean }>('/ig').data?.installed
  const [kind, setKind] = useState('')
  const [businessId, setBusinessId] = useState<number | null>(null)
  const [platform, setPlatform] = useState<PlatformId | null>(null)
  const rows = (all.data ?? []).filter((k) => (!kind || k.kind === kind) && (!businessId || k.businessId === businessId || k.businessId === null) && (!platform || k.platform === platform))
  const playbooks = (b: number, p: PlatformId) => (all.data ?? []).filter((k) => k.kind === 'playbook' && k.platform === p && (k.businessId === b || k.businessId === null) && k.status !== 'retired').length

  return (
    <>
      <h2>Teach it something</h2>
      <AddKnowledge onAdded={all.reload} />

      {businesses.length > 0 && all.data && (
        <>
          <h2>Platform training</h2>
          <p className="muted">A platform counts as trained once it has a playbook. The daily routine only writes for trained platforms.</p>
          <div className="scroll-x">
            <table className="grid">
              <thead>
                <tr>
                  <th scope="col">Business</th>
                  {PLATFORM_LIST.map((p) => (
                    <th key={p.id} scope="col">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {businesses.map((b) => (
                  <tr key={b.id}>
                    <th scope="row">{b.name}</th>
                    {PLATFORM_LIST.map((p) => {
                      if (p.id === 'email')
                        return (
                          <td key={p.id} className="yes">
                            Martha, below
                          </td>
                        )
                      if (p.id === 'instagram' && igOn)
                        return (
                          <td key={p.id} className="yes">
                            Instagram tab
                          </td>
                        )
                      const n = playbooks(b.id, p.id)
                      return (
                        <td key={p.id} className={n ? 'yes' : 'no'}>
                          {n ? `Trained (${n})` : 'No playbook'}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {businesses.length > 0 && (
        <>
          <h2>Cold email with Martha</h2>
          <MarthaTraining />
        </>
      )}

      <h2>Everything it knows</h2>
      <div className="row row-tight filters">
        <Field label="Kind">
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            <option value="">All kinds</option>
            {KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Business">
          <BusinessSelect value={businessId} onChange={setBusinessId} allowAll="All businesses" />
        </Field>
        <Field label="Platform">
          <PlatformSelect value={platform} onChange={setPlatform} allowAll="All platforms" />
        </Field>
      </div>
      {all.error && <p className="note note-bad">{all.error}</p>}
      {all.data && rows.length === 0 && <p className="empty-line">{all.data.length === 0 ? 'The brain knows nothing yet. Start with a few facts about a business and a playbook for one platform.' : 'Nothing matches these filters.'}</p>}
      <ul className="items">
        {rows.map((k) => (
          <Entry key={`${k.id}-${k.updatedAt}`} k={k} onChange={all.reload} />
        ))}
      </ul>
    </>
  )
}

function TalkTab() {
  const { businesses } = useHub()
  const [businessId, setBusinessId] = useState<number | null>(null)
  const path = `/brain/chat${businessId ? `?businessId=${businessId}` : ''}`
  const chat = useLoad<ChatMessage[]>(path)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState('')
  const [saving, setSaving] = useState<ChatMessage | null>(null)
  const act = useAction()
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => end.current?.scrollIntoView({ block: 'nearest' }), [chat.data, pending])

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    const text = message.trim()
    if (!text) return
    setMessage('')
    setPending(text)
    void act.run(async () => {
      try {
        await api.post('/brain/chat', { businessId, message: text })
      } finally {
        setPending('')
        await chat.reload()
      }
    })
  }

  return (
    <>
      <div className="row row-tight">
        <Field label="Talking about">
          <BusinessSelect value={businessId} onChange={setBusinessId} allowAll={businesses.length ? 'All businesses' : 'No business yet'} />
        </Field>
        {chat.data && chat.data.length > 0 && (
          <ConfirmButton label="Clear this conversation" confirm="Clear it (knowledge is kept)" onConfirm={() => void api.del(path).then(chat.reload)} />
        )}
      </div>
      <div className="chat" aria-live="polite">
        {chat.data && chat.data.length === 0 && !pending && (
          <p className="empty-line">Ask it for ideas, tell it about a business, or explain how you want a platform handled. Anything worth keeping can be saved to its knowledge from here.</p>
        )}
        {(chat.data ?? []).map((m) => (
          <div key={m.id} className={`msg msg-${m.role}`}>
            <p>{m.body}</p>
            <button type="button" className="link" onClick={() => setSaving(m)}>
              Save to knowledge
            </button>
          </div>
        ))}
        {pending && (
          <>
            <div className="msg msg-you">
              <p>{pending}</p>
            </div>
            <div className="msg msg-brain is-thinking">
              <p>Thinking…</p>
            </div>
          </>
        )}
        <div ref={end} />
      </div>
      {act.error && <p className="note note-bad">{act.error}</p>}
      {saving && (
        <section>
          <h2>Save to knowledge</h2>
          <AddKnowledge key={saving.id} preset={{ body: saving.body, businessId }} onAdded={() => setSaving(null)} />
          <button type="button" className="btn btn-quiet" onClick={() => setSaving(null)}>
            Never mind
          </button>
        </section>
      )}
      <form className="chat-form" onSubmit={send}>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), e.currentTarget.form?.requestSubmit())}
          rows={3}
          placeholder="Message the brain"
          aria-label="Message the brain"
        />
        <button className="btn" disabled={act.busy || !message.trim()}>
          Send
        </button>
      </form>
    </>
  )
}

interface Settings {
  dailyLoop: boolean
  dailyHour: number
  engine: string
}

function ActivityTab() {
  const runs = useLoad<BrainRun[]>('/brain/runs')
  const settings = useLoad<Settings>('/brain/settings')
  const act = useAction()
  const go = (fn: () => Promise<unknown>) => void act.run(async () => (await fn(), await runs.reload(), await settings.reload()))
  const hour = (h: number) => new Date(2000, 0, 1, h).toLocaleTimeString([], { hour: 'numeric' })
  return (
    <>
      <h2>Daily routine</h2>
      <p className="muted">
        Once a day, for each platform that is connected and has a playbook, the brain studies recent results, carries winning ideas to your other
        platforms, and writes the next draft. It is off until you turn it on.
      </p>
      {settings.data && (
        <div className="panel">
          <div className="actions">
            <label className="switch">
              <input type="checkbox" checked={settings.data.dailyLoop} disabled={act.busy} onChange={(e) => go(() => api.patch('/brain/settings', { dailyLoop: e.target.checked }))} />
              Run it every day
            </label>
            <Field label="At">
              <select value={settings.data.dailyHour} disabled={act.busy} onChange={(e) => go(() => api.patch('/brain/settings', { dailyHour: Number(e.target.value) }))}>
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {hour(h)}
                  </option>
                ))}
              </select>
            </Field>
            <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.post('/brain/daily'))}>
              {act.busy ? 'Working…' : 'Run it now'}
            </button>
            <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.post('/brain/score-week'))}>
              Score last week now
            </button>
          </div>
          <p className="muted">The brain thinks with {settings.data.engine}. The hub has to be running at that hour, and weeks are scored on Monday mornings.</p>
        </div>
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
      <h2>What it has done</h2>
      {runs.data && runs.data.length === 0 && <p className="empty-line">Nothing yet. Everything the brain does on its own is listed here.</p>}
      <ul className="log">
        {(runs.data ?? []).map((r) => (
          <li key={r.id}>
            <span className={`status status-${r.status === 'done' ? 'on' : r.status === 'failed' ? 'bad' : r.status === 'running' ? 'wait' : 'off'}`}>
              {r.status === 'done' ? 'Done' : r.status === 'failed' ? 'Failed' : r.status === 'running' ? 'Running' : 'Skipped'}
            </span>
            <strong>{r.job}</strong>
            {r.platform && PLATFORMS[r.platform as PlatformId] && <PlatformSign platform={r.platform as PlatformId} small />}
            <span>{r.error || r.summary}</span>
            <time className="muted">{fmtWhen(r.startedAt)}</time>
          </li>
        ))}
      </ul>
    </>
  )
}

const TABS = [
  { id: 'talk', label: 'Talk' },
  { id: 'knowledge', label: 'Knowledge' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'activity', label: 'Activity' },
] as const

export function BrainPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('knowledge')
  return (
    <div className="page">
      <h1>Brain</h1>
      <p className="lede">The head of your marketing team. It writes with what is stored here and nothing else, so the more you teach it, the closer it gets to how you would do it yourself.</p>
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="tab" onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'talk' && <TalkTab />}
      {tab === 'knowledge' && <KnowledgeTab />}
      {tab === 'instagram' && <InstagramTab />}
      {tab === 'activity' && <ActivityTab />}
    </div>
  )
}
