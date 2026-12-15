import * as React from 'react'
import type { Drink, Milk, Pastry } from './party'

/*
 * The café's art, drawn in SVG for this page: the thermal printer, a steaming cup, a paper cup
 * with a name in marker, the drinks and pastries of the house menu, clothespins and rubber
 * stamps. The invitation is a piece of print, so it keeps its own palette (espresso, crema,
 * cream paper, terracotta) in light and dark mode; only the wall behind it darkens at night.
 */

export const ART_CSS = `
.cf {
  --cf-espresso: #3b2519;
  --cf-roast: #6b4330;
  --cf-crema: #e8cfa6;
  --cf-latte: #d9b88f;
  --cf-paper: #fffaf1;
  --cf-paper-edge: #efe2cc;
  --cf-terra: #b5523a;
  --cf-terra-deep: #8f3c28;
  --cf-terra-soft: #f0c4b1;
  --cf-sage: #6f8150;
  --cf-matcha: #8ea25a;
  --cf-chai: #c58a55;
  --cf-orange: #ea9a33;
  --cf-ink: #2e1d14;
  --cf-soft: #7b6253;
  --cf-line: #e6d6bf;
  --cf-wall: #f3e7d4;
  --cf-wall-2: #ead9bf;
  --cf-on-wall: #3b2519;
  --cf-on-wall-soft: #7b6253;
  --cf-felt: #2f1e15;
  --cf-felt-groove: #3b281d;
  --cf-letter: #f6ead6;
  --cf-counter: #7a4b33;
  --cf-counter-top: #9a6446;
  --cf-display: 'Fraunces', Georgia, serif;
  --cf-text: 'Bricolage Grotesque', 'Avenir Next', system-ui, sans-serif;
  --cf-mono: 'Courier Prime', 'Courier New', monospace;
  --cf-hand: 'Caveat', 'Bradley Hand', cursive;
  --cf-ease: cubic-bezier(.22, 1, .36, 1);
}
.dark .cf {
  --cf-wall: #2a1b13;
  --cf-wall-2: #23160f;
  --cf-on-wall: #f3e3c9;
  --cf-on-wall-soft: #c9ae92;
  --cf-felt: #1c120c;
  --cf-felt-groove: #281a12;
  --cf-counter: #5b3725;
  --cf-counter-top: #77492f;
}
.cf-steam path { fill: none; stroke: var(--cf-steam, var(--cf-crema)); stroke-width: 3.2; stroke-linecap: round; opacity: .55; }
@media (prefers-reduced-motion: no-preference) { .cf-steam path { animation: cf-steam 3.6s ease-in-out infinite; } }
.cf-steam path:nth-child(2) { animation-delay: 1.2s; }
.cf-steam path:nth-child(3) { animation-delay: 2.4s; }
@keyframes cf-steam { 0% { opacity: .15; transform: translateY(10px) scaleY(.8); } 30% { opacity: .85; } 100% { opacity: .1; transform: translateY(-22px) scaleY(1.15); } }
`

/** A ceramic cup on its saucer, a heart in the foam, steam curling up. */
export function SteamingCup({ size = 160, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 160 160" aria-hidden="true">
      <g className="cf-steam" style={{ transformOrigin: '80px 40px' }}>
        <path d="M64 52 C56 42 72 34 64 22 C58 13 66 8 66 4" />
        <path d="M80 50 C72 40 88 32 80 20 C74 11 82 6 82 2" />
        <path d="M96 52 C88 42 104 34 96 22 C90 13 98 8 98 4" />
      </g>
      <ellipse cx="80" cy="134" rx="62" ry="12" fill="var(--cf-espresso)" opacity=".18" />
      <ellipse cx="80" cy="128" rx="60" ry="13" fill="var(--cf-paper)" stroke="var(--cf-espresso)" strokeWidth="3" />
      <ellipse cx="80" cy="126" rx="34" ry="6" fill="var(--cf-paper-edge)" />
      <path d="M118 78 c22 -4 26 26 -4 30" fill="none" stroke="var(--cf-espresso)" strokeWidth="7" strokeLinecap="round" />
      <path d="M118 78 c22 -4 26 26 -4 30" fill="none" stroke="var(--cf-terra)" strokeWidth="3" strokeLinecap="round" />
      <path d="M36 66 h88 c0 34 -14 58 -44 58 s-44 -24 -44 -58 Z" fill="var(--cf-terra)" stroke="var(--cf-espresso)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M44 92 c10 4 18 4 26 0 s18 -4 26 0 s16 4 22 0" fill="none" stroke="var(--cf-paper)" strokeWidth="3" strokeLinecap="round" opacity=".85" />
      <ellipse cx="80" cy="66" rx="44" ry="10" fill="var(--cf-crema)" stroke="var(--cf-espresso)" strokeWidth="3" />
      <ellipse cx="80" cy="67" rx="34" ry="6.5" fill="var(--cf-latte)" />
      <path d="M80 72 c-8 -5 -9 -10 -4 -11 c2.5 0 4 2 4 3 c0 -1 1.5 -3 4 -3 c5 1 4 6 -4 11 Z" fill="var(--cf-paper)" />
    </svg>
  )
}

