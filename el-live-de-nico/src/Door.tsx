import * as React from 'react'
import { BackButton, FeedbackLine, useAnswer, type OnTry } from './LockPanel'
import { LOCK_SPOT } from './Hud'
import { Icon } from './Icons'
import type { LiveData, TeamView, Words } from './types'

/*
 * The door to the set: the pieces of the word the open locks gave, in order, and, once all six are open, the
 * word to type. Before that the door takes no word, so nothing is tried and nothing is lost.
 */

interface Props {
  data: LiveData
  w: Words
  view: TeamView
  me: string
  canPlay: boolean
  penalty: number
  nameOf: (id: string) => string
  onDoor: OnTry
  onBack: () => void
}

export function Door({ data, w, view, me, canPlay, penalty, nameOf, onDoor, onBack }: Props) {
  const [text, setText] = React.useState('')
  const { feedback, busy, send, box } = useAnswer(onDoor, () => setText(''))
  const missing = view.locks.filter((l) => !view.solved[l.lock])
  const ready = missing.length === 0
  const hint = view.hints.find((h) => h.lock === 'puerta')
  return (
    <section className={`nl-card nl-lock nl-door${ready ? ' ready' : ''}`} aria-labelledby="nl-lock-door">
      <header className="nl-lock-head">
        <BackButton w={w} onBack={onBack} />
        <h2 id="nl-lock-door">{data.spots.puerta?.name}</h2>
        <span className={`nl-status ${view.done ? 'open' : 'shut'}`}>
          <Icon name={view.done ? 'check' : 'lock'} size={14} />
          {view.done ? w.statusOpen : w.statusShut}
        </span>
      </header>
      <p className="nl-help">{data.spots.puerta?.help}</p>

      <ol className="nl-pieces" aria-label={w.piecesTitle}>
        {view.locks.map((l) => {
          const open = !!view.solved[l.lock]
          return (
            <li key={l.lock} className={open ? 'on' : ''}>
              <b>{open ? l.piece : '?'}</b>
              <small>
                <Icon name={open ? 'check' : 'lock'} size={12} />
                {data.spots[LOCK_SPOT[l.lock]]?.name}
              </small>
            </li>
          )
        })}
      </ol>

      {hint && (
        <aside className="nl-hint">
          <Icon name="bulb" size={18} />
          <div>
            <p>{data.doorHint}</p>
            <small>{hint.by === me ? w.hintByMe : w.hintBy({ name: nameOf(hint.by) })}</small>
          </div>
        </aside>
      )}

      {ready ? (
        <div {...box}>
          <p className="nl-question">{w.doorReady}</p>
          <form
            className="nl-field"
            onSubmit={(e) => {
              e.preventDefault()
              if (text.trim()) void send(text)
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="go"
              maxLength={40}
              placeholder={w.doorWord}
              aria-label={w.doorWord}
              disabled={!canPlay}
            />
            <button className="nl-btn" type="submit" disabled={!canPlay || busy || !text.trim()}>
              {w.openDoor}
            </button>
          </form>
          <FeedbackLine feedback={feedback} w={w} penalty={penalty} />
        </div>
      ) : (
        <div className="nl-missing">
          <p>{w.doorMissing({ count: missing.length })}</p>
          <ul>
            {missing.map((l) => (
              <li key={l.lock}>
                <Icon name="lock" size={14} />
                {data.spots[LOCK_SPOT[l.lock]]?.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
