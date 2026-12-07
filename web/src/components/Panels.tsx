import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api, useAction, useLoad, type Account, type Goal, type Knowledge, type XpWeek } from '../api.ts'
import { PLATFORMS, addDays, metricLabel, weekStart, type PlatformId } from '../../../shared/platforms.ts'
import { BUILDING_STAGES, CITY_TIERS, LEVEL_XP, TOWN_HALL_SCORE, type BuildingState, type CityState, type DistrictState } from '../../../shared/city.ts'
import { PlatformSign, fmtNum } from './bits.tsx'

interface PlatformData {
  account: Account | null
  trained: boolean
  metric: string
  target: number | null
  goals: Goal[]
  series: Record<string, [string, number][]>
  xpWeeks: XpWeek[]
  queue: { pending: number; approved: number; posted: number }
  learnings: Knowledge[]
  bestTimes: { day: number; hour: number; average: number; posts: number }[]
  thisWeek: string
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const CONDITION = {
  thriving: 'Thriving: the main number rose last week.',
  steady: 'Steady.',
  neglected: 'Neglected: the main number has fallen two weeks running.',
}

function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="meter" role="img" aria-label={label}>
      <span style={{ width: `${Math.min(100, max > 0 ? (value / max) * 100 : 0)}%` }} />
    </div>
  )
}

function LevelBlock({ b }: { b: BuildingState }) {
  if (b.level === 0) return null
  const floor = LEVEL_XP[b.level - 1]
  return (
    <div className="level">
      <p className="level-num">
        Level {b.level} <span>{BUILDING_STAGES[b.level - 1]}</span>
      </p>
      {b.nextXp !== null ? (
        <>
          <Meter value={b.xp - floor} max={b.nextXp - floor} label={`${b.xp} of ${b.nextXp} XP`} />
          <p className="muted">
            {fmtNum(b.xp)} XP. {fmtNum(b.nextXp - b.xp)} more for level {b.level + 1}.
          </p>
        </>
      ) : (
        <p className="muted">{fmtNum(b.xp)} XP. Top level.</p>
      )}
      <p>{CONDITION[b.condition]}</p>
    </div>
  )
}

