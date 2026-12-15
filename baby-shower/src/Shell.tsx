import * as React from 'react'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { useGuesses } from './store'
import type { Party } from './party'

/*
 * One page, two views. Guests on the web link get the invitation. The parents get the organizer
 * dashboard too: in Kunobi (where the link's roles do not apply, so `roles` is absent) and on the
 * link once they unlock its `editor` role with the password set in Get link. The host decides what
 * each may read and change (the store's rules); this only picks what to show.
 */

type W = Record<string, any>

/** `opened` starts the invitation past its cover (for review pages). */
export function Shell({ party, w, locale, requestRole, opened }: { party: Party; w: W; locale: string; requestRole?: (role: string) => unknown; opened?: boolean }) {
  const { status } = useGuesses()
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = status as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const family = owner || !!roles?.includes('editor')
  const [view, setView] = React.useState<'invite' | 'organizer'>(roles?.includes('editor') ? 'organizer' : 'invite')
  // Unlocking on the link switches straight to the dashboard.
  const wasEditor = React.useRef(!!roles?.includes('editor'))
  React.useEffect(() => {
    const editor = !!roles?.includes('editor')
    if (editor && !wasEditor.current) setView('organizer')
    if (!editor && roles) setView('invite')
    wasEditor.current = editor
  }, [roles?.join(',')])

  const unlock = roles && !roles.includes('editor') && requestRole ? () => void requestRole('editor') : undefined
  const org = React.useMemo(() => ({ ...w.org, sky: w.sky, hair: w.hair, diapers: w.diapers, optional: w.optional, live: w.live, liveJoined: w.liveJoined, liveYes: w.liveYes, liveChanged: w.liveChanged, justNow: w.justNow }), [w])
  return (
    <div className="bs-app">
      <style>{CSS}</style>
      {family && (
        <nav className="bs-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
        </nav>
      )}
      {family && view === 'organizer' ? <Organizer party={party} w={org} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} guest={!family} opened={opened} />}
    </div>
  )
}

const CSS = `
.bs-app { min-height: 100vh; background: hsl(var(--background)); }
.bs-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'Nunito Sans', system-ui, sans-serif; }
.bs-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.bs-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 600 15px 'Nunito Sans', system-ui, sans-serif; cursor: pointer; }
.bs-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`
