/**
 * A room kept in this page only, so one person can play a room game against bots where no shared
 * room exists: kunobi.com's ideas page plays a demo in a frame with no session, and there `useSession`
 * answers `refused`. It answers like an open session: the visitor is `YOU`, the bots sit beside them as
 * participants, and every operation applies at once. Nothing leaves the page; a reload starts over.
 *
 *   const shared = useRoom(ROOM)
 *   const practice = usePracticeRoom(BOTS)
 *   const room = shared.status === 'refused' ? practice : shared
 *
 * The game moves its bots itself, writing their keys with `apply`.
 */
import * as React from 'react'

export const YOU = 'you'

export interface Bot {
  id: string
  name: string
}

export type PracticeOp = { type: 'set'; key: string; value: unknown } | { type: 'delete'; key: string }

export interface PracticeRoom {
  status: 'open'
  state: Record<string, unknown>
  revision: number
  canEdit: true
  actor: { kind: 'person'; id: string }
  participants: { id: string; name?: string; self: boolean; role: string }[]
  /** Applies one operation now; a `baseRevision` that is no longer current answers `stale`, as a shared room does. */
  apply: (op: unknown, options?: { baseRevision?: number }) => Promise<{ status: string }>
}

export function usePracticeRoom(bots: Bot[]): PracticeRoom {
  // The latest state lives in a ref, so a bot and the visitor writing in the same tick both land.
  const live = React.useRef<{ state: Record<string, unknown>; revision: number }>({ state: {}, revision: 0 })
  const [snapshot, setSnapshot] = React.useState(live.current)
  const apply = React.useCallback(async (op: unknown, options: { baseRevision?: number } = {}) => {
    const { state, revision } = live.current
    if (options.baseRevision !== undefined && options.baseRevision !== revision) return { status: 'stale' }
    const o = op as PracticeOp
    if (!o || typeof o.key !== 'string' || (o.type !== 'set' && o.type !== 'delete')) return { status: 'rejected' }
    const next = { ...state }
    if (o.type === 'set') next[o.key] = o.value
    else delete next[o.key]
    live.current = { state: next, revision: revision + 1 }
    setSnapshot(live.current)
    return { status: 'applied' }
  }, [])
  const names = bots.map((b) => `${b.id}:${b.name}`).join(',')
  const participants = React.useMemo(
    () => [{ id: YOU, self: true, role: 'editor' }, ...bots.map((b) => ({ id: b.id, name: b.name, self: false, role: 'viewer' }))],
    [names], // eslint-disable-line react-hooks/exhaustive-deps
  )
  return React.useMemo(
    () => ({ status: 'open', state: snapshot.state, revision: snapshot.revision, canEdit: true, actor: { kind: 'person', id: YOU }, participants, apply }),
    [snapshot, participants, apply],
  )
}

/** A number from a normal distribution around 0 with spread 1. */
export const gauss = (random: () => number = Math.random) => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())

/** Seconds a bot takes to answer: a moment to think, never past `share` of the time it has. */
export const thinkingTime = (limit: number, random: () => number = Math.random, share = 0.6) =>
  Math.min(limit * share, 2 + random() * 6)
