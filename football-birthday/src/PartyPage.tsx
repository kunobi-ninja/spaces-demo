import * as React from 'react'
import * as kunobi from 'kunobi'
import { STORE } from './shared'
import type { Party, Status } from './shared'
import { Invitation } from './Invitation'
import { CoachBoard } from './CoachBoard'

/*
 * One page, two views. Guests on the link get the invitation. Whoever unlocks the link's
 * `editor` role (the host sets its password in Get link) gets the coach's board on the same
 * link, and so does the Space's owner in Kunobi, where link roles do not apply.
 */

export function PartyPage({ party, w, locale }: { party: Party; w: any; locale: string }) {
  const status = (kunobi.useStoreStatus(STORE) ?? {}) as Status & { roles?: string[] }
  const roles = status.roles
  const visitor = status.actor?.kind === 'visitor'
  // Roles are absent in Kunobi itself (and on hosts that predate them): there the Space's own
  // people may edit and are not visitors.
  const owner = !roles && status.status === 'open' && !!status.canEdit && !visitor
  const editor = !!roles?.includes('editor')
  const [view, setView] = React.useState<'invite' | 'coach' | null>(null)
  const shown = view ?? (editor ? 'coach' : 'invite')
  const unlock = (kunobi as any).requestRole as ((role: string) => void) | undefined

  return (
    <div className="fb-page">
      <style>{STYLE}</style>
      {(owner || editor) && (
        <div className="fb-switch-bar">
          <div className="fb-switch" role="tablist" aria-label={w.views}>
            <button type="button" role="tab" aria-selected={shown === 'invite'} onClick={() => setView('invite')}>
              {w.guestView}
            </button>
            <button type="button" role="tab" aria-selected={shown === 'coach'} onClick={() => setView('coach')}>
              {w.coachView}
            </button>
          </div>
          <span className="fb-switch-note">{owner ? w.ownerNote : w.editorNote}</span>
        </div>
      )}
      {shown === 'coach' && (owner || editor) ? <CoachBoard party={party} w={{ ...w, ...w.coach }} locale={locale} /> : <Invitation party={party} w={w} locale={locale} />}
      {roles && !editor && unlock && (
        <p className="fb-unlock">
          <button type="button" onClick={() => unlock('editor')}>
            {w.unlock}
          </button>
        </p>
      )}
    </div>
  )
}

const STYLE = `
.fb-page { width: 100%; }
.fb-switch-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 6px 12px; padding: 10px 16px; font-family: Figtree, system-ui, sans-serif; }
.fb-switch { display: inline-flex; padding: 3px; border-radius: 99px; background: hsl(var(--muted)); border: 1px solid hsl(var(--border)); }
.fb-switch button { border: 0; background: transparent; color: hsl(var(--muted-foreground)); font: 700 13px Figtree, sans-serif; padding: 7px 14px; border-radius: 99px; cursor: pointer; }
.fb-switch button[aria-selected="true"] { background: hsl(var(--card)); color: hsl(var(--foreground)); box-shadow: 0 1px 3px color-mix(in oklab, hsl(var(--overlay)) 18%, transparent); }
.fb-switch-note { font-size: 12px; color: hsl(var(--muted-foreground)); }
.fb-unlock { text-align: center; margin: 0 0 24px; }
.fb-unlock button { border: 0; background: none; color: hsl(var(--muted-foreground)); font: 12px Figtree, sans-serif; text-decoration: underline; cursor: pointer; }
`
