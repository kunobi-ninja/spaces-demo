import * as React from 'react'
import * as kunobi from 'kunobi'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { LocalizeRsvp, STORE } from './party'
import type { Party, StoreStatus } from './party'
import type { WeddingBookletRsvpStore } from '../types/wedding-booklet-rsvp.store'

/*
 * One page, two views. Guests on the web link get the invitation. The couple get the organizer
 * dashboard too: in Kunobi (where the link's roles do not apply, so `roles` is absent) and on the
 * link once they unlock its `editor` role with the password set in Get link. The host decides what
 * each may read and change (the store's rules); this only picks what to show.
 */

type W = Record<string, any>

export function WeddingBooklet({ party, w, locale, localize }: { party: Party; w: W; locale: string; localize?: (live: WeddingBookletRsvpStore) => WeddingBookletRsvpStore }) {
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as StoreStatus & { roles?: string[] }
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = status as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const couple = owner || !!roles?.includes('editor')
  const [view, setView] = React.useState<'invite' | 'organizer'>(roles?.includes('editor') ? 'organizer' : 'invite')
  // Unlocking on the link switches straight to the dashboard.
  const wasEditor = React.useRef(!!roles?.includes('editor'))
  React.useEffect(() => {
    const editor = !!roles?.includes('editor')
    if (editor && !wasEditor.current) setView('organizer')
    if (!editor && roles) setView('invite')
    wasEditor.current = editor
  }, [roles?.join(',')])

  // `requestRole` opens the link's unlock dialog; Kunobi builds without link roles do not have it.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  const unlock = roles && !roles.includes('editor') && requestRole ? () => void requestRole('editor') : undefined
  return (
    <LocalizeRsvp.Provider value={localize ?? null}>
    <div className="wb-app">
      <style>{CSS}</style>
      {couple && (
        <nav className="wb-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
        </nav>
      )}
      {couple && view === 'organizer' ? <Organizer party={party} w={w.org} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} guest={!couple} />}
    </div>
    </LocalizeRsvp.Provider>
  )
}

const CSS = `
.wb-app { min-height: 100vh; background: hsl(var(--background)); }
.wb-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'Hanken Grotesk', system-ui, sans-serif; }
.wb-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.wb-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 500 15px 'Hanken Grotesk', system-ui, sans-serif; cursor: pointer; }
.wb-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`
