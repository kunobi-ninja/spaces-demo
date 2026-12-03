import * as React from 'react'
import * as kunobi from 'kunobi'
import { STORE, type Party } from './art'
import { Invitation } from './Invitation'
import { MissionControl } from './MissionControl'

/*
 * One page, two views. Who sees which comes from the store's link roles:
 * - in Kunobi (the hosts' own Space) `roles` is absent: the invitation, with a Mission control tab;
 * - on the web link, a visitor who unlocked the `editor` password: Mission control, and a peek at
 *   the guests' view;
 * - every other visitor (`guest`): the invitation, with a discreet "Organizer? Unlock".
 * Builds without link roles never set `roles`, so the page falls back to the first case.
 */

type W = Record<string, any>

export function HeroParty({ party, w, locale }: { party: Party; w: W; locale: string }) {
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as { roles?: string[] }
  const roles = status.roles
  // Roles are absent in Kunobi itself and on hosts that predate them, so their absence alone is not
  // the owner: a web visitor there has none either. The owner is a person who may edit the open store.
  const st = status as { status?: string; canEdit?: boolean; actor?: { kind?: string } }
  const owner = !roles && st.status === 'open' && !!st.canEdit && st.actor?.kind !== 'visitor'
  const isEditor = roles?.includes('editor') ?? false
  const onLink = Array.isArray(roles)
  const [view, setView] = React.useState<'invite' | 'control' | null>(null)
  const shown = view ?? (isEditor ? 'control' : 'invite')
  const canSwitch = owner || isEditor
  // A host offers its own entry to the Player's unlock dialog; older hosts have none.
  const requestRole = (kunobi as { requestRole?: (role: string) => unknown }).requestRole

  return (
    <div className="hp-root">
      <style>{CSS}</style>
      {canSwitch && (
        <nav className="hp-tabs" aria-label={w.tabControl}>
          <button type="button" aria-pressed={shown === 'invite'} onClick={() => setView('invite')}>{isEditor ? w.peekGuest : w.tabInvite}</button>
          <button type="button" aria-pressed={shown === 'control'} onClick={() => setView('control')}>{isEditor ? w.backToControl : w.tabControl}</button>
        </nav>
      )}
      {shown === 'control' ? <MissionControl party={party} w={w.mc} locale={locale} /> : <Invitation party={party} w={w} locale={locale} />}
      {onLink && !isEditor && requestRole && (
        <p className="hp-unlock"><button type="button" onClick={() => requestRole('editor')}>{w.unlock}</button></p>
      )}
    </div>
  )
}

const CSS = `
.hp-root { font-family: 'Fredoka', ui-rounded, system-ui, sans-serif; }
.hp-tabs { display: flex; gap: 4px; width: fit-content; margin: 0 auto 14px; padding: 4px; border-radius: 999px; background: hsl(var(--muted)); }
.hp-tabs button { font: inherit; font-size: 14px; font-weight: 600; padding: 7px 16px; border: none; border-radius: 999px; background: transparent; color: hsl(var(--muted-foreground)); cursor: pointer; }
.hp-tabs button[aria-pressed="true"] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px hsl(var(--overlay) / .15); }
.hp-unlock { text-align: center; margin: 8px 0 24px; }
.hp-unlock button { border: none; background: none; font: inherit; font-size: 13px; color: hsl(var(--muted-foreground)); text-decoration: underline; cursor: pointer; }
`
