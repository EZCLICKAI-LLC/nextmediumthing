import { useEffect, useState } from 'react'
import { api, useAction, type Account } from '../api.ts'
import { useHub } from '../App.tsx'
import { PLATFORMS, type PlatformId } from '../../../shared/platforms.ts'
import { ConfirmButton, NeedBusiness, PlatformSign, fmtWhen } from '../components/bits.tsx'

const STATUS: Record<string, { label: string; tone: string }> = {
  not_connected: { label: 'Not connected', tone: 'off' },
  connecting: { label: 'Waiting for you to sign in', tone: 'wait' },
  connected: { label: 'Connected', tone: 'on' },
  expired: { label: 'Sign-in expired', tone: 'bad' },
}

function AccountRow({ account }: { account: Account }) {
  const { reload } = useHub()
  const p = PLATFORMS[account.platform as PlatformId]
  const [handle, setHandle] = useState(account.handle)
  const act = useAction()
  const call = (path: string) => () => void act.run(async () => (await api.post(`/accounts/${account.id}/${path}`), await reload()))
  const patch = (body: Partial<Account> & { followsInstagram?: boolean }) => void act.run(async () => (await api.patch(`/accounts/${account.id}`, body), await reload()))
  const status = account.platform === 'email' && account.status === 'connected' ? { label: 'Martha is set up', tone: 'on' } : (STATUS[account.status] ?? STATUS.not_connected)

  return (
    <li className="conn">
      <div className="conn-name">
        <PlatformSign platform={p.id} />
        <span className={`status status-${status.tone}`}>{status.label}</span>
        {account.status === 'connected' && account.lastCheckedAt && <span className="muted">checked {fmtWhen(account.lastCheckedAt)}</span>}
      </div>

      {p.browser ? (
        <>
          <div className="conn-actions">
            <input
              aria-label={`${p.name} handle`}
              className="conn-handle"
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              onBlur={() => handle !== account.handle && patch({ handle })}
              placeholder="@handle (optional)"
            />
            {account.status === 'connecting' ? (
              <button type="button" className="btn btn-quiet" onClick={call('cancel')}>
                Close the sign-in window
              </button>
            ) : account.status === 'connected' ? (
              <>
                <button type="button" className="btn btn-quiet" disabled={act.busy} onClick={call('check')}>
                  {act.busy ? 'Checking…' : 'Check sign-in'}
                </button>
                <ConfirmButton label="Disconnect" confirm="Disconnect and forget this login" disabled={act.busy} onConfirm={call('disconnect')} />
              </>
            ) : (
              <button type="button" className="btn" disabled={act.busy} onClick={call('connect')}>
                {account.status === 'expired' ? 'Sign in again' : `Connect ${p.name}`}
              </button>
            )}
          </div>
          {account.status === 'connecting' && <p className="note">A Chrome window has opened. Sign in to {p.name} there; this page updates by itself once you are in.</p>}
        </>
      ) : (
        <div className="conn-actions">
          {account.status === 'connected' ? (
            <>
              <span className="muted conn-wait">Martha writes this business's cold email. You send it, then mark it as sent in the queue.</span>
              <ConfirmButton label="Turn off" confirm="Stop using Martha for this business (her files are kept)" disabled={act.busy} onConfirm={call('disconnect')} />
            </>
          ) : (
            <>
              <span className="muted conn-wait">Martha, your cold email agent, writes these. She drafts; she never sends.</span>
              <button type="button" className="btn" disabled={act.busy} onClick={call('connect')}>
                Set up Martha
              </button>
            </>
          )}
        </div>
      )}

      <fieldset className="choice" disabled={act.busy}>
        <legend>Before anything goes out</legend>
        <label>
          <input type="radio" name={`auto-${account.id}`} checked={account.autonomy === 'approve'} onChange={() => patch({ autonomy: 'approve' })} />
          I approve it first
        </label>
        <label>
          <input type="radio" name={`auto-${account.id}`} checked={account.autonomy === 'auto'} onChange={() => patch({ autonomy: 'auto' })} />
          {p.id === 'email' ? 'Skip my approval (you still send it)' : 'The brain decides'}
        </label>
      </fieldset>
      {p.id === 'facebook' && (
        <fieldset className="choice" disabled={act.busy}>
          <legend>Where posts come from</legend>
          <label>
            <input type="radio" name={`fb-${account.id}`} checked={!!account.followsInstagram} onChange={() => patch({ followsInstagram: true })} />
            Follow Instagram: a Facebook version of each Instagram post I approve
          </label>
          <label>
            <input type="radio" name={`fb-${account.id}`} checked={!account.followsInstagram} onChange={() => patch({ followsInstagram: false })} />
            Its own posts
          </label>
        </fieldset>
      )}
      {act.error && <p className="note note-bad">{act.error}</p>}
    </li>
  )
}

export function ConnectionsPage() {
  const { businesses, accounts, loaded, reload } = useHub()
  const waiting = accounts.some((a) => a.status === 'connecting')
  // While a sign-in window is open, keep checking whether it has finished.
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => void reload(), 2000)
    return () => clearInterval(t)
  }, [waiting, reload])

  return (
    <div className="page">
      <h1>Connections</h1>
      <p className="lede">
        Connecting opens a separate Chrome window where you sign in yourself. The hub keeps that window's login on this computer and never sees your
        password. Each business has its own logins, so accounts cannot mix.
      </p>
      {loaded && businesses.length === 0 && <NeedBusiness what="Accounts belong to a business. Add one and its seven platforms show up here." />}
      {businesses.map((b) => (
        <section key={b.id}>
          <h2 className="district-heading" style={{ borderColor: b.color }}>
            {b.name}
          </h2>
          <ul className="conn-list">
            {accounts
              .filter((a) => a.businessId === b.id)
              .map((a) => (
                <AccountRow key={a.id} account={a} />
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
