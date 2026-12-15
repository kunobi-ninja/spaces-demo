import * as React from 'react'
import * as kunobi from 'kunobi'
import { useFaceControl, type FaceState } from './camera'
import { afterRound, dayKey, rankOf, ranking, timeLeft, whoPassed, winnerOf, withName, type Player, type Row } from './contest'
import { createEngine, drawCameraFace, LIVES, ROUND, type Engine, type Hud, type Result } from './engine'
import { item, KINDS, type Kind } from './items'
import { css, type Palette } from './palette'
import { closeAudio, setSound } from './sound'

/*
 * Everything around the game: the first screen, the camera's permission and calibration, the end
 * of a round with its challenge card, and the family cup (the leaderboard, its countdown, its
 * winner and its surprise prize).
 *
 * The cup is the `comete-el-pan-dulce-ranking` LiveStore. Each player has one row; a visitor of a
 * shared link writes only their own row and reads the others' names, scores, games and streaks.
 * `prize` is a plain field only the Space's people (or a link's editor) may change: visitors can
 * read it, so the page keeps it out of sight until the cup ends. It is hidden, not secret.
 * Where the store cannot open (a preview), this visit's games stay in memory.
 */

export const STORE = 'comete-el-pan-dulce-ranking'

interface Ranking {
  players: Record<string, Player>
  prize: string | null
}
interface StoreStatus {
  status: string
  canEdit?: boolean
  actor?: { kind: string; id: string }
  roles?: string[]
}
export interface Contest {
  endsAt: string
  title: string
}

type Words = Record<string, any>
type Screen = 'title' | 'camera' | 'blocked' | 'play' | 'over'
/** Why the camera cannot be used: the person said no, or this device or app has none for the page. */
type Blocked = 'denied' | 'unavailable'
type CameraStep = 'asking' | 'calibrating' | 'noFace'

const K = kunobi as Record<string, any>
const useRanking: (name: string) => Ranking | undefined = typeof K.useStore === 'function' ? K.useStore : () => undefined
const useRankingStatus: (name: string) => StoreStatus | undefined =
  typeof K.useStoreStatus === 'function' ? K.useStoreStatus : () => ({ status: 'refused' })
const editRanking = (change: (draft: Ranking) => void): Promise<unknown> =>
  Promise.resolve(typeof K.edit === 'function' ? K.edit(STORE, change) : undefined)
const kept = (res: any) => !res?.status || ['applied', 'unchanged', 'duplicate'].includes(res.status)

const MAX_NAME = 16
const UNNAMED = 'me'

/** A row id for a name typed in Kunobi itself, so people sharing a computer each get a row. */
function idForName(name: string) {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (slug) return `p-${slug}`
  let h = 5381
  for (const ch of name) h = (h * 33) ^ ch.codePointAt(0)!
  return `p-${(h >>> 0).toString(36)}`
}

/** Re-renders every half minute, for the countdown. */
function useNow() {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000)
    return () => clearInterval(id)
  }, [])
  return now
}

function useCountUp(to: number, run: boolean) {
  const [v, setV] = React.useState(0)
  React.useEffect(() => {
    if (!run) return setV(0)
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1100)
      setV(Math.round(to * (1 - Math.pow(1 - k, 4))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, run])
  return v
}

/** A falling thing drawn by its own `draw` from src/items.ts. */
function ItemIcon({ kind, palette, size = 26 }: { kind: Kind; palette: Palette | null; size?: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const cnv = ref.current
    const ctx = cnv?.getContext('2d')
    if (!cnv || !ctx || !palette) return
    const dpr = globalThis.devicePixelRatio || 1
    cnv.width = cnv.height = Math.round(size * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, (size / 2) * dpr, (size / 2) * dpr)
    item(kind).draw(ctx, size * 0.36, palette, 0)
  }, [kind, palette, size])
  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />
}

/** The camera picture while it calibrates: the face with its hat, live. */
function FacePreview({ face, palette }: { face: FaceState; palette: Palette | null }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    let raf = 0
    const draw = () => {
      const cnv = ref.current
      const ctx = cnv?.getContext('2d')
      if (cnv && ctx && palette) {
        const size = 220
        const dpr = globalThis.devicePixelRatio || 1
        if (cnv.width !== size * dpr) cnv.width = cnv.height = size * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, size, size)
        drawCameraFace(ctx, face, size / 2, size * 0.68, size * 0.28, palette, face.open)
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [face, palette])
  return <canvas ref={ref} className="cpd-preview" style={{ width: 220, height: 220 }} aria-hidden="true" />
}

function Heart({ full }: { full: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className={full ? 'full' : 'empty'}>
      <path d="M12 21 C5 16 2 12.5 2 8.5 C2 5.5 4.4 3 7.3 3 C9.3 3 11 4.2 12 6 C13 4.2 14.7 3 16.7 3 C19.6 3 22 5.5 22 8.5 C22 12.5 19 16 12 21 Z" />
    </svg>
  )
}
function SoundIcon({ on }: { on: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 L6 9 H3 V15 H6 L11 19 Z" fill="currentColor" />
      {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="M16 9l5 6M21 9l-5 6" />}
    </svg>
  )
}

/**
 * What the camera is doing, for testing on a phone: frames per second, the search's milliseconds,
 * how many of the last 30 frames had a face, the last score, and the mouth. Off until the score is
 * tapped five times quickly.
 */
