import * as React from 'react'
import * as kunobi from 'kunobi'
import { createEngine, LIVES, ROUND, type Engine, type Hud, type Result } from './engine'
import { item, KINDS, type Kind } from './items'
import { css, HATS, tokenCss, type Palette } from './palette'
import { closeAudio, setSound } from './sound'

/*
 * The menus around the game: pick and name an elf, play a round, then a challenge card to share and
 * the family leaderboard. The leaderboard is the `catch-the-presents-scores` LiveStore: one row per
 * player with their best score. A visitor of a shared link writes only their own row; where the store
 * cannot open (a preview), the page keeps this visit's games in memory.
 */

export const STORE = 'catch-the-presents-scores'

export interface Player {
  name: string | null
  hat: string | null
  best: number | null
  games: number | null
  at: string | null
}
export interface Scores {
  players: Record<string, Player>
}
interface StoreStatus {
  status: string
  canEdit?: boolean
  saved?: boolean
  actor?: { kind: string; id: string }
}

type Words = Record<string, any>
type Screen = 'title' | 'play' | 'over'

const K = kunobi as Record<string, any>
const useScores: (name: string) => Scores | undefined = typeof K.useStore === 'function' ? K.useStore : () => undefined
const useScoresStatus: (name: string) => StoreStatus | undefined =
  typeof K.useStoreStatus === 'function' ? K.useStoreStatus : () => ({ status: 'refused' })
const editScores = (change: (draft: Scores) => void): unknown => (typeof K.edit === 'function' ? K.edit(STORE, change) : undefined)

const SAVED_ELF = 'catch-the-presents:elf'
const MAX_NAME = 16

function loadElf(): { name: string; hat: string } | null {
  try {
    const v = JSON.parse(globalThis.localStorage?.getItem(SAVED_ELF) ?? 'null')
    return v && typeof v.name === 'string' && typeof v.hat === 'string' ? v : null
  } catch {
    return null
  }
}
function keepElf(name: string, hat: string) {
  try {
    globalThis.localStorage?.setItem(SAVED_ELF, JSON.stringify({ name, hat }))
  } catch {
    /* Private windows: the elf is simply not remembered. */
  }
}

