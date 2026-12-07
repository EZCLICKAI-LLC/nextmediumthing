import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { PLATFORMS, PLATFORM_LIST, type PlatformId } from '../../../shared/platforms.ts'
import { useHub } from '../App.tsx'

/** A platform's name on its coloured street sign. */
export function PlatformSign({ platform, small }: { platform: PlatformId; small?: boolean }) {
  const p = PLATFORMS[platform]
  return (
    <span className={`sign${small ? ' sign-small' : ''}`} style={{ background: p.color }}>
      {p.name}
    </span>
  )
}

export function BusinessSelect({ value, onChange, allowAll, id }: { value: number | null; onChange: (v: number | null) => void; allowAll?: string; id?: string }) {
  const { businesses } = useHub()
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}>
      {allowAll && <option value="">{allowAll}</option>}
      {businesses.map((b) => (
        <option key={b.id} value={b.id}>
          {b.name}
        </option>
      ))}
    </select>
  )
}

export function PlatformSelect({ value, onChange, allowAll, id }: { value: PlatformId | null; onChange: (v: PlatformId | null) => void; allowAll?: string; id?: string }) {
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange((e.target.value || null) as PlatformId | null)}>
      {allowAll && <option value="">{allowAll}</option>}
      {PLATFORM_LIST.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </select>
  )
}

/** A destructive button that asks once more, in place, before acting. */
export function ConfirmButton({ label, confirm, onConfirm, disabled }: { label: string; confirm: string; onConfirm: () => void; disabled?: boolean }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 5000)
    return () => clearTimeout(t)
  }, [armed])
  return armed ? (
    <button type="button" className="btn btn-danger" disabled={disabled} onClick={() => (setArmed(false), onConfirm())}>
      {confirm}
    </button>
  ) : (
    <button type="button" className="btn btn-quiet" disabled={disabled} onClick={() => setArmed(true)}>
      {label}
    </button>
  )
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

/** Shown on pages that need a business before they can do anything. */
export function NeedBusiness({ what }: { what: string }) {
  return (
    <div className="empty">
      <p>{what}</p>
      <Link className="btn" to="/businesses">
        Add a business
      </Link>
    </div>
  )
}

export function fmtNum(n: number): string {
  return Math.abs(n) >= 10000 ? new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(n)
}

export function fmtWhen(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

/** ISO → value for a datetime-local input, and back. */
export const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null)
