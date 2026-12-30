import * as React from 'react'
import { playerKey, type Player } from './classroom.ts'
import { mergeMine, overlaySettled, retryableWrite } from './round.ts'

/*
 * This window's one value in the room, `p.<me>`. What it writes shows at once, as an overlay on the room's
 * value, until the room shows what was sent (or a change of its own) and nothing is on the way; the two merge
 * with `mergeMine`, so a late or stale write never takes back a try or a miss. The room is compared by
 * content: a host may answer before its new state arrives, and a state update rebuilds every value. A write
 * the room did not take (offline, too many at once) goes again; one it refuses shows `failed`. Walks and lobby
 * picks are `trailing`: only the last of a burst goes, at most every WRITE_GAP_MS, so a student tapping around
 * the studio costs the room two ops a second, not ten.
 */

/** What this window writes to p.<me>: a Player, and the round its `spot` was walked to in. */
export type MyValue = Partial<Player> & { round?: number }

interface Writer {
  apply?: (op: unknown) => Promise<{ status: string }>
}

const WRITE_GAP_MS = 500
const RETRY_MS = 1500
const RETRIES = 5

type Overlay = { id: string; v: MyValue; base: unknown; sent?: unknown; failed?: boolean; tries: number }

export function useMyValue(room: Writer, me: string | undefined, canAct: boolean, roomMine: MyValue | undefined) {
  const live = React.useRef({ room, me, roomMine })
  live.current = { room, me, roomMine }
  // What this window wrote (or is about to) that the room may not show yet; `base` is the room's value then.
  const overlay = React.useRef<Overlay | null>(null)
  const inflight = React.useRef(0)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastSent = React.useRef(0)
  const [, bump] = React.useState(0)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const ov = overlay.current
  if (ov && (ov.id !== me || (inflight.current === 0 && !timer.current && overlaySettled(roomMine, ov.base, ov.sent)))) overlay.current = null

  const myValue = (): MyValue => {
    const o = overlay.current
    const { me: id, roomMine: base } = live.current
    return o && o.id === id ? (mergeMine(base, o.v) as MyValue) : (base ?? {})
  }

  const send = () => {
    clearTimeout(timer.current)
    timer.current = undefined
    const o = overlay.current
    const { room: r, me: id } = live.current
    if (!o || !id || o.id !== id || !r.apply) return
    const { id: _id, ...value } = myValue() as MyValue & { id?: string }
    o.base = live.current.roomMine
    o.sent = value
    lastSent.current = Date.now()
    inflight.current++
    void r
      .apply({ type: 'set', key: playerKey(id), value })
      .then((answer) => answer?.status ?? 'unavailable', () => 'unavailable')
      .then((status) => {
        if (overlay.current !== o) return
        if (status === 'applied' || status === 'duplicate') {
          o.failed = false
          o.tries = 0
        } else if (retryableWrite(status) && o.tries < RETRIES) {
          o.tries++
          if (!timer.current) timer.current = setTimeout(send, RETRY_MS)
        } else {
          // Refused for good: show what the room holds, and say so.
          o.failed = true
          o.v = {}
        }
      })
      .finally(() => {
        inflight.current--
        bump((n) => n + 1)
      })
  }

  /** Writes p.<me>; a `trailing` write waits for WRITE_GAP_MS since the last one, and only the latest goes. */
  const writeMe = (patch: MyValue, trailing = false) => {
    if (!canAct || !me || !room.apply) return
    const o = overlay.current && overlay.current.id === me ? overlay.current : null
    overlay.current = { id: me, v: { ...(o ? o.v : {}), ...patch }, base: o ? o.base : roomMine, sent: o?.sent, tries: 0 }
    const wait = WRITE_GAP_MS - (Date.now() - lastSent.current)
    if (!trailing || wait <= 0) send()
    else if (!timer.current) timer.current = setTimeout(send, wait)
    bump((n) => n + 1)
  }

  /** A write is on its way again after the room did not take it, or the room refused it. */
  const o = overlay.current
  const saving: 'ok' | 'retrying' | 'failed' = !o ? 'ok' : o.failed ? 'failed' : o.tries > 0 ? 'retrying' : 'ok'
  return { myValue, writeMe, saving }
}
