import * as React from 'react'
import { CSS } from './styles'
import { Envelope, GoodFace, Icon, SantaFace, Sky, StarIcon, seeded } from './art'
import { buildReply, type Letter, type Reply, type Santa } from './reply'
import { bells, chime, closeAudio, stamp as stampSound } from './sound'

/*
 * Santa writes back, in four scenes: the title, the child's letter, the flight to the North Pole
 * and Santa's reply. Nothing leaves the page: the letter lives in this component's state, and the
 * reply is built from data/santa.json by src/reply.ts.
 */

type Words = Record<string, any>
type Step = 'title' | 'write' | 'send' | 'reply'

const MAX_WISHES = 5
const EMPTY: Letter = { name: '', age: null, goodness: 70, wishes: [''], message: '', drawing: null }

export function SantaLetter({ w, lang, santa, example }: { w: Words; lang: string; santa: Santa; example: Letter }) {
  const [step, setStep] = React.useState<Step>('title')
  const [letter, setLetter] = React.useState<Letter>(EMPTY)
  const [sound, setSound] = React.useState(false)
  const rootRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => () => closeAudio(), [])

  const go = (next: Step) => {
    setStep(next)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="sl" ref={rootRef} data-step={step}>
      <style>{CSS}</style>
      <Sky sleigh={step === 'title' || step === 'send'} snow={step === 'write' ? 0.5 : 1} />
      {step === 'title' && (
        <Title w={w.title} onStart={() => { setLetter(EMPTY); go('write') }} onExample={() => { setLetter(example); go('send') }} sound={sound} setSound={setSound} ws={w.sound} />
      )}
      {step === 'write' && (
        <Write w={w.write} letter={letter} setLetter={setLetter} onBack={() => go('title')} onSend={() => go('send')} sound={sound} setSound={setSound} ws={w.sound} />
      )}
      {step === 'send' && <Sending w={w.send} sound={sound} onDone={() => go('reply')} />}
      {step === 'reply' && (
        <ReplyScene w={w.reply} lang={lang} letter={letter} santa={santa} sound={sound} setSound={setSound} ws={w.sound} rootRef={rootRef} onNew={() => { setLetter(EMPTY); go('write') }} />
      )}
    </div>
  )
}

function SoundToggle({ on, set, w }: { on: boolean; set: (v: boolean) => void; w: Words }) {
  return (
    <button type="button" className="sl-icon" aria-pressed={on} onClick={() => { const next = !on; set(next); if (next) chime(2) }} title={on ? w.on : w.off}>
      {on ? Icon.soundOn : Icon.soundOff}
      <span className="sr">{on ? w.on : w.off}</span>
    </button>
  )
}

// ── Title ──────────────────────────────────────────────────────────────────────

function Title({ w, onStart, onExample, sound, setSound, ws }: { w: Words; onStart: () => void; onExample: () => void; sound: boolean; setSound: (v: boolean) => void; ws: Words }) {
  return (
    <section className="sl-scene sl-title">
      <div className="sl-top"><span /><SoundToggle on={sound} set={setSound} w={ws} /></div>
      <div className="sl-hero">
        <p className="sl-eyebrow">{Icon.letter}{w.eyebrow}</p>
        <h1 className="sl-h1">{w.h1a}<em>{w.h1b}</em></h1>
        <p className="sl-lede">{w.lede}</p>
        <div className="sl-actions">
          <button type="button" className="sl-btn festive" onClick={onStart}>{Icon.letter}{w.start}</button>
          <button type="button" className="sl-btn ghost" onClick={onExample}>{w.example}</button>
        </div>
      </div>
    </section>
  )
}

// ── The child's letter ─────────────────────────────────────────────────────────

