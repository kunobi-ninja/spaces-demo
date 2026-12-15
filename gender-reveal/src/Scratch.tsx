import * as React from 'react'
import type { Team } from './party'

/*
 * The scratch card. Before the reveal it is a locked card ("Shhh…"). Once the parents reveal, the
 * answer sits under a printed foil on a canvas that the guest rubs away with a finger or mouse;
 * "Reveal it for me" scratches it automatically for anyone who cannot or would rather not rub.
 * When enough is uncovered the foil falls away and `onDone` fires (the confetti and the winners).
 */

type W = Record<string, any>

const CLEAR_AT = 0.5

export function ScratchCard({ team, w, reduced, done, onDone }: { team: Team; w: W; reduced: boolean; done: boolean; onDone: () => void }) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const drawing = React.useRef(false)
  const last = React.useRef<{ x: number; y: number } | null>(null)
  const strokes = React.useRef(0)
  const finished = React.useRef(done)
  const [auto, setAuto] = React.useState(false)

  const finish = React.useCallback(() => {
    if (finished.current) return
    finished.current = true
    onDone()
  }, [onDone])

  // Paint the foil: sun-yellow stock, an ink halftone, question marks and "Scratch here".
  React.useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || done) return
    const paint = () => {
      const box = canvas.getBoundingClientRect()
      if (!box.width) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      canvas.width = Math.round(box.width * dpr)
      canvas.height = Math.round(box.height * dpr)
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const css = getComputedStyle(canvas)
      const sun = css.getPropertyValue('--gr-sun').trim() || 'gold'
      const ink = css.getPropertyValue('--gr-ink').trim() || 'navy'
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = sun
      ctx.fillRect(0, 0, box.width, box.height)
      ctx.fillStyle = ink
      ctx.globalAlpha = 0.22
      for (let y = 0; y < box.height + 10; y += 8) {
        for (let x = (y / 8) % 2 ? 4 : 0; x < box.width + 10; x += 8) {
          const r = 0.6 + 1.6 * (0.5 + 0.5 * Math.sin(x / 40 + y / 55))
          ctx.beginPath()
          ctx.arc(x, y, r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 0.16
      ctx.font = `64px 'Bagel Fat One', system-ui`
      ctx.textAlign = 'center'
      for (let i = 0; i < 7; i++) ctx.fillText('?', ((i * 71) % box.width) + 20, 60 + ((i * 113) % Math.max(60, box.height - 40)))
      ctx.globalAlpha = 1
      ctx.font = `28px 'Bagel Fat One', system-ui`
      ctx.fillText(w.scratchHere, box.width / 2, box.height / 2 + 10)
      ctx.font = `500 14px 'DM Sans', system-ui`
      ctx.fillText(w.scratchHint, box.width / 2, box.height / 2 + 36)
    }
    paint()
    // Fonts may arrive after the first paint: repaint once they have, while nothing is scratched yet.
    void document.fonts?.ready.then(() => { if (!strokes.current) paint() })
  }, [done, w.scratchHere, w.scratchHint])

  const progress = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return 0
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
    let clear = 0
    let seen = 0
    for (let i = 3; i < data.length; i += 4 * 24) {
      seen++
      if (data[i] < 40) clear++
    }
    return seen ? clear / seen : 0
  }

  const scratch = (x: number, y: number) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.globalCompositeOperation = 'destination-out'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = 42
    ctx.beginPath()
    const from = last.current ?? { x: x - 0.1, y }
    ctx.moveTo(from.x, from.y)
    ctx.lineTo(x, y)
    ctx.stroke()
    last.current = { x, y }
    strokes.current++
    if (strokes.current % 10 === 0 && progress() >= CLEAR_AT) finish()
  }

  const at = (e: React.PointerEvent) => {
    const box = canvasRef.current!.getBoundingClientRect()
    return { x: e.clientX - box.left, y: e.clientY - box.top }
  }

  // "Reveal it for me": zig-zag strokes across the card, then the foil falls away.
  const revealForMe = () => {
    if (finished.current || auto) return
    if (reduced) return finish()
    setAuto(true)
    const canvas = canvasRef.current
    const box = canvas?.getBoundingClientRect()
    if (!canvas || !box) return finish()
    const rows = 6
    const length = 1100
    const t0 = performance.now()
    last.current = null
    // Timed steps rather than animation frames, so it also finishes in a tab the browser throttles.
    const step = () => {
      const t = performance.now()
      const k = Math.min(1, (t - t0) / length)
      const row = Math.min(rows - 1, Math.floor(k * rows))
      const along = (k * rows) % 1
      const y = ((row + 0.5) / rows) * box.height
      const x = row % 2 ? (1 - along) * box.width : along * box.width
      if (along < 0.04) last.current = null
      scratch(x, y)
      if (k < 1 && !finished.current) setTimeout(step, 16)
      else finish()
    }
    setTimeout(step, 16)
  }

  return (
    <div className={`gr-scratch ${done ? 'is-done' : ''}`}>
      <div className="gr-scratch-answer" aria-hidden={!done}>
        <span className="gr-scratch-its">{w.itsA}</span>
        <span className="gr-scratch-emoji" aria-hidden="true">{team.emoji}</span>
        <strong className="gr-scratch-label">{w.answerIs({ label: team.label })}</strong>
      </div>
      {!done && (
        <canvas
          ref={canvasRef}
          className="gr-scratch-foil"
          role="img"
          aria-label={w.scratchLabel}
          onPointerDown={(e) => { drawing.current = true; last.current = null; (e.target as Element).setPointerCapture?.(e.pointerId); const p = at(e); scratch(p.x, p.y) }}
          onPointerMove={(e) => { if (drawing.current) { const p = at(e); scratch(p.x, p.y) } }}
          onPointerUp={() => { drawing.current = false; last.current = null; if (progress() >= CLEAR_AT) finish() }}
          onPointerCancel={() => { drawing.current = false; last.current = null }}
        />
      )}
      {!done && (
        <button type="button" className="gr-btn gr-scratch-auto" onClick={revealForMe} disabled={auto}>{w.revealForMe}</button>
      )}
    </div>
  )
}

/** The card before the reveal: locked, with when it opens. */
export function LockedCard({ w, date, time, parents }: { w: W; date: string; time: string; parents: string }) {
  return (
    <div className="gr-scratch is-locked">
      <div className="gr-locked">
        <svg viewBox="-24 -30 48 56" width="44" height="52" aria-hidden="true">
          <path d="M-12 -6 V-14 a12 12 0 0 1 24 0 V-6" fill="none" stroke="var(--gr-ink)" strokeWidth="5" />
          <rect x="-18" y="-8" width="36" height="30" rx="6" fill="var(--gr-ink)" />
          <circle cx="0" cy="5" r="4" fill="var(--gr-sun)" />
        </svg>
        <strong>{w.lockedTitle}</strong>
        <span>{w.lockedLine({ date, time })}</span>
        <small>{w.lockedNote({ parents })}</small>
      </div>
    </div>
  )
}
