import { useState } from 'react'
import { api, useAction, type Business } from '../api.ts'
import { useHub } from '../App.tsx'
import { ConfirmButton, Field } from '../components/bits.tsx'

const BLANK = { name: '', description: '', offer: '', audience: '', voice: '', links: '', color: '' }

function BusinessForm({ business, onDone }: { business?: Business; onDone: () => void }) {
  const { reload } = useHub()
  const [f, setF] = useState(business ? { ...business } : { ...BLANK })
  const save = useAction()
  const remove = useAction()
  const set = (k: keyof typeof BLANK) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const dirty = !business || (Object.keys(BLANK) as (keyof typeof BLANK)[]).some((k) => f[k] !== business[k])

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    void save.run(async () => {
      const body = { ...f, color: f.color || undefined }
      if (business) await api.patch(`/businesses/${business.id}`, body)
      else await api.post('/businesses', body)
      await reload()
      if (!business) setF({ ...BLANK })
      onDone()
    })
  }

  return (
    <form className="panel" onSubmit={submit} style={business ? { borderLeftColor: f.color || business.color } : undefined}>
      <div className="row">
        <Field label="Name">
          <input value={f.name} onChange={set('name')} required maxLength={80} placeholder="What the business is called" />
        </Field>
        {business && (
          <Field label="District colour">
            <input type="color" value={f.color} onChange={set('color')} />
          </Field>
        )}
      </div>
      <Field label="What it is" hint="A few plain sentences. The brain uses this in everything it writes.">
        <textarea value={f.description} onChange={set('description')} rows={3} />
      </Field>
      <div className="row">
        <Field label="What it sells">
          <textarea value={f.offer} onChange={set('offer')} rows={3} placeholder="Products, prices, the offer" />
        </Field>
        <Field label="Who it is for">
          <textarea value={f.audience} onChange={set('audience')} rows={3} placeholder="The customers you want" />
        </Field>
      </div>
      <Field label="Voice" hint="How it should sound. Paste an example you like if that is easier.">
        <textarea value={f.voice} onChange={set('voice')} rows={3} />
      </Field>
      <Field label="Links">
        <input value={f.links} onChange={set('links')} placeholder="Website, booking page, profiles" />
      </Field>
      {(save.error || remove.error) && <p className="note note-bad">{save.error || remove.error}</p>}
      <div className="actions">
        <button className="btn" disabled={save.busy || !dirty}>
          {business ? (save.busy ? 'Saving…' : 'Save changes') : save.busy ? 'Adding…' : 'Add business'}
        </button>
        {business && (
          <ConfirmButton
            label="Delete business"
            confirm={`Delete ${business.name}, its knowledge, posts and saved logins`}
            disabled={remove.busy}
            onConfirm={() => void remove.run(async () => (await api.del(`/businesses/${business.id}`), await reload()))}
          />
        )}
      </div>
    </form>
  )
}

export function BusinessesPage() {
  const { businesses, loaded } = useHub()
  const [adding, setAdding] = useState(false)
  return (
    <div className="page">
      <h1>Businesses</h1>
      <p className="lede">Each business gets its own district in the city, with a lot for every platform. What you write here is the first thing the brain learns.</p>
      {businesses.map((b) => (
        <section key={b.id}>
          <h2>{b.name}</h2>
          <BusinessForm business={b} onDone={() => {}} />
        </section>
      ))}
      {loaded && (businesses.length === 0 || adding) ? (
        <section>
          <h2>{businesses.length === 0 ? 'Add your first business' : 'Add a business'}</h2>
          <BusinessForm onDone={() => setAdding(false)} />
        </section>
      ) : (
        loaded && (
          <button type="button" className="btn btn-quiet" onClick={() => setAdding(true)}>
            Add another business
          </button>
        )
      )}
    </div>
  )
}