function Write({ w, letter, setLetter, onBack, onSend, sound, setSound, ws }: { w: Words; letter: Letter; setLetter: React.Dispatch<React.SetStateAction<Letter>>; onBack: () => void; onSend: () => void; sound: boolean; setSound: (v: boolean) => void; ws: Words }) {
  const [drawing, setDrawing] = React.useState(Boolean(letter.drawing))
  const padRef = React.useRef<HTMLCanvasElement>(null)
  const drewRef = React.useRef(false)
  const set = <K extends keyof Letter>(key: K, value: Letter[K]) => setLetter((l) => ({ ...l, [key]: value }))
  const wishes = letter.wishes.length ? letter.wishes : ['']
  const ready = letter.name.trim() !== '' && wishes.some((x) => x.trim() !== '')
  const level = Math.min(4, Math.floor(letter.goodness / 20.0001))

  const send = () => {
    if (!ready) return
    const pad = padRef.current
    const picture = drawing && drewRef.current && pad ? pad.toDataURL('image/png') : null
    setLetter((l) => ({ ...l, wishes: l.wishes.filter((x) => x.trim()), drawing: picture }))
    if (sound) bells()
    onSend()
  }

  return (
    <section className="sl-scene sl-write">
      <div className="sl-top">
        <button type="button" className="sl-icon" onClick={onBack}>{Icon.back}{w.back}</button>
        <SoundToggle on={sound} set={setSound} w={ws} />
      </div>
      <div className="sl-frame">
        <div className="sl-paper">
          <h2 className="sl-dear">{w.dear}</h2>
          <p className="sl-line">
            {w.name1}{' '}
            <input className="sl-field name" value={letter.name} maxLength={24} placeholder={w.namePh} aria-label={w.namePh} autoComplete="off" onChange={(e) => set('name', e.target.value)} />{' '}
            {w.name2}{' '}
            <input className="sl-field age" type="text" inputMode="numeric" maxLength={2} value={letter.age ?? ''} placeholder={w.agePh} aria-label={w.ageLabel}
              onChange={(e) => { const n = parseInt(e.target.value, 10); set('age', Number.isFinite(n) ? Math.max(1, Math.min(17, n)) : null) }} />{' '}
            {w.name3}
          </p>

          <p className="sl-line">{w.goodQ}</p>
          <div className="sl-good">
            <input className="sl-range" type="range" min={0} max={100} value={letter.goodness} aria-label={w.goodQ} aria-valuetext={w.good[level]} onChange={(e) => set('goodness', Number(e.target.value))} />
            <GoodFace value={letter.goodness} />
            <span className="sl-good-label" aria-live="polite">{w.good[level]}</span>
          </div>

          <p className="sl-line">{w.wishesQ}</p>
          <ol className="sl-wishes">
            {wishes.map((wish, i) => (
              <li key={i} className="sl-wish">
                <span className="n">{i + 1}</span>
                <input className="sl-field" value={wish} maxLength={60} placeholder={w.wishPh({ n: i + 1 })} aria-label={w.wishPh({ n: i + 1 })} autoComplete="off"
                  onChange={(e) => set('wishes', wishes.map((x, j) => (j === i ? e.target.value : x)))}
                  onKeyDown={(e) => { if (e.key === 'Enter' && wishes.length < MAX_WISHES) { e.preventDefault(); set('wishes', [...wishes, '']) } }} />
                {wishes.length > 1 && (
                  <button type="button" className="sl-x" aria-label={w.removeWish} title={w.removeWish} onClick={() => set('wishes', wishes.filter((_, j) => j !== i))}>{Icon.x}</button>
                )}
              </li>
            ))}
          </ol>
          {wishes.length < MAX_WISHES && <button type="button" className="sl-add" onClick={() => set('wishes', [...wishes, ''])}>{w.addWish}</button>}

          <p className="sl-line">{w.noteQ}</p>
          <textarea className="sl-note" rows={3} maxLength={240} value={letter.message} placeholder={w.notePh} aria-label={w.noteQ} onChange={(e) => set('message', e.target.value)} />

          {drawing ? (
            <>
              <p className="sl-line">{w.drawQ}</p>
              <DrawingPad w={w} canvasRef={padRef} onDraw={() => { drewRef.current = true }} onClear={() => { drewRef.current = false }} />
            </>
          ) : (
            <button type="button" className="sl-add" style={{ marginLeft: 0 }} onClick={() => setDrawing(true)}>{w.addDrawing}</button>
          )}

          <p className="sl-sign">{w.love({ name: letter.name.trim() || '…' })}</p>
        </div>
      </div>
      <div className="sl-send">
        <button type="button" className="sl-btn festive" aria-disabled={!ready} onClick={send}>{Icon.send}{w.send}</button>
        <span className="sl-hint">{ready ? '' : w.needs}</span>
      </div>
    </section>
  )
}