/** A row id for a name typed on the host's own device, so cousins sharing a laptop each get a row. */
function idForName(name: string) {
  const slug = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (slug) return `elf-${slug}`
  let h = 5381
  for (const ch of name) h = (h * 33) ^ ch.codePointAt(0)!
  return `elf-${(h >>> 0).toString(36)}`
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** The theme colours the canvas uses, for the parts of the page drawn in HTML. */
function applyVars(el: HTMLElement, p: Palette) {
  el.style.setProperty('--ctp-snow', css(p.snow))
  el.style.setProperty('--ctp-ink', css(p.ink))
  el.style.setProperty('--ctp-skin', css(p.skin))
  el.style.setProperty('--ctp-sack', css(p.sack))
  el.style.setProperty('--ctp-coal', css(p.coal))
  el.style.setProperty('--ctp-sky', css(p.skyTop))
  el.style.setProperty('--ctp-sky-2', css(p.skyBottom))
}

function useCountUp(to: number, run: boolean) {
  const [v, setV] = React.useState(0)
  React.useEffect(() => {
    if (!run) return setV(0)
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 1300)
      setV(Math.round(to * (1 - Math.pow(1 - k, 4))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, run])
  return v
}

/* ---------- little pictures ---------- */

export function ElfFace({ hat, size = 40 }: { hat: string; size?: number }) {
  return (
    <svg className="ctp-face" width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M14 34 L2 22 L17 40 Z M50 34 L62 22 L47 40 Z" fill="var(--ctp-skin)" />
      <circle cx="32" cy="38" r="17" fill="var(--ctp-skin)" />
      <circle cx="23" cy="43" r="3.6" fill="hsl(var(--destructive))" opacity=".35" />
      <circle cx="41" cy="43" r="3.6" fill="hsl(var(--destructive))" opacity=".35" />
      <circle cx="26" cy="37" r="2.4" fill="var(--ctp-ink)" />
      <circle cx="38" cy="37" r="2.4" fill="var(--ctp-ink)" />
      <path d="M26 45 Q32 50 38 45" stroke="var(--ctp-ink)" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M13 29 Q20 4 44 8 Q58 10 58 24 Q48 17 51 29 Z" fill={tokenCss(hat)} />
      <rect x="12" y="25" width="40" height="7" rx="3.5" fill="var(--ctp-snow)" />
      <circle cx="57" cy="24" r="5" fill="var(--ctp-snow)" />
    </svg>
  )
}

function Gift({ size = 22, token = 'destructive' }: { size?: number; token?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="8" width="18" height="14" rx="2" fill={tokenCss(token)} />
      <rect x="10.5" y="8" width="3" height="14" fill="hsl(var(--warning))" />
      <rect x="3" y="13" width="18" height="3" fill="hsl(var(--warning))" />
      <ellipse cx="8.5" cy="6" rx="3.6" ry="2.2" transform="rotate(-25 8.5 6)" fill="hsl(var(--warning))" />
      <ellipse cx="15.5" cy="6" rx="3.6" ry="2.2" transform="rotate(25 15.5 6)" fill="hsl(var(--warning))" />
    </svg>
  )
}
/** A falling item drawn by its own `draw` from src/items.ts, sized like it is in the game. */
function ItemIcon({ kind, palette, index }: { kind: Kind; palette: Palette | null; index: number }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  const def = item(kind)
  const box = 34
  React.useEffect(() => {
    const cnv = ref.current
    const ctx = cnv?.getContext('2d')
    if (!cnv || !ctx || !palette) return
    const dpr = globalThis.devicePixelRatio || 1
    cnv.width = cnv.height = Math.round(box * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, box / 2 * dpr, box / 2 * dpr + 2 * dpr)
    const gifts = palette.gifts.length ? palette.gifts : [palette.red]
    def.draw(ctx, { r: 9 * def.size, rot: 0, color: gifts[index % gifts.length], ribbon: palette.gold, shape: [1, 0.9, 1.05, 0.95, 1, 0.88, 1.08, 0.94] }, palette, 0)
  }, [def, palette, index])
  return <canvas ref={ref} width={box} height={box} style={{ width: 24, height: 24 }} aria-hidden="true" />
}
function Star({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1.5 L15 8.8 L22.8 9.3 L16.8 14.3 L18.7 22 L12 17.8 L5.3 22 L7.2 14.3 L1.2 9.3 L9 8.8 Z" fill="hsl(var(--warning))" />
    </svg>
  )
}
function Heart({ full }: { full: boolean }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" className={full ? 'full' : 'empty'}>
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

/* ---------- the page ---------- */

export function Game({ w, locale }: { w: Words; locale: string }) {
  const stored = useScores(STORE)
  const status = useScoresStatus(STORE) ?? { status: 'refused' }
  const open = status.status === 'open' && !!stored?.players
  const canSave = open && !!status.canEdit
  const actor = open ? status.actor : undefined
  const fmt = React.useMemo(() => new Intl.NumberFormat(locale), [locale])

  const remembered = React.useMemo(loadElf, [])
  const [name, setName] = React.useState(remembered?.name ?? '')
  const [hat, setHat] = React.useState<string>(remembered?.hat && (HATS as readonly string[]).includes(remembered.hat) ? remembered.hat : HATS[0])
  const [screen, setScreen] = React.useState<Screen>('title')
  const [paused, setPaused] = React.useState(false)
  const [sound, setSoundOn] = React.useState(false)
  const [hud, setHud] = React.useState<Hud>({ score: 0, combo: 0, mult: 1, lives: LIVES, left: ROUND, power: null, powerLeft: 0 })
  const [result, setResult] = React.useState<Result | null>(null)
  const [record, setRecord] = React.useState<{ id: string; previous: number; saved: boolean } | null>(null)
  const [local, setLocal] = React.useState<Record<string, Player>>({})
  const [palette, setPalette] = React.useState<Palette | null>(null)
  const [copied, setCopied] = React.useState(false)

  const playerName = name.trim() || w.defaultName
  const myId = actor?.kind === 'visitor' && actor.id ? actor.id : idForName(playerName)

  // Saved scores: the store when it is open, else only this visit's games.
  const players = React.useMemo(() => (open ? stored!.players : local), [open, stored, local])
  const board = React.useMemo(
    () =>
      Object.entries(players)
        .filter(([, p]) => p && typeof p.best === 'number' && p.name)
        .map(([id, p]) => ({ id, name: p.name!, hat: p.hat ?? HATS[0], best: p.best!, games: p.games ?? 0 }))
        .sort((a, b) => b.best - a.best),
    [players],
  )

  const root = React.useRef<HTMLDivElement>(null)
  const host = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const engine = React.useRef<Engine | null>(null)
  const latest = React.useRef({ screen, paused, sound, playerName, hat, myId, canSave, players })
  latest.current = { screen, paused, sound, playerName, hat, myId, canSave, players }

  const engineWords = React.useMemo(
    () => ({ ready: w.ready, go: w.go, bigSack: w.bigSack, slowMo: w.slowMo, ouch: w.ouch, faster: w.faster }),
    [w],
  )

  const finish = React.useCallback((r: Result) => {
    const { playerName, hat, myId, canSave, players } = latest.current
    const prev = players[myId]
    const previous = prev?.best ?? 0
    const row: Player = {
      name: playerName,
      hat,
      best: Math.max(previous, r.score),
      games: (prev?.games ?? 0) + 1,
      at: today(),
    }
    setResult(r)
    setScreen('over')
    setPaused(false)
    setCopied(false)
    if (canSave) {
      Promise.resolve(editScores((d) => {
        if (!d.players) d.players = {}
        d.players[myId] = row
      }))
        .then((res: any) => setRecord({ id: myId, previous, saved: !res?.status || ['applied', 'unchanged', 'duplicate'].includes(res.status) }))
        .catch(() => setRecord({ id: myId, previous, saved: false }))
      setRecord({ id: myId, previous, saved: true })
    } else {
      setLocal((l) => ({ ...l, [myId]: row }))
      setRecord({ id: myId, previous, saved: false })
    }
  }, [])

  // The engine lives as long as the page.
  React.useEffect(() => {
    const e = createEngine({
      canvas: canvas.current!,
      host: host.current!,
      hat: latest.current.hat,
      words: engineWords,
      onHud: setHud,
      onEnd: (r) => finish(r),
    })
    engine.current = e
    applyVars(root.current!, e.palette)
    setPalette(e.palette)
    // Follow theme changes: Kunobi switches classes or styles on the document.
    const retheme = () => {
      e.retheme()
      applyVars(root.current!, e.palette)
      setPalette(e.palette)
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

  const play = React.useCallback(() => {
    const { playerName, hat } = latest.current
    keepElf(playerName === w.defaultName ? '' : playerName, hat)
    setResult(null)
    setRecord(null)
    setPaused(false)
    setScreen('play')
    engine.current?.play()
    host.current?.focus({ preventScroll: true })
  }, [w.defaultName])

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

  const pickHat = (h: string) => {
    setHat(h)
    engine.current?.setHat(h)
  }

  // Keys: arrows or A/D move; Space or Enter plays; P or Esc pauses; M is the sound.
  React.useEffect(() => {
    const dirOf = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      return k === 'ArrowLeft' || k === 'a' ? 'left' : k === 'ArrowRight' || k === 'd' ? 'right' : null
    }
    const down = (e: KeyboardEvent) => {
      const typing = !!(e.target as HTMLElement)?.closest?.('input, textarea, [contenteditable="true"]')
      const { screen } = latest.current
      if (typing) {
        if (e.key === 'Enter' && screen === 'title') {
          e.preventDefault()
          ;(e.target as HTMLElement).blur()
          play()
        }
        return
      }
      const dir = dirOf(e)
      if (dir && screen === 'play') {
        e.preventDefault()
        engine.current?.key(dir, true)
        return
      }
      const k = e.key.toLowerCase()
      if ((k === ' ' || k === 'enter') && screen !== 'play') {
        if ((e.target as HTMLElement)?.closest?.('button')) return
        e.preventDefault()
        play()
      } else if ((k === 'p' || k === 'escape') && screen === 'play') {
        e.preventDefault()
        togglePause()
      } else if (k === ' ' && screen === 'play' && latest.current.paused) {
        e.preventDefault()
        togglePause(false)
      } else if (k === 'm' && !e.repeat) toggleSound()
    }
    const up = (e: KeyboardEvent) => {
      const dir = dirOf(e)
      if (dir) engine.current?.key(dir, false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [play, togglePause, toggleSound])

  // A finger or the mouse leads the elf while playing.
  const lead = (e: React.PointerEvent) => {
    if (latest.current.screen !== 'play' || latest.current.paused) return
    if (e.pointerType !== 'mouse' && e.buttons === 0 && e.type === 'pointermove') return
    engine.current?.pointTo(e.clientX)
  }

  const shown = useCountUp(result?.score ?? 0, screen === 'over')
  const best = record ? Math.max(record.previous, result?.score ?? 0) : 0
  const isRecord = !!result && !!record && result.score > record.previous && result.score > 0
  const rank = record ? board.findIndex((r) => r.id === record.id) + 1 : 0

  const share = async () => {
    if (!result) return
    const text = w.shareText({ score: fmt.format(result.score), name: playerName })
    try {
      if (typeof navigator.share === 'function' && matchMedia('(pointer: coarse)').matches) await navigator.share({ text })
      else await navigator.clipboard.writeText(text)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  const secs = Math.ceil(hud.left)

  return (
    <div className="ctp" ref={root}>
      <style>{CSS}</style>
      <div
        className={`ctp-stage is-${screen}${paused ? ' is-paused' : ''}`}
        ref={host}
        tabIndex={-1}
        onPointerDown={lead}
        onPointerMove={lead}
        aria-label={w.title}
      >
        <canvas ref={canvas} className="ctp-canvas" />

        {screen === 'play' && (
          <div className="ctp-hud">
            <div className="ctp-score">
              <b>{fmt.format(hud.score)}</b>
              {hud.mult > 1 && <span key={hud.mult} className="ctp-mult">×{hud.mult}</span>}
              {hud.combo >= 3 && <span className="ctp-combo">{w.combo({ count: hud.combo })}</span>}
            </div>
            <div className={`ctp-time${secs <= 10 ? ' urgent' : ''}`} aria-label={w.secondsLeft({ count: secs })}>
              <i style={{ transform: `scaleX(${hud.left / ROUND})` }} />
              <span>{secs}</span>
            </div>
            <div className="ctp-right">
              <div className="ctp-hearts" aria-label={w.hearts({ count: hud.lives })}>
                {Array.from({ length: LIVES }, (_, i) => <Heart key={i} full={i < hud.lives} />)}
              </div>
              <button className="ctp-icon" onClick={() => togglePause()} aria-label={w.pause}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              </button>
            </div>
            {hud.power && (
              <div className="ctp-power">
                <Star size={18} />
                <span>{hud.power === 'big' ? w.bigSack : w.slowMo}</span>
                <i style={{ transform: `scaleX(${hud.powerLeft})` }} />
              </div>
            )}
          </div>
        )}

        {screen === 'play' && paused && (
          <div className="ctp-overlay ctp-pause">
            <h2>{w.paused}</h2>
            <button className="ctp-play" onClick={() => togglePause(false)}>{w.resume}</button>
            <button className="ctp-ghost" onClick={toMenu}>{w.menu}</button>
          </div>
        )}

        {screen === 'title' && (
          <div className="ctp-overlay ctp-title">
            <h1 aria-label={w.title}>
              {w.title.split(' ').map((word: string, wi: number, all: string[]) => (
                <span className="ctp-word" key={wi}>
                  {[...word].map((ch, ci) => (
                    <span key={ci} style={{ animationDelay: `${(all.slice(0, wi).join('').length + ci) * 0.06}s` }}>{ch}</span>
                  ))}
                </span>
              ))}
            </h1>
            <p className="ctp-tagline">{w.tagline}</p>
            <div className="ctp-card">
              <div className="ctp-elf-row">
                <ElfFace hat={hat} size={58} />
                <label className="ctp-name">
                  <span>{w.yourElf}</span>
                  <input value={name} maxLength={MAX_NAME} placeholder={w.defaultName} onChange={(e) => setName(e.target.value)} enterKeyHint="go" />
                </label>
              </div>
              <div className="ctp-hats" role="radiogroup" aria-label={w.hat}>
                {HATS.map((h, i) => (
                  <button
                    key={h}
                    role="radio"
                    aria-checked={hat === h}
                    aria-label={w.hatColour({ n: i + 1 })}
                    className={hat === h ? 'on' : ''}
                    style={{ background: tokenCss(h) }}
                    onClick={() => pickHat(h)}
                  />
                ))}
              </div>
              <button className="ctp-play" onClick={play}>
                {w.play}
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M7 4.5v15l12.5-7.5z" />
                </svg>
              </button>
            </div>
            <ul className="ctp-legend">
              {KINDS.map((kind, i) => {
                const def = item(kind)
                return (
                  <li key={kind}>
                    <ItemIcon kind={kind} palette={palette} index={i} /> {def.legend ? w[def.legend] : def.points}
                  </li>
                )
              })}
            </ul>
            <p className="ctp-keys">{w.how}</p>
          </div>
        )}

        {screen === 'over' && result && (
          <div className="ctp-overlay ctp-over">
            <p className="ctp-reason">{result.reason === 'coal' ? w.tooMuchCoal : w.timeUp}</p>
            <div className="ctp-challenge">
              <div className="ctp-ch-top">
                <ElfFace hat={hat} size={54} />
                <div>
                  <span className="ctp-ch-label">{w.beatMy}</span>
                  <strong className="ctp-ch-score">{fmt.format(shown)}</strong>
                  <span className="ctp-ch-name">{w.signed({ name: playerName })}</span>
                  {isRecord && <span className="ctp-badge">{w.newBest}</span>}
                </div>
              </div>
              <div className="ctp-ch-stats">
                <span><Gift size={16} /> {w.presents({ count: result.caught })}</span>
                <span>🔥 {w.bestCombo({ n: result.bestCombo })}</span>
                <span><Star size={16} /> {result.stars}</span>
              </div>
              <div className="ctp-ch-foot">{w.challengeFoot}</div>
            </div>
            <p className="ctp-saved">
              {record?.saved ? (rank > 0 ? w.rank({ n: rank, best: fmt.format(best) }) : w.saved) : w.notSaved}
            </p>
            <div className="ctp-actions">
              <button className="ctp-play" onClick={play}>{w.playAgain}</button>
              <button className="ctp-ghost" onClick={share}>{copied ? w.copied : w.share}</button>
              <button className="ctp-ghost" onClick={toMenu}>{w.changeElf}</button>
            </div>
          </div>
        )}

        <button className="ctp-icon ctp-sound" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? w.soundOn : w.soundOff} title={sound ? w.soundOn : w.soundOff}>
          <SoundIcon on={sound} />
        </button>
      </div>

      <aside className="ctp-side">
        <h2>
          <Gift size={22} /> {w.leaderboard}
        </h2>
        {board.length === 0 ? (
          <p className="ctp-empty">{w.empty}</p>
        ) : (
          <ol className="ctp-board">
            {board.slice(0, 10).map((r, i) => (
              <li key={r.id} className={r.id === myId ? 'me' : ''}>
                <span className="ctp-pos">{i + 1}</span>
                <ElfFace hat={r.hat} size={30} />
                <span className="ctp-who">
                  <b>{r.name}</b>
                  <small>{w.games({ count: r.games })}</small>
                </span>
                <span className="ctp-pts">{fmt.format(r.best)}</span>
              </li>
            ))}
          </ol>
        )}
        <p className="ctp-note">{canSave ? w.boardNote : w.notSaved}</p>
      </aside>
    </div>
  )
}

const CSS = `
.ctp {
  --xmas-red: hsl(var(--destructive));
  --xmas-green: hsl(var(--success));
  --xmas-gold: hsl(var(--warning));
  --xmas-ice: hsl(var(--info));
  --ctp-snow: hsl(var(--background));
  --ctp-ink: hsl(var(--foreground));
  --ctp-skin: color-mix(in oklab, var(--xmas-gold) 28%, var(--ctp-snow));
  --ctp-coal: var(--ctp-ink);
  --ctp-sky: color-mix(in oklab, var(--xmas-ice) 45%, var(--ctp-ink));
  --ctp-sky-2: color-mix(in oklab, var(--xmas-ice) 60%, var(--ctp-snow));
  width: 100%; box-sizing: border-box; padding: 8px 16px 28px;
  display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 20px; align-items: start;
  font-family: Figtree, system-ui, sans-serif; color: hsl(var(--foreground));
}
:where(.ctp) *, :where(.ctp) *::before, :where(.ctp) *::after { box-sizing: border-box; }
:where(.ctp button) { font: inherit; }
.ctp-stage {
  position: relative; height: min(80vh, 760px); min-height: 520px; border-radius: 26px; overflow: hidden;
  background: linear-gradient(var(--ctp-sky), var(--ctp-sky-2)); touch-action: none; user-select: none; -webkit-user-select: none; outline: none;
  box-shadow: 0 18px 50px -20px color-mix(in oklab, var(--ctp-sky) 70%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--ctp-snow) 12%, transparent);
}
.ctp-stage.is-play:not(.is-paused) { cursor: none; }
.ctp-canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }

/* HUD */
.ctp-hud { position: absolute; inset: 0; pointer-events: none; font-family: Fredoka, Figtree, system-ui, sans-serif; color: var(--ctp-snow); }
.ctp-score { position: absolute; left: 18px; top: 14px; display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; max-width: 46%; }
.ctp-score b { font-weight: 700; font-size: clamp(30px, 5vw, 46px); line-height: 1; text-shadow: 0 3px 0 color-mix(in oklab, var(--ctp-ink) 55%, transparent); font-variant-numeric: tabular-nums; }
.ctp-mult { font-weight: 700; font-size: 22px; padding: 2px 10px; border-radius: 999px; background: var(--xmas-gold); color: var(--ctp-ink); animation: ctp-pop .4s cubic-bezier(.3,1.8,.5,1); }
.ctp-combo { font-weight: 600; font-size: 15px; opacity: .9; }
.ctp-time { position: absolute; left: 50%; top: 18px; transform: translateX(-50%); width: min(34%, 260px); height: 16px; border-radius: 999px;
  background: color-mix(in oklab, var(--ctp-ink) 45%, transparent); overflow: hidden; }
.ctp-time i { position: absolute; inset: 0; transform-origin: left; background: linear-gradient(90deg, var(--xmas-green), var(--xmas-gold)); border-radius: inherit; transition: transform .1s linear; }
.ctp-time.urgent i { background: var(--xmas-red); animation: ctp-blink .5s steps(2) infinite; }
.ctp-time span { position: absolute; inset: 0; display: grid; place-items: center; font-size: 12px; font-weight: 700; color: var(--ctp-snow); text-shadow: 0 1px 2px var(--ctp-ink); }
.ctp-right { position: absolute; right: 64px; top: 12px; display: flex; align-items: center; gap: 10px; }
.ctp-hearts { display: flex; gap: 2px; }
.ctp-hearts svg { filter: drop-shadow(0 2px 0 color-mix(in oklab, var(--ctp-ink) 45%, transparent)); }
.ctp-hearts .full { fill: var(--xmas-red); }
.ctp-hearts .empty { fill: color-mix(in oklab, var(--ctp-snow) 25%, transparent); animation: ctp-pop .35s; }
.ctp-icon { all: unset; pointer-events: auto; cursor: pointer; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%;
  background: color-mix(in oklab, var(--ctp-ink) 40%, transparent); color: var(--ctp-snow); backdrop-filter: blur(6px); }
.ctp-icon:hover { background: color-mix(in oklab, var(--ctp-ink) 60%, transparent); }
.ctp-icon:focus-visible { outline: 3px solid var(--xmas-gold); outline-offset: 2px; }
.ctp-sound { position: absolute; right: 14px; top: 12px; z-index: 3; }
.ctp-power { position: absolute; left: 50%; top: 44px; transform: translateX(-50%); display: flex; align-items: center; gap: 6px; padding: 4px 12px 6px; border-radius: 999px;
  background: color-mix(in oklab, var(--xmas-gold) 85%, transparent); color: var(--ctp-ink); font-weight: 700; font-size: 14px; overflow: hidden; animation: ctp-pop .35s cubic-bezier(.3,1.8,.5,1); }
.ctp-power i { position: absolute; left: 0; bottom: 0; height: 3px; width: 100%; transform-origin: left; background: var(--ctp-ink); opacity: .5; }

/* Overlays */
.ctp-overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center; padding: clamp(18px, 4vh, 44px) 16px 16px; gap: 14px; text-align: center; }
.ctp-title h1 { margin: 6px 0 0; font-family: Fredoka, system-ui, sans-serif; font-weight: 700; font-size: clamp(40px, 7.4vw, 84px); line-height: .95; letter-spacing: -.01em;
  display: flex; flex-wrap: wrap; justify-content: center; gap: 0 .28em; color: var(--ctp-snow); filter: drop-shadow(0 5px 0 color-mix(in oklab, var(--xmas-red) 80%, var(--ctp-ink))); }
.ctp-word { display: inline-flex; white-space: nowrap; }
.ctp-word span { display: inline-block; animation: ctp-drop .8s cubic-bezier(.3,1.6,.5,1) both, ctp-bob 3.2s ease-in-out 1s infinite; }
.ctp-word:nth-child(2) span { color: var(--xmas-gold); }
.ctp-tagline { margin: 0; max-width: 30em; font-size: clamp(15px, 1.8vw, 18px); color: var(--ctp-snow); text-shadow: 0 1px 3px var(--ctp-ink); animation: ctp-fade .6s .6s both; }
.ctp-card { width: min(100%, 380px); padding: 16px; border-radius: 22px; display: grid; gap: 14px; animation: ctp-rise .6s .7s both cubic-bezier(.2,1.2,.4,1);
  background: color-mix(in oklab, hsl(var(--card)) 88%, transparent); color: hsl(var(--card-foreground, var(--foreground))); backdrop-filter: blur(10px);
  box-shadow: 0 20px 40px -18px color-mix(in oklab, var(--ctp-ink) 60%, transparent); border: 1px solid hsl(var(--border)); }
.ctp-elf-row { display: flex; align-items: center; gap: 12px; text-align: left; }
.ctp-face { flex: none; }
.ctp-name { flex: 1; display: grid; gap: 4px; min-width: 0; }
.ctp-name span { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em; color: hsl(var(--muted-foreground)); }
.ctp-name input { width: 100%; font: 600 18px Fredoka, Figtree, system-ui, sans-serif; padding: 9px 12px; border-radius: 12px; border: 1px solid hsl(var(--border));
  background: hsl(var(--background)); color: hsl(var(--foreground)); outline: none; }
.ctp-name input:focus { border-color: var(--xmas-gold); box-shadow: 0 0 0 3px color-mix(in oklab, var(--xmas-gold) 35%, transparent); }
.ctp-hats { display: flex; justify-content: space-between; gap: 8px; }
.ctp-hats button { all: unset; cursor: pointer; width: 38px; height: 38px; border-radius: 50%; box-shadow: inset 0 -4px 0 color-mix(in oklab, var(--ctp-ink) 25%, transparent);
  transition: transform .15s; position: relative; }
.ctp-hats button:hover { transform: translateY(-2px); }
.ctp-hats button.on { transform: scale(1.12); box-shadow: 0 0 0 3px hsl(var(--background)), 0 0 0 6px var(--xmas-gold); }
.ctp-hats button:focus-visible { outline: 3px solid var(--xmas-gold); outline-offset: 3px; }
.ctp-play { all: unset; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 30px; border-radius: 999px;
  font: 700 22px Fredoka, Figtree, system-ui, sans-serif; background: var(--xmas-red); color: hsl(var(--destructive-foreground, var(--background)));
  box-shadow: 0 6px 0 color-mix(in oklab, var(--xmas-red) 60%, var(--ctp-ink)), 0 14px 30px -8px color-mix(in oklab, var(--xmas-red) 70%, transparent);
  transition: transform .12s, box-shadow .12s; animation: ctp-pulse 2.2s ease-in-out 1.6s infinite; }
.ctp-play:hover { transform: translateY(-2px); }
.ctp-play:active { transform: translateY(4px); box-shadow: 0 2px 0 color-mix(in oklab, var(--xmas-red) 60%, var(--ctp-ink)); }
.ctp-play:focus-visible { outline: 3px solid var(--xmas-gold); outline-offset: 4px; }
.ctp-ghost { all: unset; cursor: pointer; padding: 11px 18px; border-radius: 999px; font-weight: 600; font-size: 15px;
  background: color-mix(in oklab, hsl(var(--card)) 85%, transparent); color: hsl(var(--foreground)); border: 1px solid hsl(var(--border)); }
.ctp-ghost:hover { background: hsl(var(--card)); }
.ctp-ghost:focus-visible { outline: 3px solid var(--xmas-gold); outline-offset: 2px; }
.ctp-legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; font-weight: 600; font-size: 14px;
  color: var(--ctp-snow); text-shadow: 0 1px 2px var(--ctp-ink); animation: ctp-fade .6s 1s both; }
.ctp-legend li { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px 3px 6px; border-radius: 999px; background: color-mix(in oklab, var(--ctp-ink) 35%, transparent); }
.ctp-keys { margin: 0; padding: 4px 12px; border-radius: 999px; font-size: 13px; color: var(--ctp-snow); background: color-mix(in oklab, var(--ctp-ink) 35%, transparent); text-shadow: 0 1px 2px var(--ctp-ink); }
.ctp-pause { justify-content: center; background: color-mix(in oklab, var(--ctp-ink) 45%, transparent); backdrop-filter: blur(4px); }
.ctp-pause h2 { margin: 0; font: 700 44px Fredoka, system-ui, sans-serif; color: var(--ctp-snow); }

/* The end: a challenge card made for screenshots */
.ctp-over { justify-content: center; background: color-mix(in oklab, var(--ctp-ink) 25%, transparent); }
.ctp-reason { margin: 0; font: 700 clamp(26px, 4vw, 38px) Fredoka, system-ui, sans-serif; color: var(--ctp-snow); text-shadow: 0 3px 0 color-mix(in oklab, var(--ctp-ink) 55%, transparent); animation: ctp-drop .6s both cubic-bezier(.3,1.6,.5,1); }
.ctp-challenge { position: relative; width: min(100%, 400px); padding: 22px 22px 16px; border-radius: 24px; text-align: left; overflow: hidden;
  background: hsl(var(--card)); color: hsl(var(--card-foreground, var(--foreground)));
  box-shadow: 0 0 0 7px var(--ctp-snow), 0 0 0 10px var(--xmas-red), 0 30px 60px -20px color-mix(in oklab, var(--ctp-ink) 70%, transparent);
  animation: ctp-rise .7s .1s both cubic-bezier(.2,1.3,.4,1); }
.ctp-challenge::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 10px;
  background: repeating-linear-gradient(-45deg, var(--xmas-red) 0 12px, var(--ctp-snow) 12px 24px, var(--xmas-green) 24px 36px, var(--ctp-snow) 36px 48px); }
.ctp-ch-top { display: flex; gap: 14px; align-items: center; }
.ctp-ch-top > div { display: grid; min-width: 0; }
.ctp-ch-label { font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: .12em; color: var(--xmas-red); }
.ctp-ch-score { font: 700 clamp(52px, 10vw, 68px) Fredoka, system-ui, sans-serif; line-height: 1; font-variant-numeric: tabular-nums; color: hsl(var(--foreground)); }
.ctp-ch-name { font: 600 20px Fredoka, Figtree, system-ui, sans-serif; color: hsl(var(--muted-foreground)); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ctp-ch-stats { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 14px; }
.ctp-ch-stats span { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px; background: hsl(var(--muted)); font-size: 13px; font-weight: 600; }
.ctp-ch-foot { margin-top: 12px; padding-top: 10px; border-top: 1px dashed hsl(var(--border)); font-size: 13px; color: hsl(var(--muted-foreground)); }
.ctp-badge { justify-self: start; margin-top: 6px; padding: 3px 12px; border-radius: 999px; background: var(--xmas-gold); color: var(--ctp-ink); font-weight: 700; font-size: 13px; animation: ctp-pop .5s 1.2s both cubic-bezier(.3,1.8,.5,1); }
.ctp-saved { margin: 0; font-weight: 600; color: var(--ctp-snow); text-shadow: 0 1px 3px var(--ctp-ink); max-width: 28em; }
.ctp-actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; }

/* Leaderboard */
.ctp-side { border-radius: 22px; padding: 18px; background: hsl(var(--card)); border: 1px solid hsl(var(--border)); }
.ctp-side h2 { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; font: 700 21px Fredoka, Figtree, system-ui, sans-serif; }
.ctp-board { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.ctp-board li { display: grid; grid-template-columns: 22px 30px 1fr auto; align-items: center; gap: 10px; padding: 7px 10px; border-radius: 14px; background: hsl(var(--muted)); }
.ctp-board li:first-child { background: color-mix(in oklab, var(--xmas-gold) 22%, hsl(var(--card))); }
.ctp-board li.me { box-shadow: inset 0 0 0 2px var(--xmas-red); }
.ctp-pos { font: 700 16px Fredoka, system-ui, sans-serif; text-align: center; color: hsl(var(--muted-foreground)); }
.ctp-who { display: grid; min-width: 0; }
.ctp-who b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ctp-who small { font-size: 12px; color: hsl(var(--muted-foreground)); }
.ctp-pts { font: 700 18px Fredoka, system-ui, sans-serif; font-variant-numeric: tabular-nums; }
.ctp-empty, .ctp-note { margin: 10px 0 0; font-size: 13px; color: hsl(var(--muted-foreground)); }

@keyframes ctp-drop { from { opacity: 0; transform: translateY(-40px) scale(.6); } }
@keyframes ctp-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes ctp-fade { from { opacity: 0; } }
@keyframes ctp-rise { from { opacity: 0; transform: translateY(30px) scale(.94); } }
@keyframes ctp-pop { from { transform: scale(.4); } }
@keyframes ctp-blink { 50% { opacity: .55; } }
@keyframes ctp-pulse { 0%, 100% { box-shadow: 0 6px 0 color-mix(in oklab, var(--xmas-red) 60%, var(--ctp-ink)), 0 0 0 0 color-mix(in oklab, var(--xmas-red) 50%, transparent); }
  60% { box-shadow: 0 6px 0 color-mix(in oklab, var(--xmas-red) 60%, var(--ctp-ink)), 0 0 0 14px color-mix(in oklab, var(--xmas-red) 0%, transparent); } }
@media (prefers-reduced-motion: reduce) { .ctp *, .ctp *::before { animation: none !important; } }

@media (max-width: 980px) {
  .ctp { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .ctp { padding: 4px 8px 20px; gap: 14px; }
  .ctp-stage { height: max(560px, calc(100svh - 120px)); max-height: 760px; border-radius: 20px; }
  .ctp-score { left: 12px; top: 12px; }
  .ctp-score b { font-size: 32px; }
  .ctp-combo { display: none; }
  .ctp-time { top: 62px; left: 12px; transform: none; width: calc(100% - 24px); height: 10px; }
  .ctp-time span { display: none; }
  .ctp-right { right: 60px; top: 14px; }
  .ctp-hearts svg { width: 20px; height: 20px; }
  .ctp-power { top: 80px; }
  .ctp-overlay { gap: 12px; padding-top: 24px; }
  .ctp-card { padding: 14px; gap: 12px; }
  .ctp-hats button { width: 34px; height: 34px; }
  .ctp-play { font-size: 20px; padding: 12px 26px; }
  .ctp-legend { font-size: 13px; }
  .ctp-keys { display: none; }
}
`