/** A takeaway paper cup with a sleeve and a lid; `name` is written on it in marker. */
export function PaperCup({ name, drink, size = 150, className = '' }: { name: string; drink?: Drink | ''; size?: number; className?: string }) {
  const label = name.trim().slice(0, 12)
  const sleeve = drink ? DRINK_COLOR[drink] : 'var(--cf-roast)'
  return (
    <svg className={className} width={size} height={size * 1.25} viewBox="0 0 120 150" aria-hidden="true">
      <ellipse cx="60" cy="144" rx="36" ry="5" fill="var(--cf-espresso)" opacity=".16" />
      <path d="M22 30 L32 140 h56 L98 30 Z" fill="var(--cf-paper)" stroke="var(--cf-espresso)" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M27 76 L30 108 h60 L93 76 Z" fill={sleeve} stroke="var(--cf-espresso)" strokeWidth="2.5" strokeLinejoin="round" style={{ transition: 'fill .4s' }} />
      <path d="M33 92 h54" stroke="var(--cf-paper)" strokeWidth="1.5" strokeDasharray="3 4" opacity=".7" />
      <rect x="16" y="20" width="88" height="12" rx="5" fill="var(--cf-espresso)" />
      <path d="M26 20 c4 -10 64 -10 68 0 Z" fill="var(--cf-roast)" stroke="var(--cf-espresso)" strokeWidth="2" />
      <rect x="54" y="9" width="12" height="4" rx="2" fill="var(--cf-espresso)" />
      <text x="60" y="62" textAnchor="middle" fontFamily="'Caveat', cursive" fontWeight="700" fontSize={label.length > 8 ? 17 : 23} fill="var(--cf-terra-deep)" transform="rotate(-6 60 58)">{label || '…'}</text>
      {label && <path d="M38 68 q22 5 44 -2" fill="none" stroke="var(--cf-terra-deep)" strokeWidth="1.6" strokeLinecap="round" transform="rotate(-6 60 58)" />}
    </svg>
  )
}

export const DRINK_COLOR: Record<Drink, string> = {
  espresso: 'var(--cf-espresso)',
  flatwhite: 'var(--cf-latte)',
  cappuccino: 'var(--cf-roast)',
  matcha: 'var(--cf-matcha)',
  chai: 'var(--cf-chai)',
  juice: 'var(--cf-orange)',
}