function Diagnostics({ face }: { face: FaceState }) {
  const [, tick] = React.useReducer((n: number) => n + 1, 0)
  React.useEffect(() => {
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [])
  const { stats, amount, open, seen } = face
  return (
    <pre className="cpd-diag" aria-hidden="true">
      {[
        `${stats.fps.toFixed(1)} fps · ${stats.ms.toFixed(1)} ms`,
        `cara ${Math.round(stats.hits * 100)}% · score ${Math.round(stats.best)}${seen ? '' : ' · perdida'}`,
        `boca ${amount.toFixed(3)} ${open ? 'ABIERTA' : 'cerrada'}`,
        stats.frame,
      ].join('\n')}
    </pre>
  )
}

/** Counts quick taps: true on the `times`-th within `ms` of the first. */
function useTaps(times: number, ms: number, onDone: () => void) {
  const taps = React.useRef<number[]>([])
  return () => {
    const now = performance.now()
    taps.current = [...taps.current.filter((t) => now - t < ms), now]
    if (taps.current.length >= times) {
      taps.current = []
      onDone()
    }
  }
}

/** "Quedan 3 días · 4 h", or "La copa terminó". */
function countdown(w: Words, nowMs: number, endsAt: string) {
  const left = timeLeft(nowMs, endsAt)
  if (left.ended) return w.ended
  if (left.days > 0) return w.leftDays({ count: left.days, hours: left.hours })
  return w.leftHours({ hours: left.hours, minutes: left.minutes })
}

/** The title on two lines, the second one gold: "Comete el" / "pan dulce". */
function titleLines(title: string) {
  const words = title.split(' ')
  const half = Math.ceil(words.length / 2)
  return [words.slice(0, half).join(' '), words.slice(half).join(' ')].filter(Boolean)
}

/* ---------- the page ---------- */

export function Game({ w, locale, contest, prizeText }: { w: Words; locale: string; contest: Contest; prizeText: (prize: string) => string }) {
  const stored = useRanking(STORE)
  const status = useRankingStatus(STORE) ?? { status: 'refused' }
  const open = status.status === 'open' && !!stored
  const canSave = open && !!status.canEdit
  const actor = open ? status.actor : undefined
  const visitor = actor?.kind === 'visitor' && !!actor.id
  const editor = canSave && (status.roles ? status.roles.includes('editor') : true)
  const fmt = React.useMemo(() => new Intl.NumberFormat(locale), [locale])
  const now = useNow()
  const today = dayKey(new Date(now))
  const ended = timeLeft(now, contest.endsAt).ended
  const face = useFaceControl()

  // This visit's rows when the store is not open, and the rounds played before giving a name.
  const [local, setLocal] = React.useState<Record<string, Player>>({})
  const [pending, setPending] = React.useState<Player | undefined>(undefined)
  const players = open ? (stored!.players ?? {}) : local
  const rows = React.useMemo(() => ranking(players, today), [players, today])

  const [typed, setTyped] = React.useState('')
  const [name, setName] = React.useState('')
  // A visitor's own row tells who they are; in Kunobi itself, the name typed this visit.
  const ownRow = visitor ? players[actor!.id] : undefined
  const knownName = ownRow?.name?.trim() || name
  const myId = visitor ? actor!.id : knownName ? idForName(knownName) : UNNAMED
  const me = players[myId]

  const [screen, setScreen] = React.useState<Screen>('title')
  const [camStep, setCamStep] = React.useState<CameraStep>('asking')
  const [blocked, setBlocked] = React.useState<Blocked>('unavailable')
  const [paused, setPaused] = React.useState(false)
  const [sound, setSoundOn] = React.useState(false)
  const [hud, setHud] = React.useState<Hud>({ score: 0, streak: 0, mult: 1, lives: LIVES, left: ROUND, double: false, faceSeen: true, mouthOpen: true })
  const [result, setResult] = React.useState<Result | null>(null)
  const [snapshot, setSnapshot] = React.useState<string | null>(null)
  const [record, setRecord] = React.useState<{ previous: number; saved: boolean; practice: boolean } | null>(null)
  const [palette, setPalette] = React.useState<Palette | null>(null)
  const [shareHelp, setShareHelp] = React.useState(false)
  // Who passed me, worked out once when the page opens with my row, until I play again.
  const [passed, setPassed] = React.useState<string | null | undefined>(undefined)

  React.useEffect(() => {
    if (passed !== undefined || !open || myId === UNNAMED) return
    setPassed(whoPassed(rows, me, myId))
  }, [open, myId, rows, me, passed])

  const root = React.useRef<HTMLDivElement>(null)
  const host = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef<Engine | null>(null)
  const latest = React.useRef({ screen, paused, sound, knownName, myId, canSave, players, rows, pending, ended, today })
  latest.current = { screen, paused, sound, knownName, myId, canSave, players, rows, pending, ended, today }

  const engineWords = React.useMemo(
    () => ({ ready: w.ready, go: w.go, yum: w.yum, ouch: w.ouch, dodged: w.dodged, double: w.double, faster: w.faster }),
    [w],
  )

  /** Writes my row: to the store when it is open, else to this visit's board. */
  const saveRow = React.useCallback((id: string, row: Player) => {
    if (latest.current.canSave) {
      setRecord((r) => r && { ...r, saved: true })
      editRanking((d) => {
        if (!d.players) d.players = {}
        d.players[id] = row
      })
        .then((res) => setRecord((r) => r && { ...r, saved: kept(res) }))
        .catch(() => setRecord((r) => r && { ...r, saved: false }))
    } else setLocal((l) => ({ ...l, [id]: row }))
  }, [])

  const finish = React.useCallback(
    (r: Result) => {
      const { knownName, myId, players, rows, pending, ended, today } = latest.current
      setResult(r)
      setSnapshot(engine.current?.snapshot() ?? null)
      setScreen('over')
      setPaused(false)
      setShareHelp(false)
      setPassed(null)
      if (ended) {
        setRecord({ previous: 0, saved: false, practice: true })
        return
      }
      const prev = knownName ? players[myId] : pending
      const row = afterRound(prev, { name: knownName, score: r.score, today, now: new Date().toISOString(), rows, myId })
      setRecord({ previous: prev?.best ?? 0, saved: latest.current.canSave, practice: false })
      if (knownName) saveRow(myId, row)
      else setPending(row)
    },
    [saveRow],
  )

  /** The name, given after the first round: the rounds played so far go to the cup under it. */
  const giveName = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = typed.trim().slice(0, MAX_NAME)
    if (!clean) return
    setName(clean)
    const id = visitor ? actor!.id : idForName(clean)
    if (pending && !latest.current.ended) {
      saveRow(id, withName(players[id], pending, { name: clean, rows, myId: id }))
      setPending(undefined)
    }
  }

  // The engine lives as long as the page.
  React.useEffect(() => {
    const e = createEngine({ canvas: canvas.current!, host: host.current!, face: face.state, words: engineWords, onHud: setHud, onEnd: (r) => finish(r) })
    engine.current = e
    // The page's light and dark follow the theme, whichever is the background.
    const applyVars = () => {
      root.current?.style.setProperty('--cpd-snow', css(e.palette.snow))
      root.current?.style.setProperty('--cpd-night', css(e.palette.ink))
      setPalette(e.palette)
    }
    applyVars()
    const retheme = () => {
      e.retheme()
      applyVars()
    }
    const mo = new MutationObserver(retheme)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    if (document.body) mo.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-theme'] })
    const mq = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
    mq?.addEventListener?.('change', retheme)
    return () => {
      mo.disconnect()
      mq?.removeEventListener?.('change', retheme)
      e.destroy()
      engine.current = null
      closeAudio()
    }
  }, [])

  React.useEffect(() => engine.current?.setWords(engineWords), [engineWords])

  const begin = React.useCallback(() => {
    setResult(null)
    setRecord(null)
    setSnapshot(null)
    setPaused(false)
    setScreen('play')
    engine.current?.play()
    host.current?.focus({ preventScroll: true })
  }, [])

  // The game is played with the camera, or not at all. Ask, wait for a picture, learn the closed
  // mouth, play. Kunobi asks the person first; while it waits the status is `permission`. Back at
  // `permission` after starting, or with a new reason, means the person said no; `unsupported` or
  // `error` means there is no camera for this page here. Either shows a screen saying so, with a
  // way to try again; the cup beside it stays readable.
  const asked = React.useRef<{ reason?: string; started: boolean }>({ started: false })
  const [slow, setSlow] = React.useState(false)
  const [diag, setDiag] = React.useState(false)
  const tapScore = useTaps(5, 2000, () => setDiag((d) => !d))
  const playWithFace = () => {
    setCamStep('asking')
    setSlow(false)
    setScreen('camera')
    asked.current = { reason: face.reason, started: false }
    face.start()
  }
  const block = React.useCallback((why: Blocked) => {
    setBlocked(why)
    setScreen('blocked')
  }, [])
  React.useEffect(() => {
    if (screen !== 'camera' || camStep !== 'asking') return
    const id = setTimeout(() => setSlow(true), 6000)
    return () => clearTimeout(id)
  }, [screen, camStep])
  const calibrating = React.useRef(false)
  React.useEffect(() => {
    if (screen !== 'camera') return
    const s = face.status
    if (s === 'starting' || s === 'ready') asked.current.started = true
    if (s === 'unsupported' || s === 'error') return block('unavailable')
    if (s === 'permission' && (asked.current.started || face.reason !== asked.current.reason)) return block('denied')
    if (s !== 'ready' || camStep !== 'asking' || calibrating.current) return
    calibrating.current = true
    setCamStep('calibrating')
    face.calibrate().then((res) => {
      calibrating.current = false
      if (latest.current.screen !== 'camera') return
      if (res === 'ok') begin()
      else setCamStep('noFace')
    })
  }, [screen, face.status, face.reason, camStep, block, begin])

  /** Another round: straight in while the camera is on, else through the camera's questions again. */
  const playAgain = () => (face.status === 'ready' ? begin() : playWithFace())

  const togglePause = React.useCallback((on?: boolean) => {
    if (latest.current.screen !== 'play') return
    const next = on ?? !latest.current.paused
    setPaused(next)
    engine.current?.pause(next)
  }, [])

  const toMenu = () => {
    engine.current?.toMenu()
    setPaused(false)
    setScreen('title')
  }

  const toggleSound = React.useCallback(() => {
    const next = !latest.current.sound
    setSoundOn(next)
    setSound(next)
  }, [])

  // Keys: P or Esc pauses; M is the sound.
  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]')) return
      const k = e.key.toLowerCase()
      if ((k === 'p' || k === 'escape') && latest.current.screen === 'play') {
        e.preventDefault()
        togglePause()
      } else if (k === 'm' && !e.repeat) toggleSound()
    }
    window.addEventListener('keydown', down)
    return () => window.removeEventListener('keydown', down)
  }, [togglePause, toggleSound])

  const share = async () => {
    if (!result) return
    const text = w.shareText({ score: fmt.format(result.score) })
    const url = /^https?:/.test(globalThis.location?.href ?? '') ? location.href : undefined
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: w.title, text, ...(url ? { url } : {}) })
        return
      } catch (error) {
        if ((error as Error)?.name === 'AbortError') return
      }
    }
    setShareHelp(true)
  }

  const shown = useCountUp(result?.score ?? 0, screen === 'over')
  const isRecord = !!result && !!record && !record.practice && result.score > record.previous && result.score > 0
  const myRank = knownName ? rankOf(rows, myId) : 0
  const winner = winnerOf(rows)
  const prize = stored?.prize?.trim() ? prizeText(stored.prize).trim() : ''
  const secs = Math.ceil(hud.left)
  const legend = KINDS.map((kind) => ({ kind, def: item(kind) }))

  return (
    <div className="cpd" ref={root}>
      <style>{CSS}</style>
      <div className="cpd-main">
        <header className="cpd-cup">
          <span className="cpd-cup-title">🏆 {contest.title}</span>
          <span className={`cpd-clock${ended ? ' done' : ''}`}>{countdown(w, now, contest.endsAt)}</span>
        </header>
        <div
          className={`cpd-stage is-${screen}${paused ? ' is-paused' : ''}`}
          ref={host}
          tabIndex={-1}
          aria-label={w.title}
        >
          <canvas ref={canvas} className="cpd-canvas" />

          {screen === 'play' && (
            <div className="cpd-hud">
              <div className="cpd-score" onPointerDown={tapScore}>
                <b>{fmt.format(hud.score)}</b>
                {hud.mult > 1 && <span key={hud.mult} className="cpd-mult">×{hud.mult}</span>}
                {hud.double && <span className="cpd-double">×2</span>}
              </div>
              <div className="cpd-right">
                <div className="cpd-hearts" aria-label={w.lives({ count: hud.lives })}>
                  {Array.from({ length: LIVES }, (_, i) => <Heart key={i} full={i < hud.lives} />)}
                </div>
                <button className="cpd-icon" onClick={() => togglePause()} aria-label={w.pause}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="6" y="4" width="4" height="16" rx="1" />
                    <rect x="14" y="4" width="4" height="16" rx="1" />
                  </svg>
                </button>
              </div>
              <div className={`cpd-time${secs <= 10 ? ' urgent' : ''}`} role="timer" aria-label={w.secondsLeft({ count: secs })}>
                <i style={{ transform: `scaleX(${hud.left / ROUND})` }} />
              </div>
              <div className={`cpd-mouth${hud.mouthOpen ? ' open' : ''}${hud.faceSeen ? '' : ' lost'}`}>
                {!hud.faceSeen ? w.lostHint : hud.mouthOpen ? `😮 ${w.mouthOpen}` : `😶 ${w.mouthClosed}`}
              </div>
              {diag && <Diagnostics face={face.state} />}
            </div>
          )}

          {screen === 'play' && paused && (
            <div className="cpd-overlay cpd-pause">
              <h2>{w.paused}</h2>
              <button className="cpd-btn" onClick={() => togglePause(false)}>{w.resume}</button>
              <button className="cpd-ghost" onClick={toMenu}>{w.menu}</button>
            </div>
          )}

          {screen === 'title' && ended && (
            <div className="cpd-overlay cpd-final">
              <div className="cpd-confetti" aria-hidden="true">
                {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${(i % 8) * 0.35}s` }} />)}
              </div>
              <p className="cpd-eyebrow">{w.ended}</p>
              {winner ? (
                <>
                  <h2 className="cpd-winner">🏆 {winner.id === myId ? w.youWon({ name: winner.name }) : w.winner({ name: winner.name })}</h2>
                  <p className="cpd-winner-score">{w.points({ n: fmt.format(winner.best) })}</p>
                </>
              ) : (
                <h2 className="cpd-winner">{w.noWinner}</h2>
              )}
              {prize && <p className="cpd-prize">{w.prizeWas({ prize })}</p>}
              {winner && winner.id !== myId && <p className="cpd-kind">{w.nextYear}</p>}
              <button className="cpd-btn" onClick={playWithFace}>📸 {w.playAnyway}</button>
            </div>
          )}

          {screen === 'title' && !ended && (
            <div className="cpd-overlay cpd-title">
              {passed && (
                <p className="cpd-passed" role="status">
                  {w.passed({ name: passed })}
                </p>
              )}
              <h1 aria-label={w.title}>
                {titleLines(w.title).map((line, i) => (
                  <span key={i} style={{ animationDelay: `${i * 0.15}s` }}>
                    {line}
                  </span>
                ))}
              </h1>
              <p className="cpd-tagline">{w.tagline}</p>
              <div className="cpd-start">
                <button className="cpd-btn" onClick={playWithFace}>
                  📸 {w.playFace}
                </button>
                <p className="cpd-small">{w.faceNote}</p>
              </div>
              <ul className="cpd-legend">
                {legend.map(({ kind, def }) => (
                  <li key={kind} className={def.effect}>
                    <ItemIcon kind={kind} palette={palette} />
                    <span>{w.items[kind]}</span>
                    {def.effect === 'treat' && <small>{w.points({ n: def.points })}</small>}
                  </li>
                ))}
              </ul>
              <p className="cpd-keys">{w.keys}</p>
            </div>
          )}

          {screen === 'camera' && (
            <div className="cpd-overlay cpd-camera">
              {face.status === 'ready' && <FacePreview face={face.state} palette={palette} />}
              <h2>
                {camStep === 'noFace'
                  ? w.noFace
                  : camStep === 'calibrating'
                    ? w.calibrate
                    : face.status === 'permission'
                      ? w.camAsk
                      : w.camStarting}
              </h2>
              {camStep === 'calibrating' && <p className="cpd-small">{w.faceHow}</p>}
              {camStep === 'asking' && slow && <p className="cpd-small">{w.camSlow}</p>}
              <div className="cpd-actions">
                {(camStep === 'noFace' || slow) && (
                  <button className="cpd-btn" onClick={playWithFace}>
                    {w.tryAgain}
                  </button>
                )}
              </div>
              <button className="cpd-link" onClick={toMenu}>
                {w.menu}
              </button>
            </div>
          )}

          {screen === 'blocked' && (
            <div className="cpd-overlay cpd-camera cpd-blocked" role="alert">
              <span className="cpd-blocked-icon" aria-hidden="true">📷</span>
              <h2>{blocked === 'denied' ? w.cameraDenied : w.cameraUnavailable}</h2>
              <button className="cpd-btn" onClick={playWithFace}>
                {w.tryAgain}
              </button>
              <button className="cpd-link" onClick={toMenu}>
                {w.menu}
              </button>
            </div>
          )}

          {screen === 'over' && result && (
            <div className="cpd-overlay cpd-over">
              <p className="cpd-reason">{result.reason === 'coal' ? w.tooMuchCoal : w.timeUp}</p>
              <div className="cpd-card">
                <div className="cpd-card-top">
                  {snapshot ? <img className="cpd-shot" src={snapshot} alt="" /> : <span className="cpd-shot cpd-shot-empty" aria-hidden="true">😋</span>}
                  <div>
                    <span className="cpd-label">{w.yourScore}</span>
                    <strong className="cpd-big">{fmt.format(shown)}</strong>
                    {knownName && <span className="cpd-name">{knownName}</span>}
                    {isRecord && <span className="cpd-badge">{w.newBest}</span>}
                  </div>
                </div>
                <div className="cpd-stats">
                  <span>{w.eaten({ count: result.eaten })}</span>
                  <span>🔥 {w.bestStreak({ n: result.bestStreak })}</span>
                  {result.stars > 0 && <span>⭐ {result.stars}</span>}
                  {myRank > 0 && !record?.practice && <span>🏆 {w.rank({ n: myRank })}</span>}
                </div>
                <p className="cpd-dare">{w.beatMe}</p>
              </div>

              {record?.practice ? (
                <p className="cpd-saved">{w.practice}</p>
              ) : !knownName ? (
                <form className="cpd-ask" onSubmit={giveName}>
                  <label htmlFor="cpd-name">{w.askName}</label>
                  <div>
                    <input
                      id="cpd-name"
                      value={typed}
                      maxLength={MAX_NAME}
                      placeholder={w.namePlaceholder}
                      onChange={(e) => setTyped(e.target.value)}
                      enterKeyHint="done"
                      autoComplete="nickname"
                    />
                    <button className="cpd-btn small" type="submit" disabled={!typed.trim()}>
                      {w.saveName}
                    </button>
                  </div>
                </form>
              ) : (
                <p className="cpd-saved">{record?.saved ? w.saved : w.notSaved}</p>
              )}

              <div className="cpd-actions">
                <button className="cpd-btn" onClick={playAgain}>
                  {w.playAgain}
                </button>
                <button className="cpd-ghost" onClick={share}>
                  📣 {w.challenge}
                </button>
              </div>
              {shareHelp && <p className="cpd-small cpd-help">{w.shareHelp}</p>}
              <button className="cpd-link" onClick={toMenu}>
                {w.menu}
              </button>
            </div>
          )}

          <button
            className="cpd-icon cpd-sound"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? w.soundOn : w.soundOff}
            title={sound ? w.soundOn : w.soundOff}
          >
            <SoundIcon on={sound} />
          </button>
        </div>
      </div>

      <aside className="cpd-side">
        <h2>{contest.title}</h2>
        <p className="cpd-side-clock">{countdown(w, now, contest.endsAt)}</p>
        {!ended && prize && <p className="cpd-teaser">{w.prizeHint}</p>}
        {rows.length === 0 ? (
          <p className="cpd-empty">{w.empty}</p>
        ) : (
          <ol className="cpd-board">
            {rows.slice(0, 12).map((r: Row, i: number) => (
              <li key={r.id} className={`${r.id === myId ? 'me' : ''}${ended && i === 0 && r.best > 0 ? ' won' : ''}`}>
                <span className="cpd-pos">{ended && i === 0 && r.best > 0 ? '🏆' : i + 1}</span>
                <span className="cpd-who">
                  <b>{r.name}</b>
                  <small>
                    {w.games({ count: r.games })}
                    {r.streak > 1 && <> · {w.streak({ count: r.streak })}</>}
                  </small>
                </span>
                <span className="cpd-pts">{fmt.format(r.best)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="cpd-note">{canSave ? w.boardNote : w.notSaved}</p>
        {editor && <PrizeBox w={w} prize={stored?.prize ?? ''} />}
      </aside>
    </div>
  )
}

/** Where the Space's people write the surprise prize. Visitors never see this box. */
function PrizeBox({ w, prize }: { w: Words; prize: string }) {
  const [text, setText] = React.useState(prize)
  const [state, setState] = React.useState<'idle' | 'saved' | 'failed'>('idle')
  React.useEffect(() => setText(prize), [prize])
  const save = (e: React.FormEvent) => {
    e.preventDefault()
    editRanking((d) => {
      d.prize = text.trim()
    })
      .then((res) => setState(kept(res) ? 'saved' : 'failed'))
      .catch(() => setState('failed'))
  }
  return (
    <details className="cpd-prizebox">
      <summary>🎁 {w.prizeTitle}</summary>
      <form onSubmit={save}>
        <p className="cpd-small">{w.prizeHelp}</p>
        <input value={text} maxLength={120} placeholder={w.prizePlaceholder} onChange={(e) => (setText(e.target.value), setState('idle'))} />
        <button className="cpd-btn small" type="submit">
          {state === 'saved' ? w.prizeSaved : w.prizeSave}
        </button>
        {state === 'failed' && <p className="cpd-small">{w.prizeFailed}</p>}
      </form>
    </details>
  )
}

const CSS = `
.cpd {
  --cpd-red: hsl(var(--destructive));
  --cpd-green: hsl(var(--success));
  --cpd-gold: hsl(var(--chart-5, var(--warning)));
  /* The light and the dark of the theme, whichever way round it is: set from the palette by the page. */
  --cpd-snow: hsl(var(--background));
  --cpd-night: hsl(var(--foreground));
  --cpd-light: color-mix(in oklab, var(--cpd-gold) 12%, var(--cpd-snow));
  width: 100%; box-sizing: border-box; padding: 6px 12px 28px;
  display: grid; grid-template-columns: minmax(0, 480px) minmax(260px, 340px); justify-content: center; gap: 20px; align-items: start;
  font-family: Figtree, system-ui, sans-serif; color: hsl(var(--foreground));
}
:where(.cpd) *, :where(.cpd) *::before, :where(.cpd) *::after { box-sizing: border-box; }
:where(.cpd button, .cpd input) { font: inherit; }
.cpd-main { display: grid; gap: 10px; min-width: 0; }
.cpd-cup { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 14px; border-radius: 18px;
  background: color-mix(in oklab, var(--cpd-red) 72%, var(--cpd-night)); color: var(--cpd-snow); font-weight: 700; }
.cpd-cup-title { font-family: Parkinsans, Figtree, system-ui, sans-serif; font-weight: 800; font-size: 16px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cpd-clock { flex: none; padding: 4px 10px; border-radius: 999px; font-size: 13px; background: var(--cpd-gold); color: var(--cpd-night); font-variant-numeric: tabular-nums; }
.cpd-clock.done { background: var(--cpd-snow); }
.cpd-stage { position: relative; height: min(84vh, 820px); min-height: 560px; border-radius: 28px; overflow: hidden; touch-action: none; user-select: none; -webkit-user-select: none; outline: none;
  background: color-mix(in oklab, var(--cpd-red) 40%, var(--cpd-night));
  box-shadow: 0 0 0 4px color-mix(in oklab, var(--cpd-gold) 70%, transparent), 0 22px 50px -24px color-mix(in oklab, var(--cpd-night) 80%, transparent); }
.cpd-stage.is-play:not(.is-paused) { cursor: none; }
.cpd-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

/* HUD */
.cpd-hud { position: absolute; inset: 0; pointer-events: none; color: var(--cpd-snow); font-family: Parkinsans, Figtree, system-ui, sans-serif; }
.cpd-score { position: absolute; left: 16px; top: 42px; display: flex; align-items: baseline; gap: 8px; pointer-events: auto; }
.cpd-diag { position: absolute; left: 8px; top: 150px; z-index: 4; margin: 0; padding: 6px 8px; border-radius: 8px; font: 11px/1.35 ui-monospace, SFMono-Regular, Menlo, monospace;
  background: color-mix(in oklab, var(--cpd-night) 75%, transparent); color: var(--cpd-snow); white-space: pre; pointer-events: none; }
.cpd-score b { font-weight: 800; font-size: 40px; line-height: 1; text-shadow: 0 3px 0 color-mix(in oklab, var(--cpd-night) 60%, transparent); font-variant-numeric: tabular-nums; }
.cpd-mult, .cpd-double { font-weight: 800; font-size: 18px; padding: 2px 10px; border-radius: 999px; background: var(--cpd-gold); color: var(--cpd-night); animation: cpd-pop .4s cubic-bezier(.3,1.8,.5,1); }
.cpd-double { background: var(--cpd-snow); }
.cpd-right { position: absolute; right: 62px; top: 42px; display: flex; align-items: center; gap: 8px; }
.cpd-hearts { display: flex; gap: 2px; }
.cpd-hearts .full { fill: var(--cpd-red); stroke: var(--cpd-snow); stroke-width: 1.5; }
.cpd-hearts .empty { fill: color-mix(in oklab, var(--cpd-snow) 25%, transparent); animation: cpd-pop .35s; }
.cpd-time { position: absolute; left: 16px; right: 16px; top: 94px; height: 8px; border-radius: 999px; overflow: hidden; background: color-mix(in oklab, var(--cpd-night) 45%, transparent); }
.cpd-time i { position: absolute; inset: 0; transform-origin: left; background: var(--cpd-gold); border-radius: inherit; transition: transform .2s linear; }
.cpd-time.urgent i { background: var(--cpd-red); animation: cpd-blink .5s steps(2) infinite; }
.cpd-mouth { position: absolute; left: 50%; top: 112px; transform: translateX(-50%); padding: 5px 14px; border-radius: 999px; font: 700 14px Figtree, system-ui, sans-serif; white-space: nowrap;
  background: color-mix(in oklab, var(--cpd-night) 55%, transparent); color: var(--cpd-snow); }
.cpd-mouth.open { background: var(--cpd-gold); color: var(--cpd-night); }
.cpd-mouth.lost { background: var(--cpd-red); }
.cpd-icon { all: unset; pointer-events: auto; cursor: pointer; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%;
  background: color-mix(in oklab, var(--cpd-night) 45%, transparent); color: var(--cpd-snow); }
.cpd-icon:focus-visible { outline: 3px solid var(--cpd-gold); outline-offset: 2px; }
.cpd-sound { position: absolute; right: 12px; top: 40px; z-index: 3; }

/* Overlays */
.cpd-overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center; padding: 48px 18px 18px; gap: 14px; text-align: center; overflow-y: auto; }
.cpd-title { padding-bottom: 150px; background: linear-gradient(color-mix(in oklab, var(--cpd-night) 30%, transparent), transparent 70%); }
.cpd-title h1 { margin: 8px 0 0; font: 800 clamp(44px, 12vw, 64px)/.92 Parkinsans, system-ui, sans-serif; letter-spacing: -.02em; color: var(--cpd-snow);
  display: flex; flex-direction: column; align-items: center; text-shadow: 0 4px 0 color-mix(in oklab, var(--cpd-red) 75%, var(--cpd-night)); }
.cpd-title h1 span { display: block; animation: cpd-drop .7s cubic-bezier(.3,1.6,.5,1) both; }
.cpd-title h1 span:nth-child(2) { color: var(--cpd-gold); }
.cpd-tagline { margin: 0; max-width: 24em; font-size: 17px; font-weight: 600; color: var(--cpd-snow); text-shadow: 0 1px 3px var(--cpd-night); }
.cpd-start { display: grid; gap: 10px; justify-items: center; width: min(100%, 320px); }
.cpd-start .cpd-btn, .cpd-start .cpd-ghost { width: 100%; justify-content: center; }
.cpd-btn { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 26px; border-radius: 999px;
  font: 800 20px Parkinsans, Figtree, system-ui, sans-serif; background: var(--cpd-gold); color: var(--cpd-night);
  box-shadow: 0 5px 0 color-mix(in oklab, var(--cpd-gold) 55%, var(--cpd-night)); transition: transform .12s, box-shadow .12s; }
.cpd-btn:active { transform: translateY(4px); box-shadow: 0 1px 0 color-mix(in oklab, var(--cpd-gold) 55%, var(--cpd-night)); }
.cpd-btn:focus-visible, .cpd-ghost:focus-visible, .cpd-link:focus-visible { outline: 3px solid var(--cpd-snow); outline-offset: 3px; }
.cpd-btn:disabled { opacity: .5; cursor: default; }
.cpd-btn.small { min-height: 44px; padding: 0 18px; font-size: 16px; }
.cpd-title .cpd-btn { animation: cpd-pulse 2.2s ease-in-out 1s infinite; }
.cpd-ghost { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 46px; padding: 0 20px; border-radius: 999px; font-weight: 700; font-size: 16px;
  background: color-mix(in oklab, var(--cpd-snow) 92%, transparent); color: var(--cpd-night); }
.cpd-link { all: unset; cursor: pointer; padding: 8px; font-weight: 600; color: var(--cpd-snow); text-decoration: underline; text-underline-offset: 3px; }
.cpd-small { margin: 0; font-size: 13px; color: var(--cpd-snow); opacity: .9; text-shadow: 0 1px 2px var(--cpd-night); max-width: 26em; }
.cpd-legend { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; font-size: 13px; font-weight: 700; }
.cpd-legend li { display: inline-flex; align-items: center; gap: 4px; padding: 3px 10px 3px 4px; border-radius: 999px; background: color-mix(in oklab, var(--cpd-snow) 90%, transparent); color: var(--cpd-night); }
.cpd-legend li.coal { background: var(--cpd-red); color: var(--cpd-snow); }
.cpd-legend small { font-weight: 600; opacity: .7; }
.cpd-keys { margin: 0; font-size: 12px; color: var(--cpd-snow); opacity: .8; }
.cpd-passed { margin: 0; padding: 10px 16px; border-radius: 16px; font-weight: 800; background: var(--cpd-snow); color: var(--cpd-red);
  box-shadow: 0 0 0 3px var(--cpd-red); animation: cpd-shake .6s .4s both; }
.cpd-pause { justify-content: center; background: color-mix(in oklab, var(--cpd-night) 55%, transparent); }
.cpd-pause h2, .cpd-camera h2 { margin: 0; font: 800 28px Parkinsans, system-ui, sans-serif; color: var(--cpd-snow); max-width: 14em; text-shadow: 0 2px 0 color-mix(in oklab, var(--cpd-night) 50%, transparent); }
.cpd-camera { justify-content: center; background: color-mix(in oklab, var(--cpd-night) 55%, transparent); }
.cpd-blocked-icon { font-size: 64px; line-height: 1; }
.cpd-preview { border-radius: 24px; background: color-mix(in oklab, var(--cpd-night) 40%, transparent); }
.cpd-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }

/* The end of a round: a card made for screenshots */
.cpd-over { justify-content: center; background: color-mix(in oklab, var(--cpd-night) 45%, transparent); gap: 12px; }
.cpd-reason { margin: 0; font: 800 28px Parkinsans, system-ui, sans-serif; color: var(--cpd-snow); animation: cpd-drop .6s both cubic-bezier(.3,1.6,.5,1); }
.cpd-card { width: min(100%, 360px); padding: 18px; border-radius: 24px; text-align: left; background: var(--cpd-light); color: var(--cpd-night);
  box-shadow: 0 0 0 6px var(--cpd-snow), 0 0 0 10px var(--cpd-red), 0 26px 50px -20px var(--cpd-night); animation: cpd-rise .6s .1s both cubic-bezier(.2,1.3,.4,1); }
.cpd-card-top { display: flex; gap: 14px; align-items: center; }
.cpd-card-top > div { display: grid; min-width: 0; }
.cpd-shot { width: 104px; height: 104px; flex: none; border-radius: 22px; object-fit: cover; background: color-mix(in oklab, var(--cpd-red) 80%, var(--cpd-night)); transform: rotate(-4deg); }
.cpd-shot-empty { display: grid; place-items: center; font-size: 56px; }
.cpd-label { font-size: 12px; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--cpd-red); }
.cpd-big { font: 800 56px/1 Parkinsans, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.cpd-name { font-weight: 700; font-size: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cpd-badge { justify-self: start; margin-top: 4px; padding: 2px 10px; border-radius: 999px; background: var(--cpd-gold); font-weight: 800; font-size: 13px; animation: cpd-pop .5s 1s both cubic-bezier(.3,1.8,.5,1); }
.cpd-stats { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.cpd-stats span { padding: 3px 10px; border-radius: 999px; background: color-mix(in oklab, var(--cpd-night) 8%, transparent); font-size: 13px; font-weight: 700; }
.cpd-dare { margin: 12px 0 0; padding-top: 10px; border-top: 2px dashed color-mix(in oklab, var(--cpd-red) 45%, transparent); font: 800 19px Parkinsans, system-ui, sans-serif; color: var(--cpd-red); }
.cpd-saved { margin: 0; font-weight: 700; color: var(--cpd-snow); text-shadow: 0 1px 3px var(--cpd-night); }
.cpd-ask { display: grid; gap: 8px; width: min(100%, 360px); padding: 12px; border-radius: 18px; background: var(--cpd-snow); color: var(--cpd-night); text-align: left; animation: cpd-rise .5s .5s both; }
.cpd-ask label { font-weight: 800; font-size: 16px; }
.cpd-ask > div { display: flex; gap: 8px; }
.cpd-ask input, .cpd-prizebox input { flex: 1; min-width: 0; min-height: 44px; padding: 0 12px; border-radius: 12px; font-size: 17px; outline: none;
  border: 2px solid color-mix(in oklab, var(--cpd-night) 20%, transparent); background: var(--cpd-snow); color: var(--cpd-night); }
.cpd-prizebox input { border-color: hsl(var(--border)); background: hsl(var(--background)); color: hsl(var(--foreground)); }
.cpd-ask input:focus, .cpd-prizebox input:focus { border-color: var(--cpd-gold); }
.cpd-help { padding: 8px 12px; border-radius: 12px; background: color-mix(in oklab, var(--cpd-night) 50%, transparent); }

/* The cup is over */
.cpd-final { justify-content: center; background: color-mix(in oklab, var(--cpd-night) 50%, transparent); }
.cpd-eyebrow { margin: 0; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--cpd-gold); }
.cpd-winner { margin: 0; font: 800 clamp(32px, 9vw, 46px)/1.05 Parkinsans, system-ui, sans-serif; color: var(--cpd-snow); animation: cpd-drop .8s both cubic-bezier(.3,1.6,.5,1); }
.cpd-winner-score { margin: 0; font-weight: 800; font-size: 20px; color: var(--cpd-gold); }
.cpd-prize { margin: 0; max-width: 22em; padding: 14px 18px; border-radius: 18px; background: var(--cpd-snow); color: var(--cpd-night); font-weight: 800; font-size: 18px;
  box-shadow: 0 0 0 4px var(--cpd-gold); animation: cpd-rise .6s .6s both; }
.cpd-kind { margin: 0; font-weight: 700; font-size: 18px; color: var(--cpd-snow); }
.cpd-confetti { position: absolute; inset: 0; pointer-events: none; overflow: hidden; }
.cpd-confetti i { position: absolute; top: -20px; width: 10px; height: 16px; border-radius: 3px; background: var(--cpd-gold); animation: cpd-fall 3s linear infinite; }
.cpd-confetti i:nth-child(3n) { background: var(--cpd-red); }
.cpd-confetti i:nth-child(3n+1) { background: var(--cpd-green); }

/* The cup's board */
.cpd-side { border-radius: 22px; padding: 18px; background: hsl(var(--card)); color: hsl(var(--card-foreground, var(--foreground))); border: 1px solid hsl(var(--border)); }
.cpd-side h2 { margin: 0; font: 800 21px Parkinsans, Figtree, system-ui, sans-serif; }
.cpd-side-clock { margin: 4px 0 12px; font-weight: 700; color: var(--cpd-red); }
.cpd-teaser { margin: 0 0 12px; padding: 8px 12px; border-radius: 12px; background: color-mix(in oklab, var(--cpd-gold) 22%, transparent); font-weight: 700; font-size: 14px; }
.cpd-board { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.cpd-board li { display: grid; grid-template-columns: 26px 1fr auto; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 14px; background: hsl(var(--muted)); }
.cpd-board li:first-child { background: color-mix(in oklab, var(--cpd-gold) 25%, hsl(var(--card))); }
.cpd-board li.me { box-shadow: inset 0 0 0 2px var(--cpd-red); }
.cpd-board li.won { animation: cpd-pop .6s cubic-bezier(.3,1.8,.5,1); }
.cpd-pos { font: 800 16px Parkinsans, system-ui, sans-serif; text-align: center; color: hsl(var(--muted-foreground)); }
.cpd-who { display: grid; min-width: 0; }
.cpd-who b { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cpd-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.cpd-pts { font: 800 18px Parkinsans, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.cpd-empty, .cpd-note { margin: 10px 0 0; font-size: 13px; color: hsl(var(--muted-foreground)); }
.cpd-prizebox { margin-top: 14px; padding: 10px 12px; border-radius: 14px; border: 2px dashed hsl(var(--border)); }
.cpd-prizebox summary { cursor: pointer; font-weight: 800; }
.cpd-prizebox form { display: grid; gap: 8px; margin-top: 8px; }
.cpd-prizebox .cpd-small { color: hsl(var(--muted-foreground)); text-shadow: none; }

@keyframes cpd-drop { from { opacity: 0; transform: translateY(-40px) scale(.6); } }
@keyframes cpd-rise { from { opacity: 0; transform: translateY(30px) scale(.94); } }
@keyframes cpd-pop { from { transform: scale(.4); } }
@keyframes cpd-blink { 50% { opacity: .55; } }
@keyframes cpd-shake { 0%, 100% { transform: none; } 20%, 60% { transform: rotate(-3deg); } 40%, 80% { transform: rotate(3deg); } }
@keyframes cpd-fall { to { transform: translateY(900px) rotate(540deg); } }
@keyframes cpd-pulse { 0%, 100% { transform: none; } 50% { transform: scale(1.04); } }
@media (prefers-reduced-motion: reduce) { .cpd *, .cpd *::before { animation: none !important; } }
@media (pointer: coarse) { .cpd-keys { display: none; } }
@media (max-height: 760px) {
  .cpd-title { gap: 10px; padding-top: 40px; padding-bottom: 110px; }
  .cpd-title h1 { font-size: 40px; }
  .cpd-tagline { font-size: 15px; }
  .cpd-btn { min-height: 48px; font-size: 18px; }
  .cpd-ghost { min-height: 42px; }
}

@media (max-width: 860px) {
  .cpd { grid-template-columns: minmax(0, 520px); }
}
@media (max-width: 520px) {
  .cpd { padding: 4px 6px 20px; gap: 14px; }
  .cpd-stage { height: max(560px, calc(100svh - 80px)); max-height: 820px; border-radius: 22px; }
}
`
