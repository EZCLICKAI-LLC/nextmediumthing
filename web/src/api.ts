import { useCallback, useEffect, useRef, useState } from 'react'
import type * as schema from '../../server/db/schema.ts'

export type Business = typeof schema.businesses.$inferSelect
/** followsInstagram is only on Facebook rows: each approved Instagram post gets a Facebook version. */
export type Account = typeof schema.accounts.$inferSelect & { followsInstagram?: boolean }
export type Knowledge = typeof schema.knowledge.$inferSelect
export type Goal = typeof schema.goals.$inferSelect
export type ContentItem = typeof schema.contentItems.$inferSelect
export type BrainRun = typeof schema.brainRuns.$inferSelect
export type ChatMessage = typeof schema.chatMessages.$inferSelect
export type XpWeek = typeof schema.buildingXp.$inferSelect

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('The hub is not answering. Check that it is still running in your terminal.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`)
  return data as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown = {}) => request<T>('POST', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  del: <T>(path: string) => request<T>('DELETE', path),
}

/** Loads a path and keeps it; `reload` fetches again. A null path loads nothing. */
export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const current = useRef(path)
  current.current = path
  const reload = useCallback(async () => {
    if (!path) return
    try {
      const d = await api.get<T>(path)
      if (current.current === path) {
        setData(d)
        setError('')
      }
    } catch (e) {
      if (current.current === path) setError(e instanceof Error ? e.message : String(e))
    }
  }, [path])
  useEffect(() => {
    setData(null)
    void reload()
  }, [reload])
  return { data, error, reload }
}

/** Wraps an action with busy and error state for a button. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    } finally {
      setBusy(false)
    }
  }, [])
  return { busy, error, run, clearError: () => setError('') }
}