/** A small drawing of each drink on the menu. */
export function DrinkIcon({ drink, size = 40 }: { drink: Drink; size?: number }) {
  const s = 'var(--cf-espresso)'
  const body = (() => {
    switch (drink) {
      case 'espresso':
        return (
          <g>
            <ellipse cx="24" cy="38" rx="15" ry="3.5" fill="var(--cf-paper)" stroke={s} strokeWidth="2" />
            <path d="M14 22 h20 c0 9 -4 14 -10 14 s-10 -5 -10 -14 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="2" />
            <path d="M34 25 c5 0 5 7 -1 7" fill="none" stroke={s} strokeWidth="2" />
            <ellipse cx="24" cy="22" rx="10" ry="2.6" fill="var(--cf-espresso)" />
          </g>
        )
      case 'flatwhite':
        return (
          <g>
            <path d="M9 18 h30 c0 14 -6 21 -15 21 s-15 -7 -15 -21 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="2" />
            <path d="M39 21 c7 0 7 10 -1 10" fill="none" stroke={s} strokeWidth="2" />
            <ellipse cx="24" cy="18" rx="15" ry="3.6" fill="var(--cf-latte)" stroke={s} strokeWidth="2" />
            <path d="M24 20.5 c-3 -2 -3.4 -4 -1.5 -4.3 c1 0 1.5 .8 1.5 1.2 c0 -.4 .5 -1.2 1.5 -1.2 c1.9 .3 1.5 2.3 -1.5 4.3 Z" fill="var(--cf-paper)" />
          </g>
        )
      case 'cappuccino':
        return (
          <g>
            <path d="M9 20 h30 c0 13 -6 19 -15 19 s-15 -6 -15 -19 Z" fill="var(--cf-terra)" stroke={s} strokeWidth="2" />
            <path d="M39 23 c7 0 7 10 -1 10" fill="none" stroke={s} strokeWidth="2" />
            <path d="M9 20 c0 -9 30 -9 30 0 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="2" />
            <circle cx="20" cy="16" r="1" fill="var(--cf-roast)" /><circle cx="27" cy="15" r="1" fill="var(--cf-roast)" /><circle cx="24" cy="18" r="1" fill="var(--cf-roast)" />
          </g>
        )
      case 'matcha':
        return (
          <g>
            <path d="M11 16 h26 l-3 23 h-20 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="2" strokeLinejoin="round" />
            <path d="M12.4 25 h23.2 l-1.8 14 h-19.6 Z" fill="var(--cf-matcha)" />
            <path d="M12 20 h24" stroke="var(--cf-matcha)" strokeWidth="5" opacity=".45" />
            <path d="M30 6 l-4 14" stroke={s} strokeWidth="2" strokeLinecap="round" />
          </g>
        )
      case 'chai':
        return (
          <g>
            <path d="M12 14 h24 l-2 26 h-20 Z" fill="var(--cf-chai)" stroke={s} strokeWidth="2" strokeLinejoin="round" />
            <path d="M12 14 h24 l-.4 5 h-23.2 Z" fill="var(--cf-crema)" />
            <path d="M18 8 l2 4 M24 6 l0 5 M30 8 l-2 4" stroke="var(--cf-terra)" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M32 4 l-6 34" stroke="var(--cf-roast)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )
      case 'juice':
        return (
          <g>
            <path d="M13 10 h22 l-3 30 h-16 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="2" strokeLinejoin="round" />
            <path d="M14.2 17 h19.6 l-2.3 22 h-15 Z" fill="var(--cf-orange)" />
            <circle cx="35" cy="11" r="6.5" fill="var(--cf-orange)" stroke={s} strokeWidth="2" />
            <path d="M35 5 v12 M29.5 8 l11 6 M29.5 14 l11 -6" stroke="var(--cf-paper)" strokeWidth="1" opacity=".8" />
          </g>
        )
    }
  })()
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ overflow: 'visible' }}>{body}</svg>
}

/** A small drawing of each pastry on the menu. */
export function PastryIcon({ pastry, size = 40 }: { pastry: Pastry; size?: number }) {
  const s = 'var(--cf-espresso)'
  const body = (() => {
    switch (pastry) {
      case 'croissant':
        return (
          <g fill="var(--cf-latte)" stroke={s} strokeWidth="2" strokeLinejoin="round">
            <path d="M6 30 c2 -6 8 -8 12 -6 l-2 10 c-4 1 -8 0 -10 -4 Z" />
            <path d="M42 30 c-2 -6 -8 -8 -12 -6 l2 10 c4 1 8 0 10 -4 Z" />
            <path d="M16 22 c2 -8 14 -8 16 0 l-2 14 h-12 Z" fill="var(--cf-chai)" />
            <path d="M20 22 l2 14 M28 22 l-2 14" fill="none" opacity=".6" />
          </g>
        )
      case 'cinnamon':
        return (
          <g>
            <ellipse cx="24" cy="27" rx="18" ry="13" fill="var(--cf-chai)" stroke={s} strokeWidth="2" />
            <path d="M24 27 m0 0 c3 0 3 -4 0 -4 c-5 0 -6 7 0 8 c7 1 9 -9 1 -11 c-10 -2 -13 12 -2 14 c10 2 15 -6 12 -11" fill="none" stroke="var(--cf-roast)" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M12 20 q4 -2 6 1 M30 18 q4 0 5 3" fill="none" stroke="var(--cf-paper)" strokeWidth="2" strokeLinecap="round" />
          </g>
        )
      case 'banana':
        return (
          <g stroke={s} strokeWidth="2" strokeLinejoin="round">
            <path d="M8 18 h32 v18 h-32 Z" fill="var(--cf-chai)" />
            <path d="M8 18 c4 -8 28 -8 32 0 Z" fill="var(--cf-roast)" />
            <circle cx="16" cy="27" r="1.6" fill="var(--cf-roast)" stroke="none" /><circle cx="27" cy="30" r="1.6" fill="var(--cf-roast)" stroke="none" /><circle cx="33" cy="24" r="1.6" fill="var(--cf-roast)" stroke="none" />
            <path d="M18 10 c6 -2 12 -1 16 4" fill="none" stroke="var(--cf-orange)" strokeWidth="3" strokeLinecap="round" />
          </g>
        )
      case 'scone':
        return (
          <g stroke={s} strokeWidth="2" strokeLinejoin="round">
            <path d="M8 36 c-1 -10 3 -20 16 -22 c13 2 17 12 16 22 Z" fill="var(--cf-latte)" />
            <path d="M10 28 c8 -3 20 -3 28 0" fill="none" opacity=".5" />
            <path d="M17 18 l3 2 M28 16 l1 3 M24 22 l2 1" stroke="var(--cf-orange)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )
      case 'toast':
        return (
          <g stroke={s} strokeWidth="2" strokeLinejoin="round">
            <path d="M10 38 v-18 c-4 -1 -4 -10 4 -11 c4 -4 16 -4 20 0 c8 1 8 10 4 11 v18 Z" fill="var(--cf-latte)" />
            <path d="M14 34 v-14 c-2 -2 0 -6 3 -6 c3 -3 11 -3 14 0 c3 0 5 4 3 6 v14 Z" fill="var(--cf-matcha)" stroke="none" />
            <circle cx="20" cy="22" r="1.4" fill="var(--cf-terra)" stroke="none" /><circle cx="28" cy="27" r="1.4" fill="var(--cf-terra)" stroke="none" /><circle cx="22" cy="30" r="1.2" fill="var(--cf-terra)" stroke="none" />
          </g>
        )
    }
  })()
  return <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ overflow: 'visible' }}>{body}</svg>
}

