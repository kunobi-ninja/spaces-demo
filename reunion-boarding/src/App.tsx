import * as React from 'react'
import * as kunobi from 'kunobi'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { STORE } from './party'
import type { Party } from './party'
import { StoreProvider, useVotes } from './store'
import type { StoreValue } from './store'
import type { ReunionBoardingVotesStore } from '../types/reunion-boarding-votes.store'

/*
 * One page, two views. Classmates on the web link get the invitation (the date poll, then the
 * boarding pass). The organizers get their dashboard too: in Kunobi (where the link's roles do not
 * apply, so `roles` is absent) and on the link once they unlock its `editor` role with the password
 * set in Get link. The store's rules decide what each may read and change; this only picks what to show.
 */

type W = Record<string, any>

/** The live page: the `reunion-boarding-votes` LiveStore handed to the views. */
export function ReunionBoarding({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const data = kunobi.useStore(STORE) as ReunionBoardingVotesStore | undefined
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as StoreValue['status']
  const value = React.useMemo<StoreValue>(() => ({ data, status, edit: (fn) => kunobi.edit(STORE, fn) as Promise<{ status?: string; reason?: string }> }), [data, status])
  // `requestRole` opens the link's unlock dialog; Kunobi builds without link roles do not have it.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  return (
    <StoreProvider value={value}>
      <Shell party={party} w={w} locale={locale} requestRole={requestRole} />
    </StoreProvider>
  )
}

/** Picks the view: the invitation for classmates, and the dashboard too for the organizers. */
/** `startOpen` and `startView` let a review page show a later state without clicking through. */
export function Shell({ party, w, locale, requestRole, startOpen, startView }: { party: Party; w: W; locale: string; requestRole?: (role: string) => unknown; startOpen?: boolean; startView?: 'invite' | 'organizer' }) {
  const { status } = useVotes()
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = status as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const family = owner || !!roles?.includes('editor')
  const [view, setView] = React.useState<'invite' | 'organizer'>(startView ?? (roles?.includes('editor') ? 'organizer' : 'invite'))
  // Unlocking on the link switches straight to the dashboard.
  const wasEditor = React.useRef(!!roles?.includes('editor'))
  React.useEffect(() => {
    const editor = !!roles?.includes('editor')
    if (editor && !wasEditor.current) setView('organizer')
    if (!editor && roles) setView('invite')
    wasEditor.current = editor
  }, [roles?.join(',')])

  const unlock = roles && !roles.includes('editor') && requestRole ? () => void requestRole('editor') : undefined
  return (
    <div className="rb-app">
      <style>{CSS}</style>
      {family && (
        <nav className="rb-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
        </nav>
      )}
      {family && view === 'organizer' ? <Organizer party={party} w={w.org} lw={w} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} guest={!family} startOpen={startOpen} />}
    </div>
  )
}

const CSS = `
.rb-app { min-height: 100vh; background: hsl(var(--background)); }
.rb-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'Barlow', system-ui, sans-serif; }
.rb-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.rb-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 600 15px 'Barlow', system-ui, sans-serif; cursor: pointer; }
.rb-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`
