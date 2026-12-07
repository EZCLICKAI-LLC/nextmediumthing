import { useState } from 'react'
import { api, useAction, useLoad, type Goal } from '../api.ts'
import { useHub } from '../App.tsx'
import { PLATFORM_LIST, type MetricDef, type PlatformDef } from '../../../shared/platforms.ts'
import { NeedBusiness, PlatformSign } from '../components/bits.tsx'

function GoalInput({ businessId, platform, metric, goal, onSaved }: { businessId: number; platform: PlatformDef; metric: MetricDef; goal?: Goal; onSaved: () => void }) {
  const [value, setValue] = useState(goal ? String(goal.target) : '')
  const act = useAction()
  const saved = goal ? String(goal.target) : ''
  const commit = () => {
    if (value.trim() === saved) return
    void act.run(async () => {
      if (value.trim() === '') {
        if (goal) await api.del(`/goals/${goal.id}`)
      } else {
        await api.put('/goals', { businessId, platform: platform.id, metric: metric.id, target: Number(value) })
      }
      onSaved()
    })
  }
  return (
    <label className="goal">
      <span>{metric.label}</span>
      <span className="goal-input">
        <input
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          placeholder="No goal"
          aria-invalid={!!act.error}
        />
        <span className="muted">{metric.unit === 'percent' ? '% a week' : 'a week'}</span>
      </span>
      {act.error && <span className="note note-bad">{act.error}</span>}
    </label>
  )
}

export function GoalsPage() {
  const { businesses, loaded } = useHub()
  const goals = useLoad<Goal[]>('/goals')
  return (
    <div className="page">
      <h1>Goals</h1>
      <p className="lede">
        Set a weekly target for the numbers you care about. A building earns the most when the week hits its target and beats the week before, so growth
        counts more than size. Changes save when you leave a box.
      </p>
      {loaded && businesses.length === 0 && <NeedBusiness what="Goals are set per business and platform. Add a business to start." />}
      {goals.error && <p className="note note-bad">{goals.error}</p>}
      {goals.data &&
        businesses.map((b) => (
          <section key={b.id}>
            <h2 className="district-heading" style={{ borderColor: b.color }}>
              {b.name}
            </h2>
            <div className="goal-grid">
              {PLATFORM_LIST.map((p) => (
                <div key={p.id} className="goal-block">
                  <PlatformSign platform={p.id} />
                  <p className="muted">{p.aim}</p>
                  {p.metrics.map((m) => {
                    const g = goals.data!.find((x) => x.businessId === b.id && x.platform === p.id && x.metric === m.id)
                    return <GoalInput key={`${m.id}-${g?.target ?? ''}`} businessId={b.id} platform={p} metric={m} goal={g} onSaved={goals.reload} />
                  })}
                </div>
              ))}
            </div>
          </section>
        ))}
    </div>
  )
}
