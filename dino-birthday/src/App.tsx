import * as React from 'react'
import * as kunobi from 'kunobi'
import { STORE } from './dinos'
import type { Party } from './dinos'
import { Invitation } from './Invitation'
import { Organizer } from './Organizer'

type W = Record<string, any>

/**
 * One page, two views. Guests on the web link get the invitation. The organizers get the dashboard:
 * the Space owner in Kunobi (where link roles do not apply, so `roles` is absent) and anyone on the
 * link who unlocked the Editor role with the password set in Get link. Organizers can switch to
 * the invitation to see what guests see. The host enforces the store's rules whatever this shows.
 */
export function App({ party, w, locale, localize }: { party: Party; w: W; locale: string; localize: (live: any) => any }) {
  const status = ((kunobi as any).useStoreStatus?.(STORE) ?? {}) as { roles?: string[] }
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = status as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const organizer = owner || !!roles?.includes('editor')
  const [picked, setPicked] = React.useState<'invite' | 'hq' | null>(null)
  const view = organizer ? (picked ?? (roles ? 'hq' : 'invite')) : 'invite'
  const requestRole = (kunobi as any).requestRole as ((role: string) => void) | undefined
  const unlock = roles && !organizer && requestRole ? () => requestRole('editor') : undefined

  return (
    <div className="dn-app">
      <style>{CSS}</style>
      {organizer && (
        <nav className="dn-views" aria-label={w.viewHq}>
          {(['invite', 'hq'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} className={view === v ? 'is-on' : ''} onClick={() => setPicked(v)}>
              {v === 'invite' ? w.viewInvite : w.viewHq}
            </button>
          ))}
        </nav>
      )}
      {view === 'hq' ? (
        <Organizer party={party} w={{ ...w.hq, dinos: w.dinos }} locale={locale} localize={localize} />
      ) : (
        <Invitation party={party} w={w} locale={locale} onUnlock={unlock} />
      )}
    </div>
  )
}

const CSS = `
.dn-app { position: relative; min-height: 100%; background: hsl(var(--background)); }
.dn-views { position: absolute; top: 12px; left: 12px; z-index: 6; display: inline-flex; gap: 2px; padding: 3px; border-radius: 99px; border: 1px solid hsl(var(--border)); background: color-mix(in oklab, hsl(var(--card)) 88%, transparent); backdrop-filter: blur(6px); }
.dn-views button { border: 0; background: transparent; color: hsl(var(--foreground)); padding: 6px 12px; border-radius: 99px; font: 500 13px Fredoka, system-ui, sans-serif; cursor: pointer; }
.dn-views button.is-on { background: hsl(var(--primary)); color: hsl(var(--primary-foreground)); }
.dn-views button:focus-visible { outline: 3px solid hsl(var(--primary)); outline-offset: 2px; }
.dn-app .dn-hq { padding-top: 64px; }
`