/** A milk carton (or a crossed-out one, for "no milk"). */
export function MilkIcon({ milk, size = 28 }: { milk: Milk; size?: number }) {
  const s = 'var(--cf-espresso)'
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" style={{ overflow: 'visible' }}>
      <path d="M9 12 l3 -6 h8 l3 6 v16 h-14 Z" fill="var(--cf-paper)" stroke={s} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 6 v-3 h8 v3" fill="none" stroke={s} strokeWidth="1.8" />
      <rect x="9" y="16" width="14" height="7" fill={milk === 'oat' ? 'var(--cf-latte)' : milk === 'whole' ? 'var(--cf-terra-soft)' : 'var(--cf-line)'} />
      {milk === 'oat' && <path d="M14 19.5 q2 -2 4 0 q-2 2 -4 0" fill="var(--cf-roast)" />}
      {milk === 'none' && <path d="M5 28 L27 4" stroke="var(--cf-terra)" strokeWidth="2.6" strokeLinecap="round" />}
    </svg>
  )
}

/** A wooden clothespin, as the order rail's clips. */
export function Clip() {
  return (
    <svg className="cf-clip" width="18" height="34" viewBox="0 0 18 34" aria-hidden="true">
      <rect x="2" y="0" width="6.5" height="34" rx="2" fill="var(--cf-latte)" stroke="var(--cf-roast)" strokeWidth="1.2" />
      <rect x="9.5" y="0" width="6.5" height="34" rx="2" fill="var(--cf-crema)" stroke="var(--cf-roast)" strokeWidth="1.2" />
      <rect x="1" y="13" width="16" height="4" rx="1" fill="var(--cf-roast)" />
    </svg>
  )
}

/** A round rubber stamp, slightly off-angle, like one pressed at the counter. */
export function Stamp({ text, sub, color = 'var(--cf-terra)', size = 92, className = '' }: { text: string; sub?: string; color?: string; size?: number; className?: string }) {
  const id = React.useId().replace(/:/g, '')
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <path id={`${id}-arc`} d="M21 52 a29 29 0 1 1 58 0" />
      </defs>
      <g fill="none" stroke={color} opacity=".88">
        <circle cx="50" cy="50" r="45" strokeWidth="3" />
        <circle cx="50" cy="50" r="38" strokeWidth="1.2" strokeDasharray="2 3" />
      </g>
      <text fontFamily="'Courier Prime', monospace" fontWeight="700" fontSize="10" letterSpacing="1.2" fill={color}>
        <textPath href={`#${id}-arc`} startOffset="50%" textAnchor="middle">{text}</textPath>
      </text>
      {sub && <text x="50" y="66" textAnchor="middle" fontFamily="'Fraunces', serif" fontWeight="600" fontSize="17" fill={color}>{sub}</text>}
      <path d="M38 76 h24" stroke={color} strokeWidth="2" />
    </svg>
  )
}

/** Doodles in the margins: a coffee bean, a sprig, a little star. */
export function Bean({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <ellipse cx="12" cy="12" rx="7" ry="10" transform="rotate(30 12 12)" fill="var(--cf-roast)" />
      <path d="M8 4 c6 4 2 12 8 16" fill="none" stroke="var(--cf-espresso)" strokeWidth="1.6" transform="rotate(30 12 12)" />
    </svg>
  )
}
