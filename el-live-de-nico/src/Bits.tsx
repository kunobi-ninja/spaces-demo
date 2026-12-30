import * as React from 'react'
import { teamColor, type Palette } from './palette'
import type { LiveData, Team } from './types'

/*
 * Small pieces several screens share: the stream's title, a team's tag and a small modal. A team's colour
 * always comes with its name and the colour's name, so it is never read as a status (green is a team here,
 * not "done").
 */

/** The title with its last word in neon. */
export function Title({ text }: { text: string }) {
  const cut = text.trimEnd().lastIndexOf(' ')
  if (cut < 0) return <h1 className="nl-title">{text}</h1>
  return (
    <h1 className="nl-title">
      {text.slice(0, cut + 1)}
      <em>{text.slice(cut + 1)}</em>
    </h1>
  )
}

export function TeamTag({ team, data, p, small }: { team: Team; data: LiveData; p: Palette; small?: boolean }) {
  return (
    <span className={`nl-teamtag${small ? ' small' : ''}`} style={{ '--nl-team': teamColor(p, team.color) } as React.CSSProperties}>
      <i aria-hidden />
      <b>{team.name}</b>
      <small>{data.colors[team.color]}</small>
    </span>
  )
}

/** A small modal: Escape or a tap outside closes it. */
export function Dialog({ label, onClose, children, className }: { label: string; onClose: () => void; children: React.ReactNode; className?: string }) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="nl-modal" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`nl-dialog${className ? ` ${className}` : ''}`} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </div>
  )
}

/** The strip over a screen that is not a real class: a simulated one, or practice with bots. */
export function SimBar({ text, children, className }: { text: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={`nl-simbar${className ? ` ${className}` : ''}`} role="status">
      <b>{text}</b>
      {children}
    </div>
  )
}
