import * as React from 'react'
import type { Palette } from './palette'

/*
 * The eight members of Nico's crew, drawn in code: teenagers with their own style (braids and headphones,
 * a cap worn sideways, glasses, a gaming headset, a ponytail, a beanie, space buns, a football shirt).
 * Each is drawn with its feet at (0, 0), about 110 units tall and 40 wide, in its own colour from the palette.
 */

export const CHARACTERS = 8

interface Look {
  skin: string
  top: string
  /** The sleeves, when they are not the colour of the top. */
  sleeves?: string
  /** Short sleeves: the arm shows below them. */
  short?: boolean
  pants: string
}

const outline = (p: Palette, w = 2): React.CSSProperties => ({ stroke: p.line, strokeWidth: w, strokeLinejoin: 'round', strokeLinecap: 'round' })

/** An arm hanging from the shoulder at `x` (−1 left, 1 right). */
function Arm({ side, look, p }: { side: -1 | 1; look: Look; p: Palette }) {
  const d = `M${16 * side} -67 Q${22 * side} -56 ${21 * side} -43`
  const sleeve = look.sleeves ?? look.top
  return (
    <g>
      <path d={d} style={{ fill: 'none', stroke: p.line, strokeWidth: 10.5, strokeLinecap: 'round' }} />
      <path d={d} style={{ fill: 'none', stroke: look.short ? look.skin : sleeve, strokeWidth: 7, strokeLinecap: 'round' }} />
      {look.short && <path d={`M${16 * side} -67 Q${19.5 * side} -61 ${20.4 * side} -56`} style={{ fill: 'none', stroke: sleeve, strokeWidth: 8.5, strokeLinecap: 'round' }} />}
      <circle cx={21 * side} cy={-41} r={3.6} style={{ fill: look.skin, ...outline(p, 1.6) }} />
    </g>
  )
}

/** Shoes, legs, torso, arms, neck and head: everything but hair, face details and accessories. */
function Figure({ look, p, children, back }: { look: Look; p: Palette; children?: React.ReactNode; back?: React.ReactNode }) {
  return (
    <g>
      {back}
      <ellipse cx={-7.5} cy={-3.2} rx={7.5} ry={3.8} style={{ fill: p.shoe, ...outline(p) }} />
      <ellipse cx={7.5} cy={-3.2} rx={7.5} ry={3.8} style={{ fill: p.shoe, ...outline(p) }} />
      <path d="M-11.5 -42 L-10 -5.5 L-2 -5.5 L-0.5 -30 L0.5 -30 L2 -5.5 L10 -5.5 L11.5 -42 Z" style={{ fill: look.pants, ...outline(p) }} />
      <rect x={-4} y={-81} width={8} height={10} style={{ fill: look.skin, ...outline(p, 1.6) }} />
      <path d="M-12 -38 L-16 -41 Q-19 -58 -17 -67 Q-14 -73 -7 -74.5 L7 -74.5 Q14 -73 17 -67 Q19 -58 16 -41 L12 -38 Z" style={{ fill: look.top, ...outline(p) }} />
      <Arm side={-1} look={look} p={p} />
      <Arm side={1} look={look} p={p} />
      <circle cx={-13} cy={-88} r={3} style={{ fill: look.skin, ...outline(p, 1.6) }} />
      <circle cx={13} cy={-88} r={3} style={{ fill: look.skin, ...outline(p, 1.6) }} />
      <ellipse cx={0} cy={-89} rx={13} ry={14.5} style={{ fill: look.skin, ...outline(p) }} />
      {children}
    </g>
  )
}