const INKS = ['--xmas-red', '--xmas-green', '--xmas-gold', '--xmas-blue', '--xmas-dark']

function DrawingPad({ w, canvasRef, onDraw, onClear }: { w: Words; canvasRef: React.RefObject<HTMLCanvasElement | null>; onDraw: () => void; onClear: () => void }) {
  const [ink, setInk] = React.useState(0)
  const swatches = React.useRef<(HTMLButtonElement | null)[]>([])
  const last = React.useRef<{ x: number; y: number } | null>(null)

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height }
  }
  const stroke = (from: { x: number; y: number }, to: { x: number; y: number }) => {
    const ctx = canvasRef.current?.getContext('2d')
    const swatch = swatches.current[ink]
    if (!ctx || !swatch) return
    ctx.strokeStyle = getComputedStyle(swatch).backgroundColor
    ctx.lineWidth = 9
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(to.x, to.y)
    ctx.stroke()
    onDraw()
  }

  return (
    <div className="sl-pad">
      <canvas ref={canvasRef} width={640} height={360} aria-label={w.drawQ}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); last.current = p; stroke(p, { x: p.x + 0.1, y: p.y }) }}
        onPointerMove={(e) => { if (!last.current) return; const p = point(e); stroke(last.current, p); last.current = p }}
        onPointerUp={() => { last.current = null }}
        onPointerCancel={() => { last.current = null }} />
      <div className="sl-pad-tools">
        {INKS.map((v, i) => (
          <button key={v} type="button" ref={(el) => { swatches.current[i] = el }} className="sl-swatch" style={{ ['--c' as string]: `var(${v})` }} aria-pressed={ink === i} aria-label={w.colors[i]} title={w.colors[i]} onClick={() => setInk(i)} />
        ))}
        <button type="button" className="sl-clear" onClick={() => { const c = canvasRef.current; c?.getContext('2d')?.clearRect(0, 0, c.width, c.height); onClear() }}>{w.clear}</button>
      </div>
    </div>
  )
}

// ── Sending: the letter folds, becomes an envelope and flies off ───────────────

const SEND_LENGTH = 6.6

function Sending({ w, sound, onDone }: { w: Words; sound: boolean; onDone: () => void }) {
  React.useEffect(() => {
    const done = setTimeout(onDone, SEND_LENGTH * 1000)
    const ring = sound ? setTimeout(() => bells(8), 2200) : undefined
    return () => { clearTimeout(done); clearTimeout(ring) }
  }, [onDone, sound])
  const sparks = React.useMemo(() => {
    const r = seeded(3)
    return Array.from({ length: 14 }, (_, i) => {
      const k = i / 13
      return { left: 42 + k * 44 + (r() - 0.5) * 6, top: 48 - k * 40 - Math.sin(k * Math.PI) * 6 + (r() - 0.5) * 5, d: 2.5 + k * 2.1 }
    })
  }, [])
  const scribbles = [18, 30, 42, 54, 66, 78]
  return (
    <section className="sl-scene sl-sending">
      <div className="sl-top"><span /><button type="button" className="sl-icon" onClick={onDone}>{w.skip}</button></div>
      <div className="sl-flight">
        <div className="sl-fold" aria-hidden="true">
          {(['p1', 'p2', 'p3'] as const).map((p) => (
            <div key={p} className={`part ${p}`}>
              {scribbles.slice(0, 2).map((t, i) => <span key={t} className="scrib" style={{ top: `${30 + i * 30}%`, width: `${40 + ((t * 7) % 36)}%` }} />)}
            </div>
          ))}
        </div>
        <div className="sl-env"><Envelope /></div>
        <div className="sl-trail" aria-hidden="true">
          {sparks.map((s, i) => <i key={i} style={{ left: `${s.left}%`, top: `${s.top}%`, ['--d' as string]: `${s.d}s` }} />)}
        </div>
        <p className="sl-caption" aria-live="polite">
          <span style={{ ['--d' as string]: '0.2s', ['--len' as string]: '1.9s' }}>{w.fold}</span>
          <span style={{ ['--d' as string]: '2.2s', ['--len' as string]: '2.3s' }}>{w.fly}</span>
          <span className="last sl-dots" style={{ ['--d' as string]: '4.6s' }}>{w.read}</span>
        </p>
      </div>
    </section>
  )
}

