import * as React from 'react'
import type { Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The stream's chat, made up in this window only (nothing is written): people waiting for Nico, and quick
 * reactions to what the team does. The `live` lines name the door's word, so they only come once the team is
 * out.
 */

export interface ChatMoments {
  /** Locks the team has open, wrong tries, hints used. */
  solved: number
  misses: number
  hints: number
  /** Under a minute left. */
  low: boolean
  /** The team got out. */
  live: boolean
}

interface Line {
  id: number
  user: number
  text: string
}

const EVERY_MS = 3200
const KEEP = 6

export function StreamChat({ data, w, p, moments, running }: { data: LiveData; w: Words; p: Palette; moments: ChatMoments; running: boolean }) {
  const [lines, setLines] = React.useState<Line[]>([])
  const next = React.useRef(0)
  const chat = data.chat
  const say = React.useCallback(
    (list: readonly string[]) => {
      if (!list.length || !chat.users.length) return
      const id = next.current++
      setLines((old) => {
        // Never a line still on screen when the list has another one, nor the same user twice in a row.
        const shown = new Set(old.map((l) => l.text))
        const fresh = list.filter((t) => !shown.has(t))
        const notLast = list.filter((t) => t !== old[old.length - 1]?.text)
        const pool = fresh.length ? fresh : notLast.length ? notLast : list
        const text = pool[Math.floor(Math.random() * pool.length)]
        const lastUser = old[old.length - 1]?.user
        let user = Math.floor(Math.random() * chat.users.length)
        if (user === lastUser && chat.users.length > 1) user = (user + 1) % chat.users.length
        return [...old.slice(-(KEEP - 1)), { id, user, text }]
      })
    },
    [chat.users.length],
  )

  // The chat keeps talking while the team plays (and cheers once they are out).
  const live = React.useRef(moments.live)
  live.current = moments.live
  React.useEffect(() => {
    if (!running) return
    say(live.current ? chat.live : chat.waiting)
    const t = setInterval(() => say(live.current ? chat.live : chat.waiting), EVERY_MS)
    return () => clearInterval(t)
  }, [running, say, chat])

  // Reactions to the team's moments, only to changes seen here (not to what was there on arrival).
  const last = React.useRef<ChatMoments | null>(null)
  React.useEffect(() => {
    const before = last.current
    last.current = moments
    if (!before) return
    if (moments.live && !before.live) say(chat.live)
    else if (moments.solved > before.solved) say(chat.solved)
    else if (moments.misses > before.misses) say(chat.wrong)
    else if (moments.hints > before.hints) say(chat.hint)
    else if (moments.low && !before.low) say(chat.lowTime)
  }, [moments.solved, moments.misses, moments.hints, moments.low, moments.live]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="nl-chat" aria-label={w.chatTitle}>
      <h3>
        <span className="nl-rec" aria-hidden />
        {w.chatTitle}
      </h3>
      <ol aria-live="off">
        {lines.map((l) => (
          <li key={l.id}>
            <b style={{ color: `color-mix(in oklch, ${p.chars[l.user % p.chars.length]} 72%, var(--nl-ink))` }}>{chat.users[l.user]}</b> {l.text}
          </li>
        ))}
      </ol>
    </section>
  )
}
