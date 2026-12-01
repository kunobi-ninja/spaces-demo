import * as React from 'react'
import * as kunobi from 'kunobi'
import { PALETTE } from './art'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'
import { STORE, type Party } from './party'

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * One page, two views. Guests get the invitation. The organizer's dashboard shows to the Space's
 * own people (in Kunobi, where `roles` is absent) and, on a web link, to whoever unlocked the
 * link's `editor` role with the password the host set in Get link.
 */
export function Shell({ party, w, locale }: { party: Party; w: any; locale: string }) {
  const status = (kunobi as any).useStoreStatus(STORE) as { roles?: string[] } | undefined
  const roles = status?.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = (status ?? {}) as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const inKunobi = owner
  const editor = !!roles?.includes('editor')
  const canOrganize = inKunobi || editor
  const [view, setView] = React.useState<'invite' | 'organizer'>('invite')
  React.useEffect(() => {
    if (editor) setView('organizer')
  }, [editor])
  const requestRole = (kunobi as any).requestRole as ((role: string) => void) | undefined
  const unlock = Array.isArray(roles) && !canOrganize && requestRole ? () => requestRole('editor') : undefined
  const organizer = canOrganize && view === 'organizer'
  return (
    <div className="wh-root wh-shell">
      <style>{PALETTE + CSS}</style>
      {canOrganize && (
        <div className="wh-switch">
          <div role="tablist" aria-label={w.viewOrganizer}>
            <button type="button" role="tab" aria-selected={!organizer} onClick={() => setView('invite')}>{w.viewInvite}</button>
            <button type="button" role="tab" aria-selected={organizer} onClick={() => setView('organizer')}>{w.viewOrganizer}</button>
          </div>
          <span>{inKunobi ? w.ownerNote : w.editorNote}</span>
        </div>
      )}
      {organizer ? <Organizer party={party} w={w.org} locale={locale} /> : <Invitation party={party} w={w} locale={locale} onUnlock={unlock} />}
    </div>
  )
}

const CSS = `
.wh-shell { min-height: 100vh; background: hsl(var(--background)); }
.wh-switch { position: sticky; top: 0; z-index: 20; display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 14px; padding: 8px 16px; background: color-mix(in oklab, hsl(var(--card)) 88%, transparent); backdrop-filter: blur(8px); border-bottom: 1px solid hsl(var(--border)); font: 13px 'Figtree', system-ui, sans-serif; color: hsl(var(--muted-foreground)); }
.wh-switch > div { display: inline-flex; padding: 3px; border-radius: 999px; background: hsl(var(--muted)); }
.wh-switch button { padding: 6px 16px; border: 0; border-radius: 999px; background: none; color: hsl(var(--foreground)); font: 600 14px 'Fredoka', 'Figtree', system-ui, sans-serif; cursor: pointer; }
.wh-switch button[aria-selected='true'] { background: var(--inv-cta); color: var(--inv-cta-text); }
.wh-switch button:focus-visible { outline: 3px solid var(--inv-cta); outline-offset: 2px; }
`