// ── Santa's reply ──────────────────────────────────────────────────────────────

/** How long a line takes to write, from its length. */
const lengthOf = (text: string) => Math.max(0.8, Math.min(2.2, text.length / 42))

interface Beat { key: string; at: number; len: number }

/** When each part of the reply appears: one after another, about 20 seconds in all. */
function schedule(reply: Reply, hasDrawing: boolean) {
  const beats: Record<string, Beat> = {}
  let t = 2.7
  const add = (key: string, text: string, pause = 0.45) => {
    const len = lengthOf(text)
    beats[key] = { key, at: t, len }
    t += len + pause
  }
  beats.head = { key: 'head', at: 2.3, len: 0.6 }
  add('greeting', reply.greeting)
  add('opening', reply.opening)
  if (reply.age) add('age', reply.age)
  add('goodness', reply.goodness)
  add('wishIntro', reply.wishIntro, 0.3)
  reply.wishes.forEach((wish, i) => {
    beats[`wish${i}`] = { key: `wish${i}`, at: t, len: 0.9 }
    t += 0.95
  })
  t += 0.3
  add('closing', reply.closing, 0.3)
  add('signoff', reply.signoff, 0.2)
  add('signature', reply.signature, 0.4)
  beats.stamp = { key: 'stamp', at: t, len: 0.5 }
  t += 1.3
  if (hasDrawing) beats.drawing = { key: 'drawing', at: t - 0.4, len: 0.8 }
  add('ps', reply.ps, 0.6)
  beats.after = { key: 'after', at: t, len: 0.8 }
  return beats
}

const timing = (b: Beat | undefined) => (b ? { ['--d' as string]: `${b.at}s`, ['--len' as string]: `${b.len}s` } : undefined)

function plainText(reply: Reply, name: string, w: Words) {
  return [
    reply.greeting, '', reply.opening, reply.age, reply.goodness, '', reply.wishIntro,
    ...reply.wishes.map((x) => `★ ${x}`), '', reply.closing, '', reply.signoff, reply.signature, '',
    reply.ps, '', `${w.stampLine({ name })}`,
  ].filter((x) => x !== null).join('\n')
}

