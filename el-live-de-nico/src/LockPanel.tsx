import * as React from 'react'
import { SYMBOLS, parseAnswer, type Level } from './math.ts'
import type { PlayLock } from './custom.ts'
import { askOf, type NumberFormat } from './texts.ts'
import { PartCard } from './Parts'
import { Glyph, Icon } from './Icons'
import { LOCK_SPOT } from './Hud'
import type { LiveData, TeamView, Words } from './types'

/*
 * The lock where I stand: what it is about, the parts of its data I hold (or who on my team holds them), the
 * question for the team, and the answer: the router's symbols tapped in order, or a number on the numeric
 * keyboard. A wrong answer shakes, costs the team's clock, and an answer the team already tried costs nothing.
 */

/** How a try went; 'unsaved' is a right answer the room did not take (no connection): try again. */
export type TryResult = 'ok' | 'wrong' | 'repeat' | 'unsaved' | null
export type OnTry = (text: string) => Promise<TryResult>

interface Props {
  data: LiveData
  w: Words
  view: TeamView
  lock: PlayLock
  level: Level
  me: string
  canPlay: boolean
  penalty: number
  num: NumberFormat
  /** A teammate's first name, by id. */
  nameOf: (id: string) => string
  /** Bot teammates in practice: their parts are shown here, since they cannot talk. */
  botIds: string[]
  listFormat: (names: string[]) => string
  onTry: OnTry
  /** Back to the middle of the studio (the overview): on a phone the map is above, out of sight. */
  onBack: () => void
}

/** The feedback of the last try, keyed so the same result twice still animates. */
type Feedback = { kind: Exclude<TryResult, null>; key: number } | null

/**
 * One answer box: sends a try (one at a time), keeps its feedback, and shakes the box on a wrong one. The
 * shake is a class taken off when its animation ends, so the input is never remounted and the phone keyboard
 * stays open for the next try.
 */
export function useAnswer(onTry: OnTry, clear: () => void) {
  const [feedback, setFeedback] = React.useState<Feedback>(null)
  const [busy, setBusy] = React.useState(false)
  const [shake, setShake] = React.useState(false)
  const sending = React.useRef(false)
  const alive = React.useRef(true)
  React.useEffect(() => () => void (alive.current = false), [])
  const send = async (text: string) => {
    if (sending.current || busy) return
    sending.current = true
    setBusy(true)
    const kind = await onTry(text)
    sending.current = false
    if (!alive.current) return
    if (kind) setFeedback({ kind, key: Date.now() })
    if (kind === 'wrong' || kind === 'repeat') clear()
    if (kind === 'wrong') {
      setShake(true)
      // A moment to read it before the next one.
      setTimeout(() => alive.current && setBusy(false), 1200)
    } else setBusy(false)
  }
  const box = { className: `nl-answer${shake ? ' shake' : ''}`, onAnimationEnd: (e: React.AnimationEvent) => e.target === e.currentTarget && setShake(false) }
  return { feedback, busy, send, box }
}

function SymbolInput({ lock, data, w, penalty, disabled, onTry }: { lock: PlayLock; data: LiveData; w: Words; penalty: number; disabled: boolean; onTry: OnTry }) {
  const [seq, setSeq] = React.useState<string[]>([])
  const { feedback, busy, send, box } = useAnswer(onTry, () => setSeq([]))
  const chosen = (lock.parts[0]?.facts.symbols as string[] | undefined) ?? []
  // The keys in a fixed order, so they give nothing away of the sticker's.
  const keys = SYMBOLS.filter((s) => chosen.includes(s))
  const name = (id: string) => data.locks.wifi.values?.symbols?.[id] ?? id
  return (
    <div {...box}>
      <ol className="nl-slots" aria-label={w.yourAnswer}>
        {keys.map((_, i) => (
          <li key={i} className={seq[i] ? 'on' : ''}>
            {seq[i] ? <Glyph id={seq[i]} size={26} /> : <span>{i + 1}</span>}
          </li>
        ))}
      </ol>
      <div className="nl-keys">
        {keys.map((id) => (
          <button key={id} className="nl-key" disabled={disabled || seq.includes(id) || seq.length >= keys.length} onClick={() => setSeq([...seq, id])} aria-label={name(id)}>
            <Glyph id={id} size={30} />
            <small>{name(id)}</small>
          </button>
        ))}
      </div>
      <div className="nl-row">
        <button className="nl-btn ghost small" onClick={() => setSeq(seq.slice(0, -1))} disabled={disabled || !seq.length}>
          <Icon name="undo" size={16} />
          {w.undo}
        </button>
        <button className="nl-btn ghost small" onClick={() => setSeq([])} disabled={disabled || !seq.length}>
          {w.clear}
        </button>
        <button className="nl-btn grow" onClick={() => void send(seq.join(' '))} disabled={disabled || busy || seq.length < keys.length}>
          {w.try}
        </button>
      </div>
      <FeedbackLine feedback={feedback} w={w} penalty={penalty} />
    </div>
  )
}

