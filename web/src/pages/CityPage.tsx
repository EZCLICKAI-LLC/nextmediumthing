import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useLoad } from '../api.ts'
import { simulateCity, type CityState } from '../../../shared/city.ts'
import { fmtNum } from '../components/bits.tsx'
import { BuildingPanel, TownHallPanel } from '../components/Panels.tsx'
import type { Selection } from '../city/Scene.tsx'

// The 3D scene is the heaviest part of the app; load it only on this page.
const CityScene = lazy(() => import('../city/Scene.tsx').then((m) => ({ default: m.CityScene })))

export function CityPage() {
  const real = useLoad<CityState>('/city')
  // /?demo=60 opens the preview at 60% growth; add &night to see it lit up.
  const [params] = useSearchParams()
  const [demo, setDemo] = useState(params.has('demo'))
  const [progress, setProgress] = useState(() => Math.min(100, Math.max(0, Number(params.get('demo') || 35))))
  const [night, setNight] = useState(params.has('night'))
  const [selection, setSelection] = useState<Selection>(null)
  const [quality, setQuality] = useState<'high' | 'low'>(() => (localStorage.getItem('city-graphics') === 'low' ? 'low' : 'high'))
  const [resetKey, setResetKey] = useState(0)
  const changeQuality = (q: 'high' | 'low') => {
    setQuality(q)
    localStorage.setItem('city-graphics', q)
  }

  const city = useMemo(() => (demo ? simulateCity(real.data, progress / 100) : real.data), [demo, progress, real.data])
  const th = city?.townHall
  const canNight = !!th && th.tier >= 4
  const isNight = night && canNight
  const empty = !!city && !demo && city.districts.length === 0

  const district = selection?.kind === 'building' ? city?.districts.find((d) => d.id === selection.districtId) : undefined
  const building = selection?.kind === 'building' ? district?.buildings.find((b) => b.platform === selection.platform) : undefined

  return (
    <div className={`city${isNight ? ' is-night' : ''}`}>
      {real.error && <p className="note note-bad page-note">{real.error}</p>}
      {city && (
        <Suspense fallback={<p className="city-loading">Building the city…</p>}>
          <CityScene city={city} night={isNight} selection={selection} onSelect={setSelection} quality={quality} resetKey={resetKey} />
        </Suspense>
      )}

      {th && city && (
        <div className="limit-sign">
          <p className="limit-small">{demo ? 'Demo city, stage' : 'Your city, stage'} {th.tier + 1} of 6</p>
          <p className="limit-name">{th.tierName}</p>
          <p className="limit-row">
            <span>Population</span>
            <strong>{fmtNum(city.population)}</strong>
          </p>
          <p className="limit-row">
            <span>Town hall</span>
            <strong>Level {th.level}</strong>
          </p>
          {th.nextTierName && (
            <p className="limit-next">
              {th.nextTierName} at score {th.nextTierScore}. Now {th.score}.
            </p>
          )}
        </div>
      )}

      {empty && (
        <div className="city-callout">
          <h1>An empty camp, for now</h1>
          <p>Add a business and its district is staked out around the town hall, with a lot for each platform. Buildings go up as accounts connect and grow as the numbers do.</p>
          <div className="actions">
            <Link className="btn" to="/businesses">
              Add a business
            </Link>
            <button type="button" className="btn btn-quiet" onClick={() => setDemo(true)}>
              Preview a grown city
            </button>
          </div>
        </div>
      )}

      <div className="city-controls">
        <label className="switch">
          <input type="checkbox" checked={demo} onChange={(e) => (setDemo(e.target.checked), setSelection(null))} />
          Demo mode
        </label>
        {demo && (
          <label className="demo-slider">
            <span>Growth</span>
            <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} />
          </label>
        )}
        {canNight && (
          <label className="switch">
            <input type="checkbox" checked={night} onChange={(e) => setNight(e.target.checked)} />
            Night
          </label>
        )}
        <label className="switch">
          <input type="checkbox" checked={quality === 'high'} onChange={(e) => changeQuality(e.target.checked ? 'high' : 'low')} />
          High graphics
        </label>
        <button type="button" className="btn btn-quiet btn-small" onClick={() => (setSelection(null), setResetKey((k) => k + 1))}>
          Reset view
        </button>
        {demo && <p className="demo-flag">Made-up numbers, for preview only</p>}
      </div>

      {city && selection?.kind === 'townhall' && <TownHallPanel city={city} onClose={() => setSelection(null)} />}
      {city && district && building && (
        <BuildingPanel key={`${district.id}-${building.platform}-${demo}`} district={district} building={building} demo={demo} onClose={() => setSelection(null)} onChanged={real.reload} />
      )}
    </div>
  )
}
