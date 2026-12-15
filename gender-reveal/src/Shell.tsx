import * as React from 'react'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { useVotes } from './store'
import type { Party } from './party'

/*
 * One page, two views. Guests on the web link get the invitation. The parents get the Organizer
 * too: in Kunobi (where the link's roles do not apply, so `roles` is absent) and on the link once
 * they unlock its `editor` role with the password set in Get link. The store's rules decide what
 * each may read and change; this only picks what to show.
 */

type W = Record<string, any>

/** `opened` starts the invitation past its cover (for review pages). */
export function Shell({ party, w, locale, requestRole, opened }: { party: Party; w: W; locale: string; requestRole?: (role: string) => unknown; opened?: boolean }) {
  const { status } = useVotes()
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const owner = !roles && status.status === 'open' && !!status.canEdit && status.actor?.kind !== 'visitor'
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
  return (
    <div className="gr-app">
      <style>{CSS}</style>
      {family && (
        <nav className="gr-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
        </nav>
      )}
      {family && view === 'organizer' ? <Organizer party={party} w={w} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} guest={!family} opened={opened} />}
    </div>
  )
}

const CSS = `
.gr-app { min-height: 100vh; background: hsl(var(--background)); }
.gr-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'DM Sans', system-ui, sans-serif; }
.gr-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.gr-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 500 15px 'DM Sans', system-ui, sans-serif; cursor: pointer; }
.gr-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`
