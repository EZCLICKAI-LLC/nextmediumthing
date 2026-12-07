import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { api, type Account, type Business } from './api.ts'
import { CityPage } from './pages/CityPage.tsx'
import { BrainPage } from './pages/BrainPage.tsx'
import { BusinessesPage } from './pages/BusinessesPage.tsx'
import { ConnectionsPage } from './pages/ConnectionsPage.tsx'
import { ContentPage } from './pages/ContentPage.tsx'
import { GoalsPage } from './pages/GoalsPage.tsx'

interface Hub {
  businesses: Business[]
  accounts: Account[]
  loaded: boolean
  error: string
  reload: () => Promise<void>
}
const HubContext = createContext<Hub>({ businesses: [], accounts: [], loaded: false, error: '', reload: async () => {} })
export const useHub = () => useContext(HubContext)

const PAGES = [
  { to: '/', label: 'City' },
  { to: '/brain', label: 'Brain' },
  { to: '/content', label: 'Content' },
  { to: '/goals', label: 'Goals' },
  { to: '/connections', label: 'Connections' },
  { to: '/businesses', label: 'Businesses' },
]

export function App() {
  const [state, setState] = useState<Omit<Hub, 'reload'>>({ businesses: [], accounts: [], loaded: false, error: '' })
  const reload = useCallback(async () => {
    try {
      const [businesses, accounts] = await Promise.all([api.get<Business[]>('/businesses'), api.get<Account[]>('/accounts')])
      setState({ businesses, accounts, loaded: true, error: '' })
    } catch (e) {
      setState((s) => ({ ...s, loaded: true, error: e instanceof Error ? e.message : String(e) }))
    }
  }, [])
  useEffect(() => void reload(), [reload])

  return (
    <HubContext.Provider value={{ ...state, reload }}>
      <div className="app">
        <nav className="post" aria-label="Pages">
          <div className="post-top">Marketing hub</div>
          <ul>
            {PAGES.map((p) => (
              <li key={p.to}>
                <NavLink to={p.to} end={p.to === '/'} className="post-blade">
                  {p.label}
                </NavLink>
              </li>
            ))}
          </ul>
          <p className="post-foot">Runs on this computer only.</p>
        </nav>
        <main>
          {state.error && <p className="note note-bad page-note">{state.error}</p>}
          <Routes>
            <Route path="/" element={<CityPage />} />
            <Route path="/brain" element={<BrainPage />} />
            <Route path="/content" element={<ContentPage />} />
            <Route path="/goals" element={<GoalsPage />} />
            <Route path="/connections" element={<ConnectionsPage />} />
            <Route path="/businesses" element={<BusinessesPage />} />
            <Route path="*" element={<div className="page"><h1>That page does not exist</h1><p><NavLink to="/">Back to the city</NavLink></p></div>} />
          </Routes>
        </main>
      </div>
    </HubContext.Provider>
  )
}