function TextInput({ numeric, w, penalty, disabled, onTry }: { numeric: boolean; w: Words; penalty: number; disabled: boolean; onTry: OnTry }) {
  const [text, setText] = React.useState('')
  const { feedback, busy, send, box } = useAnswer(onTry, () => setText(''))
  return (
    <div {...box}>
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
          inputMode={numeric ? 'decimal' : 'text'}
          enterKeyHint="go"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          maxLength={40}
          placeholder={w.yourAnswer}
          aria-label={w.yourAnswer}
          disabled={disabled}
        />
        <button className="nl-btn" type="submit" disabled={disabled || busy || !text.trim()}>
          {w.try}
        </button>
      </form>
      <FeedbackLine feedback={feedback} w={w} penalty={penalty} />
    </div>
  )
}

/** Leaves the lock for the overview of my locks. */
export function BackButton({ w, onBack }: { w: Words; onBack: () => void }) {
  return (
    <button className="nl-btn ghost small nl-back" onClick={onBack} aria-label={w.backLabel}>
      <span aria-hidden>←</span>
      {w.back}
    </button>
  )
}

export function FeedbackLine({ feedback, w, penalty }: { feedback: Feedback; w: Words; penalty: number }) {
  if (!feedback) return null
  const icon = feedback.kind === 'ok' ? 'check' : feedback.kind === 'repeat' ? 'undo' : 'cross'
  const text = { ok: w.right, wrong: w.wrong({ penalty }), repeat: w.repeat, unsaved: w.unsaved }[feedback.kind]
  return (
    <p key={feedback.key} className={`nl-feedback ${feedback.kind}`} role="status">
      <Icon name={icon} size={16} />
      {text}
    </p>
  )
}

export function LockPanel({ data, w, view, lock, level, me, canPlay, penalty, num, nameOf, botIds, listFormat, onTry, onBack }: Props) {
  const spot = LOCK_SPOT[lock.lock]
  const text = data.locks[lock.lock]
  const { question, unit } = askOf(text, level)
  const solve = view.solved[lock.lock]
  const custom = !!lock.custom
  const mine = lock.parts.filter((part) => view.mine.includes(`${part.lock}.${part.part}`))
  const ownHeld = lock.parts.some((part) => view.holders[`${part.lock}.${part.part}`] === me)
  const fromBots = lock.parts.filter((part) => !mine.includes(part) && botIds.includes(view.holders[`${part.lock}.${part.part}`] ?? ''))
  const others = [...new Set(lock.parts.map((part) => view.holders[`${part.lock}.${part.part}`]).filter((id): id is string => !!id && id !== me && !botIds.includes(id)))]
  const hint = view.hints.find((h) => h.lock === lock.lock)
  const numeric = !custom || lock.custom!.every((a) => parseAnswer(a).num !== undefined)
  const holderOfMine = !ownHeld && mine.length ? view.holders[`${mine[0].lock}.${mine[0].part}`] : undefined

  return (
    <section className={`nl-card nl-lock${solve ? ' solved' : ''}`} aria-labelledby={`nl-lock-${lock.lock}`}>
      <header className="nl-lock-head">
        <BackButton w={w} onBack={onBack} />
        <h2 id={`nl-lock-${lock.lock}`}>{data.spots[spot]?.name}</h2>
        <span className="nl-topic">{text.topic}</span>
        <span className={`nl-status ${solve ? 'open' : 'shut'}`}>
          <Icon name={solve ? 'check' : 'lock'} size={14} />
          {solve ? w.statusOpen : w.statusShut}
        </span>
      </header>
      {!custom && <p className="nl-help">{data.spots[spot]?.help}</p>}

      <div className="nl-parts">
        <h3>{w.yourData}</h3>
        {holderOfMine && <p className="nl-small">{w.readingMate({ name: nameOf(holderOfMine) })}</p>}
        {mine.map((part) => (
          <PartCard key={part.part} lock={lock.lock} part={part.part} facts={part.facts} text={text} custom={custom} data={data} w={w} num={num} />
        ))}
        {fromBots.map((part) => (
          <PartCard key={part.part} lock={lock.lock} part={part.part} facts={part.facts} text={text} custom={custom} data={data} w={w} num={num} holder={nameOf(view.holders[`${part.lock}.${part.part}`])} />
        ))}
        {!mine.length && !fromBots.length && <p className="nl-empty">{w.noDataHere}</p>}
        {others.length > 0 && (
          <p className="nl-askmates">
            <Icon name="user" size={16} />
            {w.askMates({ count: others.length, names: listFormat(others.map(nameOf)) })}
          </p>
        )}
      </div>

      <div className="nl-ask">
        <p className="nl-question">{question}</p>
        <p className="nl-unit">{unit}</p>
      </div>

      {hint && (
        <aside className="nl-hint">
          <Icon name="bulb" size={18} />
          <div>
            <p>{text.hint}</p>
            <small>{hint.by === me ? w.hintByMe : w.hintBy({ name: nameOf(hint.by) })}</small>
          </div>
        </aside>
      )}

      {solve ? (
        <div className="nl-opened">
          <p className="nl-feedback ok">
            <Icon name="check" size={16} />
            {solve.by === me ? w.openedByMe : w.openedBy({ name: nameOf(solve.by) })}
          </p>
          <p className="nl-piece">
            <small>{w.pieceLabel}</small>
            <b>{lock.piece}</b>
          </p>
        </div>
      ) : lock.lock === 'wifi' && !custom ? (
        <SymbolInput lock={lock} data={data} w={w} penalty={penalty} disabled={!canPlay} onTry={onTry} />
      ) : (
        <TextInput numeric={numeric} w={w} penalty={penalty} disabled={!canPlay} onTry={onTry} />
      )}
    </section>
  )
}
