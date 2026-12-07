import { useEffect, useMemo, useState } from 'react'
import { api, useAction, useLoad, type ContentItem } from '../api.ts'
import { useHub } from '../App.tsx'
import { PLATFORMS, addDays, fmtDate, metricLabel, weekStart, type PlatformId } from '../../../shared/platforms.ts'
import { MarthaFields, EmailReview, useMartha, type Scenario } from '../components/Martha.tsx'
import { RedditFields, RedditReview, type RedditType } from '../components/MarthaReddit.tsx'
import { FORMAT_NAMES, IgCaption, IgFields, IgPlan, igTextLabel, useIgAgent, type Format } from '../components/IgAgent.tsx'
import { BusinessSelect, ConfirmButton, Field, NeedBusiness, PlatformSelect, PlatformSign, fmtNum, fmtWhen, fromLocalInput, toLocalInput } from '../components/bits.tsx'

type Results = Record<number, { metric: string; value: number }>

function Compose({ onMade }: { onMade: () => void }) {
  const { businesses } = useHub()
  const [businessId, setBusinessId] = useState<number | null>(businesses[0]?.id ?? null)
  const [platform, setPlatform] = useState<PlatformId>('tiktok')
  const [mode, setMode] = useState<'brain' | 'own'>('brain')
  const [count, setCount] = useState(1)
  const [brief, setBrief] = useState('')
  const [body, setBody] = useState('')
  const [scenario, setScenario] = useState<Scenario>('first_touch')
  const [prospect, setProspect] = useState('')
  const [theirMessage, setTheirMessage] = useState('')
  const [thread, setThread] = useState('')
  const martha = useMartha((platform === 'email' || platform === 'reddit') && mode === 'brain' ? businessId : null)
  const byMartha = platform === 'email' && mode === 'brain' && !!martha.status?.installed
  const byMarthaReddit = platform === 'reddit' && mode === 'brain' && !!martha.status?.installed
  const [redditType, setRedditType] = useState<RedditType>('')
  const [subreddit, setSubreddit] = useState('')
  const [format, setFormat] = useState<Format>('reel')
  const [keywords, setKeywords] = useState('')
  const [seconds, setSeconds] = useState(30)
  const ig = useIgAgent(platform === 'instagram' && mode === 'brain' ? businessId : null)
  const byIg = platform === 'instagram' && mode === 'brain' && !!ig.status?.installed
  const act = useAction()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    void act.run(async () => {
      if (byMartha) await api.post('/brain/draft', { businessId, platform, count, brief, email: { scenario, prospect, theirMessage, thread } })
      else if (byMarthaReddit) await api.post('/brain/draft', { businessId, platform, count, brief, reddit: { type: redditType || undefined, subreddit, thread } })
      else if (byIg) await api.post('/brain/draft', { businessId, platform, count, brief, instagram: { format: format || undefined, keywords, seconds: format === 'reel' ? seconds : undefined } })
      else if (mode === 'brain') await api.post('/brain/draft', { businessId, platform, count, brief })
      else await api.post('/content', { businessId, platform, body })
      setBrief('')
      setBody('')
      setProspect('')
      setTheirMessage('')
      setThread('')
      onMade()
    })
  }

  return (
    <form className="panel" onSubmit={submit}>
      <div className="row row-tight">
        <Field label="Business">
          <BusinessSelect value={businessId} onChange={setBusinessId} />
        </Field>
        <Field label="Platform">
          <PlatformSelect value={platform} onChange={(p) => p && setPlatform(p)} />
        </Field>
        <Field label="Written by">
          <select value={mode} onChange={(e) => setMode(e.target.value as 'brain' | 'own')}>
            <option value="brain">{(platform === 'email' || platform === 'reddit') && martha.status?.installed ? 'Martha' : platform === 'instagram' && ig.status?.installed ? 'The Instagram agent' : 'The brain'}</option>
            <option value="own">Me</option>
          </select>
        </Field>
        {mode === 'brain' && (
          <Field label="How many">
            <select value={count} onChange={(e) => setCount(Number(e.target.value))}>
              {(byMartha || byMarthaReddit || byIg ? [1, 2, 3] : [1, 2, 3, 4, 5]).map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>
        )}
      </div>
      {byMartha ? (
        <MarthaFields
          businessId={businessId}
          project={martha.project}
          scenario={scenario}
          setScenario={setScenario}
          prospect={prospect}
          setProspect={setProspect}
          theirMessage={theirMessage}
          setTheirMessage={setTheirMessage}
          thread={thread}
          setThread={setThread}
          brief={brief}
          setBrief={setBrief}
          onSetUp={martha.reload}
        />
      ) : byMarthaReddit ? (
        <RedditFields
          project={martha.project}
          type={redditType}
          setType={setRedditType}
          subreddit={subreddit}
          setSubreddit={setSubreddit}
          thread={thread}
          setThread={setThread}
          brief={brief}
          setBrief={setBrief}
        />
      ) : byIg ? (
        <IgFields
          businessId={businessId}
          folder={ig.folder}
          format={format}
          setFormat={setFormat}
          idea={brief}
          setIdea={setBrief}
          keywords={keywords}
          setKeywords={setKeywords}
          seconds={seconds}
          setSeconds={setSeconds}
          onSetUp={ig.reload}
        />
      ) : mode === 'brain' ? (
        <Field label="What should it be about?" hint="Leave empty to let the brain choose from what it knows.">
          <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={2} />
        </Field>
      ) : (
        <Field label="Your post">
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} required />
        </Field>
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
      <div className="actions">
        <button className="btn" disabled={act.busy || !businessId || (byMartha && (!martha.project?.slug || (scenario === 'reply' ? !theirMessage.trim() : !prospect.trim()))) || (byIg && !ig.folder?.slug) || (byMarthaReddit && redditType === 'comment' && !thread.trim())}>
          {byIg
            ? act.busy
              ? 'The Instagram agent is writing…'
              : `Write ${count === 1 ? (format ? `a ${FORMAT_NAMES[format].toLowerCase()}` : 'a draft') : `${count} ${format === 'story' ? 'Story sets' : format ? `${FORMAT_NAMES[format].toLowerCase()}s` : 'drafts'}`}`
            : byMartha || byMarthaReddit
            ? act.busy
              ? 'Martha is writing…'
              : count === 1
                ? 'Have Martha write it'
                : `Have Martha write ${count} versions`
            : mode === 'brain'
              ? act.busy
                ? 'The brain is writing…'
                : count === 1
                  ? 'Write a draft'
                  : `Write ${count} drafts`
              : act.busy
                ? 'Adding…'
                : 'Add to ready to post'}
        </button>
        {act.busy && mode === 'brain' && (
          <span className="muted">
            {byMartha || byMarthaReddit ? 'She reads her playbooks first, so this takes a minute or two.' : byIg ? 'It writes, runs its checks, and rewrites once if they flag something: two to four minutes.' : 'This can take up to a minute.'}
          </span>
        )}
      </div>
    </form>
  )
}

function Item({ item, result, onChange }: { item: ContentItem; result?: Results[number]; onChange: () => void }) {
  const { businesses } = useHub()
  const business = businesses.find((b) => b.id === item.businessId)
  const platform = item.platform as PlatformId
  const [body, setBody] = useState(item.body)
  // Keep the text box in step when the server changes the text (the humanizer's fixes).
  useEffect(() => setBody(item.body), [item.body])
  const [at, setAt] = useState(toLocalInput(item.scheduledAt))
  const [note, setNote] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [url, setUrl] = useState('')
  const [value, setValue] = useState('')
  const act = useAction()
  const go = (fn: () => Promise<unknown>) => void act.run(async () => (await fn(), onChange()))
  const editable = item.status === 'pending' || item.status === 'approved'
  const metric = PLATFORMS[platform].mainMetric

  return (
    <li className="item">
      <header className="item-head">
        <PlatformSign platform={platform} small />
        <strong>{item.title || 'Untitled'}</strong>
        <span className="muted">
          {business?.name}
          {item.createdBy === 'igagent' && FORMAT_NAMES[item.kind as keyof typeof FORMAT_NAMES] ? `, ${FORMAT_NAMES[item.kind as keyof typeof FORMAT_NAMES].toLowerCase()}` : ''}
          {item.createdBy === 'martha' ? ', written by Martha' : item.createdBy === 'igagent' ? ' by the Instagram agent' : item.createdBy === 'brain' ? ', written by the brain' : ', written by you'}
        </span>
      </header>
      {item.createdBy === 'igagent' && (
        <>
          <IgPlan item={item} />
          <h4 className="ig-text-label">{igTextLabel(item)}</h4>
        </>
      )}
      {editable ? <textarea className="item-body" value={body} onChange={(e) => setBody(e.target.value)} rows={Math.min(14, Math.max(4, body.split('\n').length + 1))} aria-label="Post text" /> : <p className="item-text">{item.body}</p>}
      {item.rationale && item.status === 'pending' && (
        <p className="item-why">
          {item.createdBy === 'martha' ? 'Martha' : item.createdBy === 'igagent' ? 'The agent' : 'Why the brain wrote it this way'}: {item.rationale}
        </p>
      )}
      {platform === 'email' && <EmailReview item={item} onChange={onChange} />}
      {platform === 'reddit' && <RedditReview item={item} />}
      {item.createdBy === 'igagent' && <IgCaption item={item} body={body} onChange={onChange} />}
      {item.status === 'rejected' && item.feedback && <p className="item-why">Your reason: {item.feedback}</p>}
      {item.status === 'failed' && <p className="note note-bad">Posting failed: {item.feedback}</p>}

      {item.status === 'pending' && !rejecting && (
        <div className="actions">
          {platform !== 'email' && (
            <Field label="Post at (optional)">
              <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
            </Field>
          )}
          <button type="button" className="btn" disabled={act.busy} onClick={() => go(() => api.post(`/content/${item.id}/approve`, { body, scheduledAt: fromLocalInput(at) }))}>
            {body !== item.body ? 'Approve with my edits' : 'Approve'}
          </button>
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => setRejecting(true)}>
            Reject
          </button>
        </div>
      )}
      {rejecting && (
        <div className="actions">
          <Field label="What was wrong with it?" hint={item.createdBy === 'martha' ? 'Martha reads this before she writes the next one.' : item.createdBy === 'igagent' ? 'The Instagram agent reads this before it writes the next one.' : 'The brain reads this before it writes the next one.'}>
            <input value={note} onChange={(e) => setNote(e.target.value)} autoFocus />
          </Field>
          <button type="button" className="btn btn-danger" disabled={act.busy} onClick={() => go(() => api.post(`/content/${item.id}/reject`, { note }))}>
            Reject draft
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setRejecting(false)}>
            Keep it
          </button>
        </div>
      )}
      {item.status === 'approved' && platform === 'email' && (
        <div className="actions">
          {body !== item.body && (
            <button type="button" className="btn" disabled={act.busy} onClick={() => go(() => api.patch(`/content/${item.id}`, { body }))}>
              Save changes
            </button>
          )}
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => void navigator.clipboard?.writeText(body)}>
            Copy email
          </button>
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.post(`/content/${item.id}/posted`, {}))}>
            Mark as sent
          </button>
        </div>
      )}
      {item.status === 'approved' && platform !== 'email' && (
        <div className="actions">
          <Field label="Post at">
            <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} />
          </Field>
          {(body !== item.body || at !== toLocalInput(item.scheduledAt)) && (
            <button type="button" className="btn" disabled={act.busy} onClick={() => go(() => api.patch(`/content/${item.id}`, { body, scheduledAt: fromLocalInput(at) }))}>
              Save changes
            </button>
          )}
          <Field label="Posted it yourself? Paste the link (optional)">
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
          </Field>
          <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={() => go(() => api.post(`/content/${item.id}/posted`, { url }))}>
            Mark as posted
          </button>
        </div>
      )}
      {item.status === 'posted' && (
        <div className="actions">
          <span className="muted">
            {platform === 'email' ? 'Sent' : 'Posted'} {fmtWhen(item.postedAt)}
            {item.externalUrl && (
              <>
                {' '}
                <a href={item.externalUrl} target="_blank" rel="noreferrer">
                  Open post
                </a>
              </>
            )}
          </span>
          {result && (
            <strong>
              {fmtNum(result.value)} {metricLabel(platform, result.metric).toLowerCase()}
            </strong>
          )}
          <Field label={`${result ? 'Update' : 'Add'} ${metricLabel(platform, metric).toLowerCase()}`}>
            <input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className="narrow" />
          </Field>
          <button type="button" className="btn btn-quiet" disabled={act.busy || value === ''} onClick={() => go(async () => (await api.post('/metrics/post', { contentItemId: item.id, value: Number(value) }), setValue('')))}>
            Save result
          </button>
        </div>
      )}
      {item.status === 'rejected' && (
        <div className="actions">
          <ConfirmButton label="Delete" confirm="Delete this draft for good" disabled={act.busy} onConfirm={() => go(() => api.del(`/content/${item.id}`))} />
        </div>
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
    </li>
  )
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function Week({ items }: { items: ContentItem[] }) {
  const [start, setStart] = useState(weekStart())
  const days = DAYS.map((name, i) => ({ name, date: addDays(start, i) }))
  const on = (date: string) =>
    items
      .filter((i) => (i.status === 'approved' && i.scheduledAt) || i.status === 'posted')
      .filter((i) => fmtDate(new Date((i.status === 'posted' ? i.postedAt : i.scheduledAt)!)) === date)
      .sort((a, b) => (a.scheduledAt ?? a.postedAt ?? '').localeCompare(b.scheduledAt ?? b.postedAt ?? ''))
  return (
    <div>
      <div className="actions">
        <button type="button" className="btn btn-quiet" onClick={() => setStart(addDays(start, -7))}>
          Earlier
        </button>
        <strong>Week of {new Date(`${start}T12:00:00`).toLocaleDateString([], { month: 'long', day: 'numeric' })}</strong>
        <button type="button" className="btn btn-quiet" onClick={() => setStart(addDays(start, 7))}>
          Later
        </button>
      </div>
      <ol className="week">
        {days.map((d) => (
          <li key={d.date} className={d.date === fmtDate(new Date()) ? 'is-today' : ''}>
            <h3>
              {d.name} {Number(d.date.slice(8))}
            </h3>
            {on(d.date).map((i) => (
              <div key={i.id} className={`slot${i.status === 'posted' ? ' slot-done' : ''}`}>
                <PlatformSign platform={i.platform as PlatformId} small />
                <span>{new Date((i.status === 'posted' ? i.postedAt : i.scheduledAt)!).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
                <span className="slot-title">{i.title || i.body.slice(0, 40)}</span>
              </div>
            ))}
          </li>
        ))}
      </ol>
    </div>
  )
}

const TABS = [
  { id: 'pending', label: 'Waiting for you', empty: 'No drafts are waiting. Ask the brain for some above.' },
  { id: 'approved', label: 'Ready to post', empty: 'Nothing is approved yet.' },
  { id: 'posted', label: 'Posted', empty: 'Nothing has been posted yet.' },
  { id: 'rejected', label: 'Rejected', empty: 'You have not rejected anything.' },
  { id: 'week', label: 'Calendar', empty: '' },
] as const

export function ContentPage() {
  const { businesses, loaded } = useHub()
  const items = useLoad<ContentItem[]>('/content')
  const results = useLoad<Results>('/metrics/posts')
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('pending')
  const reload = () => (void items.reload(), void results.reload())
  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const i of items.data ?? []) c[i.status] = (c[i.status] ?? 0) + 1
    return c
  }, [items.data])

  if (loaded && businesses.length === 0) {
    return (
      <div className="page">
        <h1>Content</h1>
        <NeedBusiness what="Posts are written for a business. Add one, then ask the brain for drafts here." />
      </div>
    )
  }
  const current = TABS.find((t) => t.id === tab)!
  const shown = (items.data ?? []).filter((i) => (tab === 'approved' ? i.status === 'approved' || i.status === 'failed' : i.status === tab))

  return (
    <div className="page">
      <h1>Content</h1>
      <p className="lede">
        Every draft lands here first. Edit it, approve it or reject it with a reason; each choice teaches the brain how you want that platform to sound.
        Posting from the hub is added per platform after it is trained, so for now approved posts wait under Ready to post.
      </p>
      {loaded && <Compose onMade={() => (reload(), setTab('pending'))} />}
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className="tab" onClick={() => setTab(t.id)}>
            {t.label}
            {t.id !== 'week' && counts[t.id] ? <span className="tab-count">{counts[t.id]}</span> : null}
          </button>
        ))}
      </div>
      {items.error && <p className="note note-bad">{items.error}</p>}
      {tab === 'week' ? (
        <Week items={items.data ?? []} />
      ) : (
        <>
          {items.data && shown.length === 0 && <p className="empty-line">{current.empty}</p>}
          <ul className="items">
            {shown.map((i) => (
              <Item key={`${i.id}-${i.status}-${i.updatedAt}`} item={i} result={results.data?.[i.id]} onChange={reload} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