function ReplyScene({ w, lang, letter, santa, sound, setSound, ws, rootRef, onNew }: {
  w: Words; lang: string; letter: Letter; santa: Santa; sound: boolean; setSound: (v: boolean) => void; ws: Words
  rootRef: React.RefObject<HTMLDivElement | null>; onNew: () => void
}) {
  const reply = React.useMemo(() => buildReply(letter, santa), [letter, santa])
  const beats = React.useMemo(() => schedule(reply, Boolean(letter.drawing)), [reply, letter.drawing])
  const [run, setRun] = React.useState(0)
  const [instant, setInstant] = React.useState(false)
  const [toast, setToast] = React.useState<string | null>(null)
  const [manual, setManual] = React.useState<string | null>(null)
  const [panel, setPanel] = React.useState<'share' | 'video' | null>(null)
  const name = letter.name.trim()
  const year = new Date().getFullYear()

  // Follow the writing down the page, and play the chimes, while the reply is being written.
  React.useEffect(() => {
    const root = rootRef.current
    root?.classList.toggle('instant', instant)
    if (instant) return
    const timers: ReturnType<typeof setTimeout>[] = []
    let step = 0
    for (const beat of Object.values(beats)) {
      timers.push(setTimeout(() => {
        const el = root?.querySelector<HTMLElement>(`[data-beat="${beat.key}"]`)
        if (el && root) {
          const bottom = el.getBoundingClientRect().bottom
          const view = window.innerHeight
          if (bottom > view - 40) window.scrollBy({ top: bottom - view + 120, behavior: 'smooth' })
        }
        if (!sound) return
        if (beat.key === 'stamp') stampSound()
        else if (beat.key !== 'after') chime(step++)
      }, (beat.at + beat.len * 0.4) * 1000))
    }
    return () => timers.forEach(clearTimeout)
  }, [beats, run, instant, sound, rootRef])
  React.useEffect(() => () => rootRef.current?.classList.remove('instant'), [rootRef])
  React.useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2600)
    return () => clearTimeout(t)
  }, [toast])

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setToast(done)
      setManual(null)
    } catch {
      setManual(text)
    }
  }
  const replay = () => {
    setInstant(false)
    setPanel(null)
    setRun((n) => n + 1)
    window.scrollTo({ top: 0 })
  }
  const film = { lang, name, year, ...reply }

  const confetti = React.useMemo(() => {
    const r = seeded(name.length + 5)
    const colors = ['--xmas-red', '--xmas-green', '--xmas-gold', '--xmas-snow']
    return Array.from({ length: 26 }, (_, i) => {
      const a = r() * Math.PI * 2
      const d = 70 + r() * 120
      return { c: `var(${colors[i % colors.length]})`, x: `${Math.cos(a) * d}px`, y: `${Math.sin(a) * d - 30}px`, r: `${r() * 720 - 360}deg` }
    })
  }, [name])

  const stampAt = beats.stamp.at
  return (
    <section className="sl-scene sl-replying" key={run}>
      <div className="sl-top">
        <button type="button" className="sl-icon" onClick={onNew}>{Icon.back}{w.again}</button>
        <div style={{ display: 'flex', gap: 8 }}>
          {!instant && <button type="button" className="sl-icon" onClick={() => setInstant(true)}>{w.skip}</button>}
          <SoundToggle on={sound} set={setSound} w={ws} />
        </div>
      </div>
      <div className="sl-stage">
        <div className="sl-reply-wrap">
          <div className="sl-arrive" aria-hidden="true"><Envelope /></div>
          <div className="sl-frame sl-reply">
            <div className="sl-paper sl-shake" style={{ ['--d' as string]: `${stampAt + 0.35}s` }}>
              <div className="sl-reply-head sl-pop" data-beat="head" style={timing(beats.head)}>
                <SantaFace />
                <div>
                  <div className="sl-place">{reply.place} {year}</div>
                  <div className="sl-from">{w.from}</div>
                </div>
              </div>
              <p className="sl-say greet sl-in" data-beat="greeting" style={timing(beats.greeting)}>{reply.greeting}</p>
              <p className="sl-say sl-in" data-beat="opening" style={timing(beats.opening)}>{reply.opening}</p>
              {reply.age && <p className="sl-say sl-in" data-beat="age" style={timing(beats.age)}>{reply.age}</p>}
              <p className="sl-say gap sl-in" data-beat="goodness" style={timing(beats.goodness)}>{reply.goodness}</p>
              <p className="sl-say gap sl-in" data-beat="wishIntro" style={timing(beats.wishIntro)}>{reply.wishIntro}</p>
              <ul className="sl-wl">
                {reply.wishes.map((line, i) => (
                  <li key={i} className="sl-in" data-beat={`wish${i}`} style={timing(beats[`wish${i}`])}>
                    <StarIcon />
                    {line}
                  </li>
                ))}
              </ul>
              <p className="sl-say gap sl-in" data-beat="closing" style={timing(beats.closing)}>{reply.closing}</p>
              <div className="sl-sigrow" id="santa-signature">
                <div>
                  <p className="sl-say gap sl-in" data-beat="signoff" style={timing(beats.signoff)}>{reply.signoff}</p>
                  <div className="sl-sig sl-in" data-beat="signature" style={timing(beats.signature)}>{reply.signature}</div>
                </div>
                <div className="sl-stamp-wrap">
                  <div className="sl-stamp" data-beat="stamp" style={{ ['--d' as string]: `${stampAt}s` }} role="img" aria-label={w.stampLine({ name })}>
                    <div className="in">
                      <span className="yr">★ {year} ★</span>
                      <span className="big">{w.stamp}</span>
                      <span className="check">✓</span>
                      <span className="who">{name}</span>
                    </div>
                  </div>
                  <div className="sl-burst" aria-hidden="true">
                    {confetti.map((c, i) => <i key={i} style={{ ['--c' as string]: c.c, ['--x' as string]: c.x, ['--y' as string]: c.y, ['--r' as string]: c.r, ['--d' as string]: `${stampAt + 0.3}s` }} />)}
                  </div>
                </div>
              </div>
              {letter.drawing && (
                <figure className="sl-polaroid sl-pin" data-beat="drawing" style={timing(beats.drawing)}>
                  <img src={letter.drawing} alt={w.drawingAlt({ name })} />
                </figure>
              )}
              <p className="sl-say sl-ps sl-in" data-beat="ps" style={timing(beats.ps)}>{reply.ps}</p>
            </div>
          </div>
        </div>

        <div className="sl-after" id="santa-after" data-beat="after" style={{ ['--d' as string]: `${beats.after.at}s` }}>
          <div className="row">
            <button type="button" className="sl-btn festive" onClick={() => setPanel(panel === 'share' ? null : 'share')} aria-expanded={panel === 'share'}>{Icon.letter}{w.share}</button>
            <button type="button" className="sl-btn ghost" onClick={replay}>{Icon.replay}{w.replay}</button>
            <button type="button" className="sl-btn ghost" onClick={() => setPanel(panel === 'video' ? null : 'video')} aria-expanded={panel === 'video'}>{Icon.video}{w.video}</button>
          </div>
          {panel === 'share' && (
            <div className="sl-howto">
              <h3>{w.shareTitle}</h3>
              <ol>{w.shareSteps.map((s: string) => <li key={s}>{s}</li>)}</ol>
              <div className="row" style={{ marginTop: 12, justifyContent: 'flex-start' }}>
                <button type="button" className="sl-btn ghost" onClick={() => copy(plainText(reply, name, w), w.copied)}>{Icon.copy}{w.copy}</button>
              </div>
            </div>
          )}
          {panel === 'video' && (
            <div className="sl-howto">
              <h3>{w.videoTitle}</h3>
              <ol>{w.videoSteps.map((s: string) => <li key={s}>{s}</li>)}</ol>
              <div className="row" style={{ marginTop: 12, justifyContent: 'flex-start' }}>
                <button type="button" className="sl-btn ghost" onClick={() => copy(`${w.videoPrompt({ name })}\n\n${JSON.stringify(film, null, 2)}`, w.copiedVideo)}>{Icon.copy}{w.videoCopy}</button>
              </div>
            </div>
          )}
          {manual && <textarea className="sl-note" readOnly value={manual} rows={6} aria-label={w.copy} onFocus={(e) => e.currentTarget.select()} style={{ color: 'var(--xmas-snow)', background: 'color-mix(in oklab, var(--xmas-snow) 8%, transparent)', borderRadius: 12, padding: 12, lineHeight: 1.45, fontSize: 15, fontFamily: 'var(--ui)' }} />}
          <p className="loop">{w.loop}</p>
          <button type="button" className="sl-btn gold" onClick={onNew}>{Icon.letter}{w.writeOwn}</button>
        </div>
      </div>
      {toast && <div className="sl-toast" role="status">{toast}</div>}
    </section>
  )
}