function LogWeek({ businessId, platform, thisWeek, onSaved }: { businessId: number; platform: PlatformId; thisWeek: string; onSaved: () => void }) {
  const p = PLATFORMS[platform]
  const [week, setWeek] = useState(addDays(thisWeek, -7))
  const [values, setValues] = useState<Record<string, string>>({})
  const act = useAction()
  const [done, setDone] = useState('')
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setDone('')
    void act.run(async () => {
      await api.post('/metrics/week', { businessId, platform, weekStart: week, values })
      // Past weeks are scored straight away so the building reacts; the current week waits until it ends.
      if (week < weekStart()) await api.post('/brain/score-week', { week })
      setValues({})
      setDone(week < weekStart() ? 'Saved and scored.' : 'Saved. This week is scored when it ends.')
      onSaved()
    })
  }
  return (
    <form onSubmit={submit} className="logweek">
      <label className="field">
        <span className="field-label">Week</span>
        <select value={week} onChange={(e) => setWeek(e.target.value)}>
          {[0, -7, -14, -21].map((d) => {
            const w = addDays(thisWeek, d)
            return (
              <option key={w} value={w}>
                {d === 0 ? 'This week so far' : d === -7 ? 'Last week' : `Week of ${new Date(`${w}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })}`}
              </option>
            )
          })}
        </select>
      </label>
      {p.metrics.map((m) => (
        <label key={m.id} className="field">
          <span className="field-label">
            {m.label}
            {m.unit === 'percent' ? ' (%)' : ''}
          </span>
          <input inputMode="decimal" value={values[m.id] ?? ''} onChange={(e) => setValues({ ...values, [m.id]: e.target.value })} />
        </label>
      ))}
      {act.error && <p className="note note-bad">{act.error}</p>}
      {done && <p className="note">{done}</p>}
      <button className="btn" disabled={act.busy}>
        {act.busy ? 'Saving…' : 'Save the week'}
      </button>
    </form>
  )
}

export function BuildingPanel({ district, building, demo, onClose, onChanged }: { district: DistrictState; building: BuildingState; demo: boolean; onClose: () => void; onChanged: () => void }) {
  const p = PLATFORMS[building.platform]
  const data = useLoad<PlatformData>(demo ? null : `/platform/${district.id}/${building.platform}`)
  const d = data.data
  const series = d?.series[d.metric] ?? []
  const last = series[series.length - 1]
  const prev = series[series.length - 2]
  const change = last && prev && prev[1] > 0 ? ((last[1] - prev[1]) / prev[1]) * 100 : null
  const lastXp = d?.xpWeeks[0]

  return (
    <aside className="side" aria-label={`${p.name} for ${district.name}`}>
      <header className="side-head">
        <div>
          <PlatformSign platform={p.id} />
          <p className="side-sub">
            {p.building} in {district.name}
          </p>
        </div>
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          Close
        </button>
      </header>

      {building.level === 0 ? (
        <div className="level">
          <p className="level-num">Empty lot</p>
          <p>{demo ? 'In demo mode this platform has not come online yet.' : `Connect ${p.name} and a tent goes up here. It grows as the numbers improve.`}</p>
          {!demo && (
            <Link className="btn" to="/connections">
              Go to connections
            </Link>
          )}
        </div>
      ) : (
        <LevelBlock b={building} />
      )}

      {demo && <p className="note">Demo mode shows made-up progress. Turn it off to see and enter real numbers.</p>}
      {data.error && <p className="note note-bad">{data.error}</p>}

      {d && (
        <>
          <section>
            <h3>The aim</h3>
            <p>{p.aim}</p>
            <p>
              {d.target !== null ? (
                <>
                  Weekly goal: <strong>{fmtNum(d.target)}</strong> {metricLabel(p.id, d.metric).toLowerCase()}.
                </>
              ) : (
                <>No weekly goal yet. </>
              )}{' '}
              <Link to="/goals">{d.target !== null ? 'Change goals' : 'Set a goal'}</Link>
            </p>
            {last ? (
              <p>
                Latest week: <strong>{fmtNum(last[1])}</strong> {metricLabel(p.id, d.metric).toLowerCase()}
                {change !== null && (
                  <>
                    , {change >= 0 ? 'up' : 'down'} {Math.abs(Math.round(change))}% on the week before
                  </>
                )}
                .
              </p>
            ) : (
              <p className="muted">No weekly numbers yet.</p>
            )}
            {d.target !== null && last && <Meter value={last[1]} max={d.target} label={`${last[1]} of ${d.target}`} />}
          </section>

          {lastXp && (
            <section>
              <h3>XP earned, week of {new Date(`${lastXp.weekStart}T12:00:00`).toLocaleDateString([], { month: 'short', day: 'numeric' })}</h3>
              <dl className="xp">
                <dt>Showing up</dt>
                <dd>{lastXp.consistency}</dd>
                <dt>Hitting the goal</dt>
                <dd>{lastXp.goal}</dd>
                <dt>Beating last week</dt>
                <dd>{lastXp.improvement}</dd>
                <dt>Standout posts</dt>
                <dd>{lastXp.hits}</dd>
                <dt>Total</dt>
                <dd>{lastXp.total}</dd>
              </dl>
            </section>
          )}

          <section>
            <h3>Posts</h3>
            <p>
              {d.queue.pending} waiting for you, {d.queue.approved} ready to post, {d.queue.posted} posted. <Link to="/content">Open content</Link>
            </p>
            <p className={d.trained ? '' : 'muted'}>
              {d.trained ? 'This platform has a playbook.' : 'No playbook yet, so the brain is guessing at your style here.'} <Link to="/brain">{d.trained ? 'Review it' : 'Write one'}</Link>
            </p>
            {d.bestTimes.length > 0 && (
              <p>
                Best times so far:{' '}
                {d.bestTimes.map((t) => `${DAYS[t.day]} ${new Date(2000, 0, 1, t.hour).toLocaleTimeString([], { hour: 'numeric' })}`).join(', ')}.
              </p>
            )}
          </section>

          <section>
            <h3>What the brain has learned here</h3>
            {d.learnings.length === 0 ? (
              <p className="muted">Nothing yet. Learnings appear once there are at least four posts with results.</p>
            ) : (
              <ul className="plain">
                {d.learnings.map((k) => (
                  <li key={k.id}>
                    {k.body} <span className="muted">{k.status === 'proven' ? '(proven)' : '(being tested)'}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section>
            <h3>Enter a week's numbers</h3>
            <p className="muted">Until the hub reads results itself, type them in from the platform's own analytics.</p>
            <LogWeek businessId={district.id} platform={p.id} thisWeek={d.thisWeek} onSaved={() => (void data.reload(), onChanged())} />
          </section>
        </>
      )}
    </aside>
  )
}

export function TownHallPanel({ city, onClose }: { city: CityState; onClose: () => void }) {
  const th = city.townHall
  const buildingPoints = th.score - city.provenLearnings
  const several = city.districts.length > 1
  return (
    <aside className="side" aria-label="Town hall">
      <header className="side-head">
        <div>
          <span className="sign">Town hall</span>
          <p className="side-sub">Where the brain works</p>
        </div>
        <button type="button" className="btn btn-quiet" onClick={onClose}>
          Close
        </button>
      </header>
      <div className="level">
        <p className="level-num">
          Level {th.level} <span>{th.tierName}</span>
        </p>
        {th.nextLevelScore !== null ? (
          <>
            <Meter value={th.score - TOWN_HALL_SCORE[th.level - 1]} max={th.nextLevelScore - TOWN_HALL_SCORE[th.level - 1]} label={`Score ${th.score} of ${th.nextLevelScore}`} />
            <p className="muted">
              Score {th.score}. Level {th.level + 1} at {th.nextLevelScore}.
            </p>
          </>
        ) : (
          <p className="muted">Score {th.score}. Top level.</p>
        )}
      </div>
      <section>
        <h3>Where the score comes from</h3>
        <dl className="xp">
          <dt>{several ? 'Building levels, averaged per business' : 'Building levels added up'}</dt>
          <dd>{buildingPoints}</dd>
          <dt>Learnings the brain has proven</dt>
          <dd>{city.provenLearnings}</dd>
          <dt>Total</dt>
          <dd>{th.score}</dd>
        </dl>
        <p className="muted">The town hall rises when the whole operation improves: more platforms growing, and more lessons that held up when tested. It never drops below a level it has reached.</p>
      </section>
      <section>
        <h3>City stages</h3>
        <ol className="tiers">
          {CITY_TIERS.map((t, i) => (
            <li key={t.name} className={i < th.tier ? 'is-past' : i === th.tier ? 'is-now' : ''}>
              <strong>{t.name}</strong>
              <span>{t.unlocks}</span>
              <span className="muted">{i <= th.tier ? (i === th.tier ? 'You are here' : 'Reached') : `Score ${TOWN_HALL_SCORE[t.minLevel - 1]}`}</span>
            </li>
          ))}
        </ol>
      </section>
      {!city.demo && (
        <p>
          <Link to="/brain">Open the brain</Link>
        </p>
      )}
    </aside>
  )
}
