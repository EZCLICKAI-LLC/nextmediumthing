// Martha writing for Reddit: what she needs (a true story, or the thread being answered) and,
// on each draft, where it fits, the proof to attach, what to confirm, and the mechanical checks.
import type { ContentItem } from '../api.ts'
import { Field } from './bits.tsx'
import type { Project } from './Martha.tsx'

export type RedditType = '' | 'post' | 'comment'

interface Meta {
  marthaReddit?: boolean
  type?: 'post' | 'comment'
  where?: string
  proof?: string
  needs?: string[]
  gate?: string
  flags?: string[]
  words?: number
  brief?: string
  thread?: string
}

const parse = (s: string): Meta | null => {
  try {
    const m = s ? (JSON.parse(s) as Meta) : null
    return m?.marthaReddit ? m : null
  } catch {
    return null
  }
}

interface FieldsProps {
  project: Project | null
  type: RedditType
  setType: (t: RedditType) => void
  subreddit: string
  setSubreddit: (s: string) => void
  thread: string
  setThread: (s: string) => void
  brief: string
  setBrief: (s: string) => void
}

export function RedditFields(p: FieldsProps) {
  return (
    <>
      {p.project && !p.project.slug && (
        <p className="note">Martha has no context file for this business yet. She'll make one from the business details the first time she writes, and uses only what's in it.</p>
      )}
      {p.project && p.project.blanks > 0 && (
        <p className="note">
          Martha's context file for this business still has {p.project.blanks} {p.project.blanks === 1 ? 'blank' : 'blanks'}. She won't claim anything that isn't filled in.
          Fill it in under Brain → Knowledge, Martha.
        </p>
      )}
      <div className="row row-tight">
        <Field label="Post or comment">
          <select className="wide-select" value={p.type} onChange={(e) => p.setType(e.target.value as RedditType)}>
            <option value="">Let Martha pick</option>
            <option value="post">A post</option>
            <option value="comment">A comment on someone's post</option>
          </select>
        </Field>
        <Field label="Subreddit (optional)">
          <input value={p.subreddit} onChange={(e) => p.setSubreddit(e.target.value)} placeholder="r/smallbusiness" />
        </Field>
      </div>
      {p.type === 'comment' && (
        <Field label="The post or question you're answering" hint="Paste it in. She answers what they actually asked.">
          <textarea value={p.thread} onChange={(e) => p.setThread(e.target.value)} rows={4} required />
        </Field>
      )}
      <Field
        label="What happened?"
        hint="A true event from your week, with the real numbers: money spent and what it returned, a mistake, a decision, something you tried. Martha only tells stories you give her. Leave empty for a help-first post."
      >
        <textarea value={p.brief} onChange={(e) => p.setBrief(e.target.value)} rows={4} />
      </Field>
    </>
  )
}

/** On a Reddit draft by Martha: where it goes, proof to attach, facts to confirm, checks. */
export function RedditReview({ item }: { item: ContentItem }) {
  const m = parse(item.meta)
  if (!m) return null
  const flags = m.flags ?? []
  return (
    <div className="reddit-review">
      {m.where && (
        <p>
          <strong>Where:</strong> {m.where}
        </p>
      )}
      {m.proof && (
        <p>
          <strong>Proof to attach:</strong> {m.proof}
        </p>
      )}
      {(m.needs?.length ?? 0) > 0 && (
        <div>
          <strong>Confirm before posting:</strong>
          <ul>
            {m.needs!.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="reddit-checks">
        <span className={flags.length ? 'pill pill-bad' : 'pill pill-good'}>{flags.length ? `${flags.length} ${flags.length === 1 ? 'check' : 'checks'} to look at` : 'Checks clear'}</span>
        {m.words !== undefined && <span className="muted">{m.words} words</span>}
        {m.gate && !/^pass/i.test(m.gate) && <span className="muted">Her own checks: {m.gate}</span>}
      </p>
      {flags.length > 0 && (
        <ul className="reddit-flags">
          {flags.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
      {(m.brief || m.thread) && (
        <details>
          <summary>What she was given</summary>
          {m.thread && <p className="item-text">Answering: {m.thread}</p>}
          {m.brief && <p className="item-text">What happened: {m.brief}</p>}
        </details>
      )}
    </div>
  )
}
