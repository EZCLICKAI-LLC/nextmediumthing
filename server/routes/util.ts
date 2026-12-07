import { HTTPException } from 'hono/http-exception'
import { isPlatformId, type PlatformId } from '../../shared/platforms.ts'

export const bad = (message: string, status: 400 | 404 | 409 = 400) => new HTTPException(status, { message })

export function int(v: unknown, what = 'id'): number {
  const n = Number(v)
  if (!Number.isInteger(n) || n <= 0) throw bad(`Bad ${what}.`)
  return n
}

export function optInt(v: unknown): number | null {
  return v === null || v === undefined || v === '' ? null : int(v)
}

export function platformOf(v: unknown): PlatformId {
  if (!isPlatformId(v)) throw bad('Unknown platform.')
  return v
}

export function text(v: unknown, max = 20000): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : ''
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[], what: string): T {
  if (typeof v !== 'string' || !(allowed as readonly string[]).includes(v)) throw bad(`Bad ${what}.`)
  return v as T
}

/** An ISO timestamp from user input, or null when empty. */
export function when(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null
  const d = new Date(String(v))
  if (Number.isNaN(d.getTime())) throw bad('Bad date.')
  return d.toISOString()
}
