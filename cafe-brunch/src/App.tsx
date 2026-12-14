import * as React from 'react'
import * as kunobi from 'kunobi'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { useOrdersStore } from './party'
import type { Party } from './party'

/*
 * One page, two views. Guests on the web link get the invitation. The family gets the organizer
 * dashboard too: in Kunobi (where the link's roles do not apply, so `roles` is absent) and on the
 * link once they unlock its `editor` role with the password set in Get link. The host decides what
 * each may read and change (the store's rules); this only picks what to show.
 */

type W = Record<string, any>

export function CafeBrunch({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const { status } = useOrdersStore()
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

  // `requestRole` opens the link's unlock dialog; Kunobi builds without link roles do not have it.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole
  const unlock = roles && !roles.includes('editor') && requestRole ? () => void requestRole('editor') : undefined
  return (
    <div className="cf-app">
      <style>{CSS}</style>
      {family && (
        <nav className="cf-viewbar" aria-label={w.views}>
          <div role="tablist">
            <button type="button" role="tab" aria-selected={view === 'invite'} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={view === 'organizer'} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
        </nav>
      )}
      {family && view === 'organizer' ? <Organizer party={party} w={w} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} guest={!family} />}
    </div>
  )
}

const CSS = `
.cf-app { min-height: 100vh; background: hsl(var(--background)); }
.cf-viewbar { position: relative; z-index: 45; display: flex; justify-content: center; padding: 10px 12px; background: hsl(var(--background)); border-bottom: 1px solid hsl(var(--border)); font-family: 'Bricolage Grotesque', system-ui, sans-serif; }
.cf-viewbar [role='tablist'] { display: inline-flex; gap: 2px; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.cf-viewbar button { padding: 6px 16px; border: 0; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); font: 500 15px 'Bricolage Grotesque', system-ui, sans-serif; cursor: pointer; }
.cf-viewbar button[aria-selected='true'] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--foreground) / .12); }
`