/** Eyes, brows and mouth. `mood` changes the mouth: a smile, a smirk or a grin. */
function Face({ p, mood = 'smile', brows = 0 }: { p: Palette; mood?: 'smile' | 'smirk' | 'grin'; brows?: number }) {
  const mouth =
    mood === 'smirk' ? 'M-3 -82.4 Q1 -81 4.2 -83.6' : mood === 'grin' ? 'M-4.2 -83 Q0 -78.6 4.2 -83 Z' : 'M-3.4 -82.6 Q0 -80.4 3.4 -82.6'
  return (
    <g>
      <ellipse cx={-5} cy={-88} rx={1.7} ry={2.2} style={{ fill: p.line }} />
      <ellipse cx={5} cy={-88} rx={1.7} ry={2.2} style={{ fill: p.line }} />
      <path d={`M-7.4 ${-92.4 - brows} L-3 ${-93.2 - brows} M3 ${-93.2 - brows} L7.4 ${-92.4 - brows}`} style={{ fill: 'none', ...outline(p, 1.5) }} />
      <path d={mouth} style={{ fill: mood === 'grin' ? p.white : 'none', ...outline(p, 1.5) }} />
    </g>
  )
}

export function Character({ kind, p }: { kind: number; p: Palette }) {
  const k = ((kind % CHARACTERS) + CHARACTERS) % CHARACTERS
  const c = p.chars[k]
  const [light, fair, medium, brown, deep] = p.skins
  const [black, darkBrown, brownHair, blonde, auburn] = p.hairs
  if (k === 0) {
    // Mili: box braids, an oversized hoodie and headphones around her neck.
    const look = { skin: deep, top: c, pants: p.pantsDark }
    const braids = (
      <g style={{ fill: black, ...outline(p, 1.6) }}>
        <rect x={-18} y={-94} width={7} height={46} rx={3.5} />
        <rect x={11} y={-94} width={7} height={46} rx={3.5} />
        <path d="M-18 -80 H-11 M-18 -70 H-11 M-18 -60 H-11 M11 -80 H18 M11 -70 H18 M11 -60 H18" style={{ fill: 'none' }} />
        <rect x={-18.5} y={-55} width={8} height={4} rx={1.5} style={{ fill: p.lockShut }} />
        <rect x={10.5} y={-55} width={8} height={4} rx={1.5} style={{ fill: p.lockShut }} />
      </g>
    )
    return (
      <Figure look={look} p={p}>
        {braids}
        <path d="M-13.5 -86 Q-15 -105 0 -105 Q15 -105 13.5 -86 Q9 -98 0 -98.5 Q-9 -98 -13.5 -86 Z" style={{ fill: black, ...outline(p, 1.8) }} />
        <Face p={p} />
        <path d="M-12 -75 Q0 -64 12 -75" style={{ fill: 'none', stroke: p.metalDark, strokeWidth: 3.2, strokeLinecap: 'round' }} />
        <rect x={-15} y={-80} width={6} height={8} rx={2} style={{ fill: p.metalDark, ...outline(p, 1.4) }} />
        <rect x={9} y={-80} width={6} height={8} rx={2} style={{ fill: p.metalDark, ...outline(p, 1.4) }} />
        <path d="M-6 -60 V-50 M6 -60 V-50" style={{ fill: 'none', stroke: p.white, strokeWidth: 1.6, strokeLinecap: 'round' }} />
      </Figure>
    )
  }
  if (k === 1) {
    // Toto: a cap worn sideways and a varsity jacket.
    const look = { skin: light, top: c, sleeves: p.white, pants: p.denim }
    return (
      <Figure look={look} p={p}>
        <path d="M-13.5 -88 Q-14 -100 -6 -101 L10 -101 Q14 -96 13.5 -88 Q9 -95 0 -95 Q-8 -95 -13.5 -88 Z" style={{ fill: darkBrown, ...outline(p, 1.8) }} />
        <path d="M-14 -94 Q-13 -108 0 -108 Q13 -108 14 -94 Q0 -98 -14 -94 Z" style={{ fill: c, ...outline(p, 1.8) }} />
        <path d="M-13 -95 L-27 -99 Q-28 -94 -14 -91.5 Z" style={{ fill: c, ...outline(p, 1.8) }} />
        <Face p={p} mood="smirk" />
        <path d="M-7 -74.5 L0 -66 L7 -74.5" style={{ fill: 'none', stroke: p.white, strokeWidth: 2.6 }} />
        <rect x={-15.6} y={-44} width={31.2} height={4} style={{ fill: p.white }} />
      </Figure>
    )
  }
  if (k === 2) {
    // Juli: a black bob, round glasses and a sweater over a shirt.
    const look = { skin: medium, top: c, pants: p.pantsLight }
    const back = <path d="M-15.5 -84 Q-18 -107 0 -107 Q18 -107 15.5 -84 L16 -74 Q11 -72 9.5 -77 L-9.5 -77 Q-11 -72 -16 -74 Z" style={{ fill: black, ...outline(p, 1.8) }} />
    return (
      <Figure look={look} p={p} back={back}>
        <path d="M-13.4 -91 Q-12 -104 0 -104 Q12 -104 13.4 -91 Q6 -96 0 -94.5 Q-6 -96 -13.4 -91 Z" style={{ fill: black, ...outline(p, 1.8) }} />
        <Face p={p} />
        <g style={{ fill: p.white, fillOpacity: 0.25, ...outline(p, 1.6) }}>
          <circle cx={-5.5} cy={-88} r={4.6} />
          <circle cx={5.5} cy={-88} r={4.6} />
        </g>
        <path d="M-0.9 -88.5 H0.9" style={{ ...outline(p, 1.6) }} />
        <path d="M-7 -74.5 L-2 -68 L0 -72 L2 -68 L7 -74.5" style={{ fill: p.white, ...outline(p, 1.5) }} />
      </Figure>
    )
  }
  if (k === 3) {
    // Bauti: curly hair, a gaming headset with a mic and a hoodie.
    const look = { skin: fair, top: c, pants: p.pantsDark }
    return (
      <Figure look={look} p={p}>
        <g style={{ fill: brownHair, ...outline(p, 1.6) }}>
          {[[-12, -94], [-9, -100], [-3, -103.5], [4, -103.5], [10, -100], [12.5, -94]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r={5.2} />
          ))}
        </g>
        <path d="M-9 -97 Q0 -101 9 -97" style={{ fill: brownHair, stroke: 'none' }} />
        <Face p={p} mood="grin" />
        <path d="M-15.5 -88 Q-16 -112 0 -112 Q16 -112 15.5 -88" style={{ fill: 'none', stroke: p.metalDark, strokeWidth: 3.6, strokeLinecap: 'round' }} />
        <rect x={-19} y={-95} width={7} height={13} rx={3} style={{ fill: p.metalDark, ...outline(p, 1.4) }} />
        <rect x={12} y={-95} width={7} height={13} rx={3} style={{ fill: p.metalDark, ...outline(p, 1.4) }} />
        <circle cx={15.5} cy={-88.5} r={1.8} style={{ fill: p.neonB }} />
        <path d="M-14 -84 Q-12 -78.5 -5.5 -79.5" style={{ fill: 'none', stroke: p.metalDark, strokeWidth: 1.8, strokeLinecap: 'round' }} />
        <path d="M-9 -45 H9 L7 -54 H-7 Z" style={{ fill: 'none', ...outline(p, 1.5) }} />
        <path d="M-4 -73 V-62 M4 -73 V-62" style={{ fill: 'none', stroke: p.white, strokeWidth: 1.5, strokeLinecap: 'round' }} />
      </Figure>
    )
  }
  if (k === 4) {
    // Cami: a high ponytail, a puffer vest and her phone.
    const look = { skin: fair, top: c, sleeves: p.white, pants: p.denim }
    const back = <path d="M5 -102 Q24 -108 21 -88 Q19 -77 25 -68 Q13 -71 12.5 -86 Q12 -97 5 -99 Z" style={{ fill: blonde, ...outline(p, 1.8) }} />
    return (
      <Figure look={look} p={p} back={back}>
        <path d="M-13.5 -88 Q-14 -104 0 -104 Q14 -104 13.5 -88 Q8 -99 -2 -97 Q-9 -96 -13.5 -88 Z" style={{ fill: blonde, ...outline(p, 1.8) }} />
        <circle cx={9} cy={-102} r={2.6} style={{ fill: c, ...outline(p, 1.4) }} />
        <Face p={p} mood="smirk" brows={0.6} />
        <path d="M-17 -60 H17 M-17.6 -51 H17.6" style={{ fill: 'none', ...outline(p, 1.4) }} />
        <path d="M0 -74 V-39" style={{ fill: 'none', ...outline(p, 1.4) }} />
        <rect x={18} y={-51} width={7} height={11} rx={1.6} style={{ fill: p.phone, ...outline(p, 1.4) }} />
        <rect x={19.5} y={-49.5} width={4} height={7} rx={0.8} style={{ fill: p.phoneScreen }} />
      </Figure>
    )
  }
  if (k === 5) {
    // Lean: a beanie, earbuds and an oversized tee.
    const look = { skin: brown, top: c, short: true, pants: p.pantsLight }
    return (
      <Figure look={look} p={p}>
        <path d="M-14.5 -96 Q-15 -116 0 -116 Q15 -116 14.5 -96 Z" style={{ fill: p.pantsDark, ...outline(p, 1.8) }} />
        <rect x={-15.5} y={-101} width={31} height={6.5} rx={3} style={{ fill: c, ...outline(p, 1.6) }} />
        <Face p={p} />
        <circle cx={13.5} cy={-86.5} r={2} style={{ fill: p.white, ...outline(p, 1.2) }} />
        <path d="M-6 -74 Q0 -70 6 -74" style={{ fill: 'none', ...outline(p, 1.5) }} />
        <path d="M-8 -56 L-3 -61 L2 -56 L7 -61" style={{ fill: 'none', stroke: p.white, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }} />
      </Figure>
    )
  }
  if (k === 6) {
    // Sofi: auburn space buns and a denim jacket with pins.
    const look = { skin: light, top: p.denim, pants: p.pantsDark }
    return (
      <Figure look={look} p={p}>
        <path d="M-13.5 -88 Q-14 -103 0 -103 Q14 -103 13.5 -88 Q10 -97 0 -96 Q-10 -97 -13.5 -88 Z" style={{ fill: auburn, ...outline(p, 1.8) }} />
        <circle cx={-10} cy={-104} r={6} style={{ fill: auburn, ...outline(p, 1.8) }} />
        <circle cx={10} cy={-104} r={6} style={{ fill: auburn, ...outline(p, 1.8) }} />
        <Face p={p} mood="grin" />
        <path d="M-5.5 -74 L5.5 -74 L4.5 -39.5 L-4.5 -39.5 Z" style={{ fill: c, ...outline(p, 1.5) }} />
        <circle cx={-10} cy={-63} r={2.3} style={{ fill: p.neonA, ...outline(p, 1.2) }} />
        <circle cx={-11} cy={-55} r={2} style={{ fill: p.lockShut, ...outline(p, 1.2) }} />
        <circle cx={10.5} cy={-60} r={2.2} style={{ fill: p.neonB, ...outline(p, 1.2) }} />
      </Figure>
    )
  }
  // Facu: a short fade and a football shirt.
  const look = { skin: deep, top: c, short: true, pants: p.pantsDark }
  return (
    <Figure look={look} p={p}>
      <path d="M-13.5 -90 Q-13 -104 0 -104 Q13 -104 13.5 -90 Q7 -98 0 -98 Q-7 -98 -13.5 -90 Z" style={{ fill: black, ...outline(p, 1.8) }} />
      <Face p={p} mood="smile" brows={0.4} />
      <path d="M-6 -74.5 L0 -68 L6 -74.5" style={{ fill: 'none', stroke: p.white, strokeWidth: 2.4 }} />
      <text y={-49} textAnchor="middle" style={{ fontSize: 13, fontWeight: 800, fill: p.white, fontFamily: 'Figtree, system-ui, sans-serif' }}>
        10
      </text>
      <path d="M-7 -30 L-6 -8 M7 -30 L6 -8" style={{ fill: 'none', stroke: p.white, strokeWidth: 1.4, opacity: 0.8 }} />
    </Figure>
  )
}

/** A character on its own, for the lobby and the end card. */
export function Portrait({ kind, p, size = 56, title }: { kind: number; p: Palette; size?: number; title?: string }) {
  return (
    <svg width={size} height={size * 1.6} viewBox="-30 -116 60 120" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {title && <title>{title}</title>}
      <Character kind={kind} p={p} />
    </svg>
  )
}
