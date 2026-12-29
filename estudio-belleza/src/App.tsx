import * as React from 'react'
import { type Studio, dayKey, requestRole, turns, useStudio } from './model'
import { Client } from './Client'
import { Owner, type Tab } from './Owner'
import { CSS } from './styles'

type W = Record<string, any>

/**
 * One page, two views. Clients on the web link get the studio's page and book from it. The owner
 * gets the panel too: in Kunobi (where the link's roles do not apply, so `roles` is absent) and on
 * the link from the phone once they unlock its Editor role. The store's rules decide what each may
 * read and write; this only picks what to show.
 */
export function BeautyStudio({ w, locale, localize }: { w: W; locale: string; localize: (d: Studio) => Studio }) {
  const { data: raw, status } = useStudio()
  const roles = status.roles
  const owner = (!roles && status.status === 'open' && !!status.canEdit && status.actor?.kind !== 'visitor') || !!roles?.includes('editor')
  const data = React.useMemo(() => (raw ? localize(raw) : raw), [raw, localize])
  const [view, setView] = React.useState<'page' | Tab | null>(null)

  // The owner lands on the requests while some wait for an answer, else on the page as clients see it.
  const pending = raw ? turns(raw).some((t) => (t.state === 'pending' || t.state === 'changed') && t.date >= dayKey()) : false
  const shown = owner ? (view ?? (pending ? 'agenda' : 'page')) : 'page'
  // Keep the first choice: answering the last request must not jump the owner to the page.
  React.useEffect(() => {
    if (owner && raw && view === null) setView(shown)
  }, [owner, !!raw])
  const wasOwner = React.useRef(owner)
  React.useEffect(() => {
    if (owner && !wasOwner.current && roles) setView('agenda')
    wasOwner.current = owner
  }, [owner])

  const ask = requestRole
  const unlock = roles && !roles.includes('editor') && ask ? () => void ask('editor') : undefined

  if (!raw || !data) {
    return (
      <div className="eb">
        <style>{CSS}</style>
        <div className="eb-wait">
          <span className="eb-flower" aria-hidden="true">✿</span>
          <p>{status.status === 'refused' || status.status === 'closed' ? w.unavailable : w.connecting}</p>
          {status.reason && <p className="eb-muted">{status.reason}</p>}
        </div>
      </div>
    )
  }

  return (
    <div className="eb">
      <style>{CSS}</style>
      {owner && (
        <nav className="eb-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={shown === 'page'} onClick={() => setView('page')}>{w.viewPage}</button>
            <button type="button" role="tab" aria-selected={shown !== 'page'} onClick={() => setView(shown === 'page' ? 'agenda' : shown)}>{w.viewPanel}</button>
          </div>
        </nav>
      )}
      {status.reconnecting && <p className="eb-reconnect">{w.reconnecting}</p>}
      {shown === 'page' ? (
        <Client data={data} raw={raw} status={status} w={w} locale={locale} onUnlock={unlock} />
      ) : (
        <Owner data={data} raw={raw} status={status} w={w} locale={locale} tab={shown} setTab={setView} />
      )}
    </div>
  )
}
