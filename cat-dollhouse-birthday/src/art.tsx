import * as React from 'react'

/**
 * The Whisker House: an original pastel dollhouse and its kittens, drawn in SVG.
 * Every colour is a `--inv-*` variable, mapped once onto Kunobi theme tokens in PALETTE,
 * so the house follows light and dark mode.
 */

export const PALETTE = `
.wh-root {
  --inv-ink: color-mix(in oklab, hsl(var(--foreground)) 82%, hsl(var(--background)));
  --inv-soft: hsl(var(--muted-foreground));
  --inv-paper: hsl(var(--card));
  --inv-sky: color-mix(in oklch, color-mix(in oklch, hsl(var(--chart-6)), hsl(var(--chart-8))) 30%, hsl(var(--background)));
  --inv-sky-deep: color-mix(in oklch, color-mix(in oklch, hsl(var(--chart-6)), hsl(var(--chart-8))) 55%, hsl(var(--background)));
  --inv-cloud: color-mix(in oklab, hsl(var(--card)) 88%, transparent);
  --inv-pink: color-mix(in oklab, hsl(var(--chart-7)) 30%, hsl(var(--card)));
  --inv-pink-deep: color-mix(in oklab, hsl(var(--chart-7)) 62%, hsl(var(--card)));
  --inv-rose: hsl(var(--chart-7));
  --inv-lilac: color-mix(in oklab, hsl(var(--chart-6)) 30%, hsl(var(--card)));
  --inv-lilac-deep: color-mix(in oklab, hsl(var(--chart-6)) 62%, hsl(var(--card)));
  --inv-mint: color-mix(in oklab, hsl(var(--chart-8)) 26%, hsl(var(--card)));
  --inv-leaf: color-mix(in oklab, hsl(var(--chart-8)) 75%, hsl(var(--card)));
  --inv-peach: color-mix(in oklab, hsl(var(--warning)) 30%, hsl(var(--card)));
  --inv-butter: color-mix(in oklab, hsl(var(--warning)) 45%, hsl(var(--card)));
  --inv-gold: hsl(var(--warning));
  --inv-skyroom: color-mix(in oklch, color-mix(in oklch, hsl(var(--chart-6)), hsl(var(--chart-8))) 28%, hsl(var(--card)));
  --inv-blue: color-mix(in oklch, color-mix(in oklch, hsl(var(--chart-6)), hsl(var(--chart-8))) 70%, hsl(var(--card)));
  --inv-wood: color-mix(in oklab, color-mix(in oklab, hsl(var(--warning)) 55%, hsl(var(--foreground))) 45%, hsl(var(--card)));
  --inv-wood-light: color-mix(in oklab, var(--inv-wood) 55%, hsl(var(--card)));
  --inv-trim: color-mix(in oklab, hsl(var(--card)) 94%, hsl(var(--chart-7)));
  --inv-frame: color-mix(in oklab, hsl(var(--chart-7)) 45%, hsl(var(--card)));
  --inv-roof: color-mix(in oklab, hsl(var(--chart-6)) 55%, hsl(var(--card)));
  --inv-roof-deep: color-mix(in oklab, hsl(var(--chart-6)) 75%, hsl(var(--foreground)));
  --inv-grass: color-mix(in oklab, hsl(var(--chart-8)) 55%, hsl(var(--card)));
  --inv-glow: color-mix(in oklab, hsl(var(--warning)) 70%, hsl(var(--card)));
  --inv-fur-ginger: color-mix(in oklab, hsl(var(--warning)) 72%, hsl(var(--destructive)) 28%);
  --inv-fur-grey: color-mix(in oklab, hsl(var(--muted-foreground)) 62%, hsl(var(--card)));
  --inv-fur-white: color-mix(in oklab, hsl(var(--card)) 92%, hsl(var(--muted-foreground)));
  --inv-fur-lilac: color-mix(in oklab, hsl(var(--chart-6)) 42%, hsl(var(--card)));
  --inv-fur-cream: color-mix(in oklab, hsl(var(--warning)) 32%, hsl(var(--card)));
  --inv-fur-cocoa: color-mix(in oklab, color-mix(in oklab, hsl(var(--warning)) 50%, hsl(var(--foreground))) 62%, hsl(var(--card)));
  --inv-belly: color-mix(in oklab, hsl(var(--card)) 96%, hsl(var(--warning)));
  --inv-cta: color-mix(in oklab, hsl(var(--chart-6)) 70%, hsl(var(--foreground)) 30%);
  --inv-cta-text: hsl(var(--card));
  --inv-nose: color-mix(in oklab, hsl(var(--chart-7)) 70%, hsl(var(--card)));
}
`

/** Room colours, for avatars, bars and chips. */
export const ROOM_TONE: Record<string, { soft: string; deep: string }> = {
  hall: { soft: 'var(--inv-pink)', deep: 'var(--inv-pink-deep)' },
  clock: { soft: 'var(--inv-butter)', deep: 'var(--inv-gold)' },
  map: { soft: 'var(--inv-mint)', deep: 'var(--inv-leaf)' },
  kitchen: { soft: 'var(--inv-peach)', deep: 'var(--inv-fur-ginger)' },
  music: { soft: 'var(--inv-lilac)', deep: 'var(--inv-lilac-deep)' },
  garden: { soft: 'var(--inv-mint)', deep: 'var(--inv-leaf)' },
  bedroom: { soft: 'var(--inv-skyroom)', deep: 'var(--inv-blue)' },
}

type Pattern = 'plain' | 'tabby' | 'calico' | 'socks'
type Accessory = 'bow' | 'glasses' | 'explorer' | 'chef' | 'bowtie' | 'leaves' | 'nightcap'

/** How each room's kitten looks. */
export const LOOKS: Record<string, { fur: string; pattern: Pattern; acc: Accessory; sleepy?: boolean }> = {
  hall: { fur: 'var(--inv-fur-cream)', pattern: 'socks', acc: 'bow' },
  clock: { fur: 'var(--inv-fur-grey)', pattern: 'tabby', acc: 'glasses' },
  map: { fur: 'var(--inv-fur-cocoa)', pattern: 'socks', acc: 'explorer' },
  kitchen: { fur: 'var(--inv-fur-ginger)', pattern: 'tabby', acc: 'chef' },
  music: { fur: 'var(--inv-fur-lilac)', pattern: 'plain', acc: 'bowtie' },
  garden: { fur: 'var(--inv-fur-white)', pattern: 'calico', acc: 'leaves' },
  bedroom: { fur: 'var(--inv-fur-white)', pattern: 'plain', acc: 'nightcap', sleepy: true },
}

const stripe = (fur: string) => `color-mix(in oklab, ${fur} 62%, var(--inv-ink))`

function Accessory({ kind }: { kind: Accessory }) {
  switch (kind) {
    case 'bow':
      return (
        <g transform="translate(15 -82) rotate(18)">
          <path d="M0 0 L-9 -6 L-9 6 Z M0 0 L9 -6 L9 6 Z" fill="var(--inv-rose)" />
          <circle r="2.6" fill="var(--inv-pink-deep)" />
        </g>
      )
    case 'glasses':
      return (
        <g fill="none" stroke="var(--inv-ink)" strokeWidth="1.5">
          <circle cx="-8" cy="-63" r="6.2" />
          <circle cx="8" cy="-63" r="6.2" />
          <path d="M-1.8 -64 Q0 -66 1.8 -64" />
        </g>
      )
    case 'explorer':
      return (
        <g>
          <path d="M-16 -80 Q0 -104 16 -80 Z" fill="var(--inv-wood)" />
          <rect x="-16" y="-84" width="32" height="4" fill="var(--inv-leaf)" />
          <ellipse cx="0" cy="-80" rx="27" ry="4.5" fill="var(--inv-wood)" />
        </g>
      )
    case 'chef':
      return (
        <g fill="var(--inv-paper)" stroke="var(--inv-ink)" strokeWidth=".6" strokeOpacity=".35">
          <rect x="-12" y="-92" width="24" height="12" rx="2" />
          <circle cx="-9" cy="-96" r="7" />
          <circle cx="9" cy="-96" r="7" />
          <circle cx="0" cy="-101" r="8.5" />
        </g>
      )
    case 'bowtie':
      return (
        <g transform="translate(0 -43)">
          <path d="M0 0 L-10 -6 L-10 6 Z M0 0 L10 -6 L10 6 Z" fill="var(--inv-gold)" />
          <circle r="2.6" fill="var(--inv-fur-ginger)" />
        </g>
      )
    case 'leaves':
      return (
        <g>
          <ellipse cx="-10" cy="-82" rx="4" ry="8" transform="rotate(-38 -10 -82)" fill="var(--inv-leaf)" />
          <ellipse cx="0" cy="-86" rx="4" ry="8" fill="var(--inv-grass)" />
          <ellipse cx="10" cy="-82" rx="4" ry="8" transform="rotate(38 10 -82)" fill="var(--inv-leaf)" />
          <circle cx="-4" cy="-84" r="3" fill="var(--inv-rose)" />
          <circle cx="6" cy="-85" r="2.6" fill="var(--inv-gold)" />
        </g>
      )
    case 'nightcap':
      return (
        <g>
          <path d="M-21 -74 Q-6 -96 14 -98 Q26 -100 33 -90 Q22 -92 21 -74 Z" fill="var(--inv-blue)" />
          <rect x="-22" y="-78" width="44" height="7" rx="3.5" fill="var(--inv-paper)" />
          <circle cx="33" cy="-90" r="5" fill="var(--inv-paper)" />
        </g>
      )
  }
}

/**
 * A sitting kitten, its paws at (0, 0), about 100 units tall. `wave` raises a paw;
 * `look` picks its fur, pattern and accessory.
 */
export function Kitten({ look, wave = false, x = 0, y = 0, scale = 1, flip = false }: { look: string; wave?: boolean; x?: number; y?: number; scale?: number; flip?: boolean }) {
  const { fur, pattern, acc, sleepy } = LOOKS[look] ?? LOOKS.hall
  const ink = 'var(--inv-ink)'
  const paws = pattern === 'socks' ? 'var(--inv-belly)' : fur
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -scale : scale} ${scale})`} className={`wh-kitten ${wave ? 'is-wave' : ''}`}>
      <g className="wh-bob">
        <path className="wh-tail" d="M14 -10 C 38 -8 44 -36 30 -48" fill="none" stroke={fur} strokeWidth="7.5" strokeLinecap="round" />
        {pattern === 'tabby' && <path d="M34 -24 l6 -1 M38 -36 l6 1" stroke={stripe(fur)} strokeWidth="2.4" strokeLinecap="round" />}
        <ellipse cx="0" cy="-24" rx="20" ry="25" fill={fur} />
        <ellipse cx="0" cy="-18" rx="11" ry="15" fill="var(--inv-belly)" />
        {pattern === 'tabby' && <path d="M-19 -32 q5 1 7 -1 M-19 -22 q5 1 7 -1 M19 -32 q-5 1 -7 -1 M19 -22 q-5 1 -7 -1" fill="none" stroke={stripe(fur)} strokeWidth="2.2" strokeLinecap="round" />}
        {pattern === 'calico' && <ellipse cx="12" cy="-30" rx="7" ry="10" fill="var(--inv-fur-ginger)" />}
        <ellipse cx="-8" cy="-2" rx="7" ry="4.5" fill={paws} />
        <ellipse cx="8" cy="-2" rx="7" ry="4.5" fill={paws} />
        <g className="wh-arm">
          <path d="M-15 -34 L-25 -52" stroke={fur} strokeWidth="9" strokeLinecap="round" />
          <circle cx="-25" cy="-53" r="5.4" fill={paws} />
        </g>
        <path d="M-21 -70 L-17 -95 L-4 -80 Z" fill={fur} />
        <path d="M21 -70 L17 -95 L4 -80 Z" fill={pattern === 'calico' ? 'var(--inv-fur-cocoa)' : fur} />
        <path d="M-17 -75 L-15.5 -89 L-9 -81 Z M17 -75 L15.5 -89 L9 -81 Z" fill="var(--inv-nose)" />
        <ellipse cx="0" cy="-62" rx="23" ry="20" fill={fur} />
        {pattern === 'calico' && <ellipse cx="-11" cy="-70" rx="8" ry="7" fill="var(--inv-fur-ginger)" />}
        {pattern === 'calico' && <ellipse cx="12" cy="-72" rx="6" ry="5" fill="var(--inv-fur-cocoa)" />}
        {pattern === 'tabby' && <path d="M-5 -80 l2 6 M0 -82 v7 M5 -80 l-2 6" stroke={stripe(fur)} strokeWidth="2.2" strokeLinecap="round" />}
        <ellipse cx="0" cy="-54" rx="9" ry="6" fill="var(--inv-belly)" opacity=".85" />
        {sleepy ? (
          <path d="M-12 -63 q4 4 8 0 M4 -63 q4 4 8 0" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        ) : (
          <g className="wh-eyes">
            <ellipse cx="-8" cy="-63" rx="3.3" ry="4.2" fill={ink} />
            <ellipse cx="8" cy="-63" rx="3.3" ry="4.2" fill={ink} />
            <circle cx="-7" cy="-64.6" r="1.2" fill="var(--inv-paper)" />
            <circle cx="9" cy="-64.6" r="1.2" fill="var(--inv-paper)" />
          </g>
        )}
        <circle cx="-14" cy="-55" r="3.6" fill="var(--inv-nose)" opacity=".5" />
        <circle cx="14" cy="-55" r="3.6" fill="var(--inv-nose)" opacity=".5" />
        <path d="M-2.6 -57.5 h5.2 l-2.6 3 z" fill="var(--inv-nose)" />
        <path d="M-4 -52.6 Q-2 -50.6 0 -52.6 Q2 -50.6 4 -52.6" fill="none" stroke={ink} strokeWidth="1.1" strokeLinecap="round" />
        <path d="M-9 -55 L-26 -58 M-9 -53 L-25 -50 M9 -55 L26 -58 M9 -53 L25 -50" stroke={ink} strokeWidth=".7" opacity=".45" />
        <Accessory kind={acc} />
      </g>
    </g>
  )
}

/** A kitten's face in a circle, for avatars and lists. */
export function KittenFace({ look, size = 40, label }: { look: string; size?: number; label?: string }) {
  const tone = ROOM_TONE[look] ?? ROOM_TONE.hall
  return (
    <svg width={size} height={size} viewBox="-34 -104 68 68" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} style={{ flex: 'none' }}>
      <circle cx="0" cy="-70" r="34" fill={tone.soft} />
      <Kitten look={look} />
    </svg>
  )
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** Where each room is in the house, in the scene's units (the house is 600 wide). */
export const ROOMS: Record<string, Rect> = {
  bedroom: { x: 150, y: 128, w: 300, h: 146 },
  music: { x: 60, y: 290, w: 230, h: 190 },
  garden: { x: 310, y: 290, w: 230, h: 190 },
  clock: { x: 60, y: 500, w: 230, h: 190 },
  map: { x: 310, y: 500, w: 230, h: 190 },
  kitchen: { x: 60, y: 710, w: 230, h: 190 },
  hall: { x: 310, y: 710, w: 230, h: 190 },
}

export const SHOTS: Record<string, Rect> = {
  ...ROOMS,
  house: { x: -10, y: 30, w: 620, h: 950 },
  door: { x: 452, y: 790, w: 60, h: 100 },
}

/** The scene's camera for a shot, framing `rect` in a `vw` × `vh` view. */
export function camera(rect: Rect, vw = 600, vh = 500, pad = 14) {
  const s = Math.min(vw / (rect.w + pad * 2), vh / (rect.h + pad * 2))
  return { s, x: vw / 2 - s * (rect.x + rect.w / 2), y: vh / 2 - s * (rect.y + rect.h / 2) }
}

/** The smallest shot that holds both rooms, for the glide between them. */
export function union(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }
}

function Floor({ w, h, check = false }: { w: number; h: number; check?: boolean }) {
  return (
    <>
      <rect x="0" y={h - 22} width={w} height="22" fill={check ? 'url(#wh-check)' : 'var(--inv-wood-light)'} />
      <rect x="0" y={h - 24} width={w} height="4" fill="var(--inv-wood)" />
    </>
  )
}

function Hall({ active }: { active: boolean }) {
  const { w, h } = ROOMS.hall
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-pink)" />
      <rect width={w} height={h - 22} fill="url(#wh-stripes)" />
      <Floor w={w} h={h} />
      <path d="M142 168 V96 a27 27 0 0 1 54 0 V168 Z" fill="var(--inv-lilac-deep)" />
      <path d="M149 168 V98 a20 20 0 0 1 40 0 V168 Z" fill="var(--inv-roof)" />
      <circle cx="182" cy="132" r="3.4" fill="var(--inv-gold)" />
      <path d="M160 92 h18 M169 83 v18" stroke="var(--inv-paper)" strokeWidth="2" opacity=".7" />
      <ellipse cx="120" cy="170" rx="46" ry="6" fill="var(--inv-rose)" opacity=".6" />
      <rect x="22" y="38" width="38" height="30" rx="4" fill="var(--inv-paper)" stroke="var(--inv-wood)" strokeWidth="3" />
      <path d="M30 62 l6 -10 l6 6 l5 -8 l6 12 Z" fill="var(--inv-leaf)" />
      <path d="M90 50 h36" stroke="var(--inv-wood)" strokeWidth="4" strokeLinecap="round" />
      <path d="M98 52 v8 M118 52 v8" stroke="var(--inv-wood)" strokeWidth="3" strokeLinecap="round" />
      <path d="M114 60 q4 14 -2 26 h10 q-4 -12 -8 -26" fill="var(--inv-rose)" />
      <Kitten look="hall" x={64} y={168} scale={0.9} wave={active} />
    </>
  )
}

function Clock({ active, hands }: { active: boolean; hands: { h: number; m: number } }) {
  const { w, h } = ROOMS.clock
  const hourAngle = ((hands.h % 12) + hands.m / 60) * 30
  const minuteAngle = hands.m * 6
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-butter)" />
      <rect width={w} height={h - 22} fill="url(#wh-dots)" />
      <Floor w={w} h={h} />
      <rect x="140" y="22" width="54" height="146" rx="8" fill="var(--inv-wood)" />
      <path d="M140 30 q27 -20 54 0" fill="var(--inv-wood)" />
      <circle cx="167" cy="56" r="21" fill="var(--inv-paper)" stroke="var(--inv-gold)" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => (
        <circle key={i} cx={167 + Math.sin((i * Math.PI) / 6) * 16} cy={56 - Math.cos((i * Math.PI) / 6) * 16} r={i % 3 === 0 ? 1.8 : 1} fill="var(--inv-ink)" />
      ))}
      <g>
        <path d={`M167 56 L${167 + Math.sin((hourAngle * Math.PI) / 180) * 10} ${56 - Math.cos((hourAngle * Math.PI) / 180) * 10}`} stroke="var(--inv-ink)" strokeWidth="3" strokeLinecap="round" />
        <path d={`M167 56 L${167 + Math.sin((minuteAngle * Math.PI) / 180) * 15} ${56 - Math.cos((minuteAngle * Math.PI) / 180) * 15}`} stroke="var(--inv-ink)" strokeWidth="2" strokeLinecap="round" />
      </g>
      <circle cx="167" cy="56" r="2.2" fill="var(--inv-rose)" />
      <rect x="150" y="86" width="34" height="70" rx="6" fill="var(--inv-wood-light)" />
      <g className="wh-pendulum">
        <path d="M167 88 V136" stroke="var(--inv-gold)" strokeWidth="2" />
        <circle cx="167" cy="138" r="8" fill="var(--inv-gold)" />
      </g>
      <circle cx="40" cy="40" r="14" fill="var(--inv-paper)" stroke="var(--inv-rose)" strokeWidth="3" />
      <path d="M40 40 V31 M40 40 L46 44" stroke="var(--inv-ink)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="96" cy="30" r="9" fill="var(--inv-paper)" stroke="var(--inv-leaf)" strokeWidth="2.5" />
      <path d="M96 30 V24 M96 30 L100 32" stroke="var(--inv-ink)" strokeWidth="1.5" strokeLinecap="round" />
      <Kitten look="clock" x={72} y={168} scale={0.9} wave={active} />
    </>
  )
}

function MapRoom({ active }: { active: boolean }) {
  const { w, h } = ROOMS.map
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-mint)" />
      <rect width={w} height={h - 22} fill="url(#wh-dots)" />
      <Floor w={w} h={h} />
      <rect x="92" y="20" width="124" height="86" rx="4" fill="var(--inv-peach)" stroke="var(--inv-wood)" strokeWidth="3" />
      <path d="M104 92 q14 -30 34 -18 q20 12 30 -10 q8 -18 30 -26" fill="none" stroke="var(--inv-rose)" strokeWidth="2.4" strokeDasharray="4 4" className={active ? 'wh-dash' : ''} />
      <path d="M100 98 l6 -8 l6 8 z" fill="var(--inv-roof)" />
      <path d="M198 40 c0 -8 12 -8 12 0 c0 6 -6 12 -6 12 s-6 -6 -6 -12 z" fill="var(--inv-rose)" className={active ? 'wh-pin' : ''} />
      <circle cx="204" cy="40" r="2.4" fill="var(--inv-paper)" />
      <path d="M118 36 q8 -6 16 0 M150 90 q10 -6 18 2" stroke="var(--inv-leaf)" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="184" cy="132" r="18" fill="var(--inv-skyroom)" stroke="var(--inv-wood)" strokeWidth="2.5" />
      <path d="M172 124 q8 4 6 12 q10 2 14 -6 M180 146 q6 -4 12 0" stroke="var(--inv-leaf)" strokeWidth="3" fill="none" />
      <path d="M184 150 v12 M174 166 h20" stroke="var(--inv-wood)" strokeWidth="4" strokeLinecap="round" />
      <Kitten look="map" x={60} y={168} scale={0.9} wave={active} />
    </>
  )
}

function Kitchen({ active, age }: { active: boolean; age: number }) {
  const { w, h } = ROOMS.kitchen
  const candles = Math.max(1, Math.min(9, age))
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-peach)" />
      <Floor w={w} h={h} check />
      <rect x="12" y="90" width="56" height="78" rx="6" fill="var(--inv-paper)" stroke="var(--inv-wood)" strokeWidth="2" />
      <rect x="20" y="114" width="40" height="30" rx="4" fill="var(--inv-glow)" className={active ? 'wh-oven' : ''} />
      <circle cx="26" cy="100" r="3" fill="var(--inv-rose)" />
      <circle cx="38" cy="100" r="3" fill="var(--inv-rose)" />
      <path d="M118 20 v14 M150 20 v10 M182 20 v16" stroke="var(--inv-wood)" strokeWidth="2" />
      <circle cx="118" cy="40" r="8" fill="var(--inv-wood)" />
      <circle cx="150" cy="34" r="6" fill="var(--inv-rose)" />
      <circle cx="182" cy="42" r="9" fill="var(--inv-wood)" />
      <rect x="124" y="124" width="100" height="44" fill="var(--inv-paper)" />
      <rect x="120" y="118" width="108" height="8" rx="3" fill="var(--inv-wood)" />
      <g transform="translate(174 118)">
        <rect x="-30" y="-22" width="60" height="22" rx="5" fill="var(--inv-pink-deep)" />
        <rect x="-22" y="-40" width="44" height="18" rx="5" fill="var(--inv-pink)" />
        <path d="M-30 -14 q7 6 15 0 q7 6 15 0 q7 6 15 0 q7 6 15 0" stroke="var(--inv-paper)" strokeWidth="2.4" fill="none" />
        {Array.from({ length: candles }, (_, i) => {
          const cx = -18 + (36 / Math.max(1, candles - 1)) * i
          return (
            <g key={i} transform={`translate(${candles === 1 ? 0 : cx} -40)`}>
              <rect x="-1.6" y="-12" width="3.2" height="12" fill="var(--inv-blue)" />
              <path className="wh-flame" style={{ animationDelay: `${i * 120}ms` }} d="M0 -21 q4 5 0 8 q-4 -3 0 -8 z" fill="var(--inv-gold)" />
            </g>
          )
        })}
      </g>
      <Kitten look="kitchen" x={94} y={168} scale={0.9} wave={active} />
    </>
  )
}

function Music({ active }: { active: boolean }) {
  const { w, h } = ROOMS.music
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-lilac)" />
      <rect width={w} height={h - 22} fill="url(#wh-stripes)" />
      <Floor w={w} h={h} />
      <path d="M6 14 Q60 34 115 14 Q170 34 224 14" fill="none" stroke="var(--inv-wood)" strokeWidth="1.5" />
      {[20, 46, 72, 98, 132, 158, 184, 210].map((x, i) => (
        <circle key={x} cx={x} cy={18 + (i % 4 === 0 || i % 4 === 3 ? 2 : 8)} r="4.4" fill={['var(--inv-gold)', 'var(--inv-rose)', 'var(--inv-leaf)', 'var(--inv-blue)'][i % 4]} className="wh-bulb" style={{ animationDelay: `${i * 180}ms` }} />
      ))}
      <rect x="128" y="82" width="90" height="86" rx="6" fill="var(--inv-roof-deep)" />
      <rect x="124" y="112" width="98" height="10" rx="3" fill="var(--inv-roof-deep)" />
      <rect x="128" y="122" width="90" height="14" fill="var(--inv-paper)" />
      {Array.from({ length: 8 }, (_, i) => <rect key={i} x={134 + i * 11} y="122" width="5" height="8" fill="var(--inv-ink)" />)}
      <rect x="136" y="90" width="74" height="16" rx="3" fill="var(--inv-paper)" opacity=".85" />
      <path d="M146 102 v-8 l8 -2 v8 M162 100 v-8 l10 -2 v9" stroke="var(--inv-ink)" strokeWidth="1.4" fill="none" />
      {active && (
        <g fill="var(--inv-roof-deep)">
          <text x="150" y="72" className="wh-note" fontSize="18">♪</text>
          <text x="176" y="66" className="wh-note" fontSize="15" style={{ animationDelay: '600ms' }}>♫</text>
          <text x="198" y="74" className="wh-note" fontSize="17" style={{ animationDelay: '1200ms' }}>♪</text>
        </g>
      )}
      <Kitten look="music" x={70} y={168} scale={0.9} wave={active} />
    </>
  )
}

function Garden({ active }: { active: boolean }) {
  const { w, h } = ROOMS.garden
  return (
    <>
      <rect width={w} height={h} fill="var(--inv-skyroom)" />
      {[0, 1, 2].map((i) => <rect key={i} x={14 + i * 72} y="14" width="62" height="96" rx="30" fill="var(--inv-sky)" stroke="var(--inv-paper)" strokeWidth="4" />)}
      <circle cx="196" cy="40" r="10" fill="var(--inv-gold)" opacity=".8" />
      <rect x="0" y={h - 22} width={w} height="22" fill="var(--inv-grass)" />
      <rect x="0" y={h - 24} width={w} height="4" fill="var(--inv-leaf)" />
      {[[36, 'var(--inv-rose)'], [186, 'var(--inv-gold)'], [212, 'var(--inv-lilac-deep)']].map(([x, c]) => (
        <g key={x as number} transform={`translate(${x} 168)`}>
          <path d="M0 0 V-46" stroke="var(--inv-leaf)" strokeWidth="3" />
          <ellipse cx="6" cy="-24" rx="6" ry="3" fill="var(--inv-leaf)" />
          <g className="wh-sway">
            {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="-54" rx="4" ry="7" transform={`rotate(${a} 0 -46)`} fill={c as string} />)}
            <circle cx="0" cy="-46" r="4" fill="var(--inv-butter)" />
          </g>
        </g>
      ))}
      <path d="M150 168 l6 -24 h22 l6 24 z" fill="var(--inv-fur-ginger)" opacity=".8" />
      <path d="M158 144 q9 -20 18 0" fill="var(--inv-leaf)" />
      <g className={active ? 'wh-flutter' : ''} transform="translate(80 60)">
        <ellipse cx="-5" cy="0" rx="6" ry="8" fill="var(--inv-rose)" />
        <ellipse cx="5" cy="0" rx="6" ry="8" fill="var(--inv-lilac-deep)" />
        <path d="M0 -6 V7" stroke="var(--inv-ink)" strokeWidth="1.6" />
      </g>
      <Kitten look="garden" x={104} y={168} scale={0.9} wave={active} />
    </>
  )
}

function Bedroom({ active }: { active: boolean }) {
  return (
    <>
      <path d="M96 274 L300 116 L504 274 Z" fill="var(--inv-skyroom)" />
      <path d="M96 274 L300 116 L504 274 Z" fill="url(#wh-dots)" />
      <circle cx="300" cy="186" r="26" fill="var(--inv-sky-deep)" stroke="var(--inv-paper)" strokeWidth="5" />
      <path d="M306 172 a14 14 0 1 0 6 22 a11 11 0 1 1 -6 -22 z" fill="var(--inv-butter)" />
      <circle cx="288" cy="178" r="1.6" fill="var(--inv-paper)" />
      <circle cx="294" cy="198" r="1.2" fill="var(--inv-paper)" />
      <rect x="96" y="254" width="408" height="20" fill="var(--inv-wood-light)" />
      <rect x="96" y="252" width="408" height="4" fill="var(--inv-wood)" />
      <rect x="196" y="214" width="150" height="40" rx="8" fill="var(--inv-pink-deep)" />
      <rect x="190" y="200" width="12" height="54" rx="4" fill="var(--inv-wood)" />
      <rect x="340" y="214" width="12" height="40" rx="4" fill="var(--inv-wood)" />
      <rect x="206" y="206" width="36" height="16" rx="8" fill="var(--inv-paper)" />
      <rect x="370" y="226" width="30" height="28" rx="4" fill="var(--inv-wood)" />
      <g transform="translate(385 218)">
        <rect x="-11" y="-8" width="22" height="15" rx="2" fill="var(--inv-paper)" stroke="var(--inv-rose)" strokeWidth="1.5" />
        <path d="M-11 -8 L0 1 L11 -8" stroke="var(--inv-rose)" strokeWidth="1.5" fill="none" />
      </g>
      <Kitten look="bedroom" x={262} y={218} scale={0.78} wave={active} />
      {active && (
        <g fill="var(--inv-roof-deep)" fontWeight="700">
          <text x="296" y="136" className="wh-note" fontSize="14">z</text>
          <text x="310" y="130" className="wh-note" fontSize="11" style={{ animationDelay: '700ms' }}>z</text>
        </g>
      )}
    </>
  )
}

function Facade({ house, opening }: { house: string; opening: boolean }) {
  const windows = Object.entries(ROOMS).filter(([id]) => id !== 'hall' && id !== 'bedroom')
  return (
    <g className={`wh-facade ${opening ? 'is-opening' : ''}`}>
      <rect x="40" y="270" width="520" height="650" fill="var(--inv-pink)" />
      <rect x="40" y="270" width="520" height="650" fill="url(#wh-stripes)" />
      <path d="M96 274 L300 116 L504 274 Z" fill="var(--inv-pink)" />
      <circle cx="300" cy="196" r="30" fill="var(--inv-glow)" stroke="var(--inv-paper)" strokeWidth="6" />
      <path d="M300 166 V226 M270 196 H330" stroke="var(--inv-paper)" strokeWidth="4" />
      {windows.map(([id, r]) => (
        <g key={id}>
          <rect x={r.x + r.w / 2 - 44} y={r.y + 40} width="88" height="100" rx="44" fill="var(--inv-glow)" stroke="var(--inv-paper)" strokeWidth="6" />
          <path d={`M${r.x + r.w / 2} ${r.y + 44} V${r.y + 138} M${r.x + r.w / 2 - 42} ${r.y + 92} H${r.x + r.w / 2 + 42}`} stroke="var(--inv-paper)" strokeWidth="4" />
          <rect x={r.x + r.w / 2 - 50} y={r.y + 140} width="100" height="14" rx="4" fill="var(--inv-paper)" />
          {[0, 1, 2, 3].map((k) => <circle key={k} cx={r.x + r.w / 2 - 33 + k * 22} cy={r.y + 138} r="7" fill={k % 2 ? 'var(--inv-rose)' : 'var(--inv-gold)'} />)}
        </g>
      ))}
      <rect x={ROOMS.kitchen.x + 71} y={ROOMS.kitchen.y + 40} width="88" height="100" rx="44" fill="var(--inv-glow)" stroke="var(--inv-paper)" strokeWidth="6" />
      <path d="M447 900 V806 a35 35 0 0 1 70 0 V900 Z" fill="var(--inv-lilac-deep)" />
      <path d="M456 900 V808 a26 26 0 0 1 52 0 V900 Z" fill="var(--inv-roof)" />
      <circle cx="498" cy="856" r="4.5" fill="var(--inv-gold)" />
      <path d="M470 824 q12 -12 24 0 q-12 14 -24 0 z" fill="var(--inv-rose)" opacity=".8" />
      <rect x="340" y="740" width="90" height="34" rx="10" fill="var(--inv-paper)" />
      <text x="385" y="763" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--inv-roof-deep)" className="wh-sign">{house}</text>
    </g>
  )
}

/** The whole house; rooms are buttons when `onRoom` is given. */
export function House({ active, open, opening, age, hands, house, onRoom, roomLabel }: {
  active: string | null
  open: boolean
  opening: boolean
  age: number
  hands: { h: number; m: number }
  house: string
  onRoom?: (id: string) => void
  roomLabel: (id: string) => string
}) {
  const room = (id: string, body: React.ReactNode) => {
    const r = ROOMS[id]
    const press = onRoom && open ? () => onRoom(id) : undefined
    return (
      <g
        key={id}
        transform={id === 'bedroom' ? undefined : `translate(${r.x} ${r.y})`}
        className={`wh-room ${active === id ? 'is-active' : ''} ${press ? 'is-pressable' : ''}`}
        onClick={press}
        role={press ? 'button' : undefined}
        tabIndex={press ? 0 : undefined}
        aria-label={press ? roomLabel(id) : undefined}
        onKeyDown={press ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), press()) : undefined}
      >
        {id !== 'bedroom' && <clipPath id={`wh-clip-${id}`}><rect width={r.w} height={r.h} /></clipPath>}
        <g clipPath={id === 'bedroom' ? undefined : `url(#wh-clip-${id})`}>{body}</g>
      </g>
    )
  }
  return (
    <g>
      <defs>
        <pattern id="wh-dots" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="9" cy="9" r="1.8" fill="var(--inv-paper)" opacity=".55" />
        </pattern>
        <pattern id="wh-stripes" width="16" height="16" patternUnits="userSpaceOnUse">
          <rect width="8" height="16" fill="var(--inv-paper)" opacity=".28" />
        </pattern>
        <pattern id="wh-check" width="20" height="20" patternUnits="userSpaceOnUse">
          <rect width="20" height="20" fill="var(--inv-paper)" />
          <rect width="10" height="10" fill="var(--inv-rose)" opacity=".45" />
          <rect x="10" y="10" width="10" height="10" fill="var(--inv-rose)" opacity=".45" />
        </pattern>
      </defs>
      {[[-70, 120, 1], [640, 210, 0.8], [-40, 560, 0.9], [660, 640, 1.1], [520, 40, 0.7]].map(([x, y, s]) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y}) scale(${s})`}><g className="wh-cloud">
          <ellipse cx="0" cy="0" rx="46" ry="18" fill="var(--inv-cloud)" />
          <ellipse cx="-18" cy="-12" rx="22" ry="16" fill="var(--inv-cloud)" />
          <ellipse cx="14" cy="-16" rx="26" ry="20" fill="var(--inv-cloud)" />
        </g></g>
      ))}
      <rect x="-400" y="918" width="1400" height="300" fill="var(--inv-grass)" />
      <path d="M-400 918 H1000" stroke="var(--inv-leaf)" strokeWidth="4" />
      <rect x="410" y="86" width="34" height="90" fill="var(--inv-frame)" />
      <rect x="404" y="80" width="46" height="12" rx="3" fill="var(--inv-roof-deep)" />
      <path d="M16 290 L300 46 L584 290 Z" fill="var(--inv-roof)" stroke="var(--inv-roof-deep)" strokeWidth="6" strokeLinejoin="round" />
      {Array.from({ length: 9 }, (_, i) => <circle key={i} cx={40 + i * 65} cy="292" r="12" fill="var(--inv-roof-deep)" />)}
      <rect x="40" y="270" width="520" height="650" fill="var(--inv-frame)" />
      <rect x="28" y="904" width="544" height="20" rx="6" fill="var(--inv-roof-deep)" />
      {room('bedroom', <Bedroom active={active === 'bedroom'} />)}
      {room('music', <Music active={active === 'music'} />)}
      {room('garden', <Garden active={active === 'garden'} />)}
      {room('clock', <Clock active={active === 'clock'} hands={hands} />)}
      {room('map', <MapRoom active={active === 'map'} />)}
      {room('kitchen', <Kitchen active={active === 'kitchen'} age={age} />)}
      {room('hall', <Hall active={active === 'hall'} />)}
      {!open && <Facade house={house} opening={opening} />}
      {[60, 120, 470, 540].map((x, i) => (
        <g key={x} transform={`translate(${x} 930)`}>
          <path d="M0 0 V-14" stroke="var(--inv-leaf)" strokeWidth="2.5" />
          <circle cx="0" cy="-17" r="5" fill={i % 2 ? 'var(--inv-rose)' : 'var(--inv-gold)'} />
        </g>
      ))}
    </g>
  )
}

/** The scene's motion, shared by both pages. */
export const SCENE_CSS = `
.wh-kitten .wh-bob { animation: wh-bob 3.2s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
.wh-kitten .wh-tail { transform-box: fill-box; transform-origin: 0% 100%; animation: wh-tail 2.4s ease-in-out infinite; }
.wh-kitten .wh-eyes { transform-box: fill-box; transform-origin: 50% 50%; animation: wh-blink 5s infinite; }
.wh-kitten .wh-arm { transform-box: fill-box; transform-origin: 100% 100%; opacity: 0; transition: opacity .3s; }
.wh-kitten.is-wave .wh-arm { opacity: 1; animation: wh-wave .9s ease-in-out infinite; }
.wh-pendulum { transform-box: fill-box; transform-origin: 50% 0%; animation: wh-swing 2s ease-in-out infinite; }
.wh-flame { transform-box: fill-box; transform-origin: 50% 100%; animation: wh-flicker .5s ease-in-out infinite alternate; }
.wh-bulb { animation: wh-twinkle 1.6s ease-in-out infinite alternate; }
.wh-note { animation: wh-float 2.2s ease-out infinite; opacity: 0; }
.wh-sway { transform-box: fill-box; transform-origin: 50% 100%; animation: wh-sway 3s ease-in-out infinite; }
.wh-flutter { animation: wh-flutter 4s ease-in-out infinite; }
.wh-dash { animation: wh-dash 1.2s linear infinite; }
.wh-pin { transform-box: fill-box; transform-origin: 50% 100%; animation: wh-pin 1s ease-in-out infinite alternate; }
.wh-oven { animation: wh-twinkle 1.4s ease-in-out infinite alternate; }
.wh-cloud { animation: wh-drift 14s ease-in-out infinite alternate; }
.wh-room.is-pressable { cursor: pointer; }
.wh-room.is-pressable:focus { outline: none; }
.wh-room.is-pressable:focus-visible > g { filter: drop-shadow(0 0 4px var(--inv-cta)); }
.wh-facade { transform-box: fill-box; transform-origin: 0% 50%; }
.wh-facade.is-opening { animation: wh-hinge 1s cubic-bezier(.6, 0, .4, 1) forwards; }
.wh-sign { font-family: 'Fredoka', system-ui, sans-serif; }
@keyframes wh-bob { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.975); } }
@keyframes wh-tail { 0%, 100% { transform: rotate(0); } 50% { transform: rotate(14deg); } }
@keyframes wh-blink { 0%, 92%, 100% { transform: scaleY(1); } 95% { transform: scaleY(.1); } }
@keyframes wh-wave { 0%, 100% { transform: rotate(-14deg); } 50% { transform: rotate(16deg); } }
@keyframes wh-swing { 0%, 100% { transform: rotate(8deg); } 50% { transform: rotate(-8deg); } }
@keyframes wh-flicker { from { transform: scale(1, 1); } to { transform: scale(.8, 1.15); } }
@keyframes wh-twinkle { from { opacity: .55; } to { opacity: 1; } }
@keyframes wh-float { 0% { opacity: 0; transform: translateY(6px); } 25% { opacity: 1; } 100% { opacity: 0; transform: translateY(-22px); } }
@keyframes wh-sway { 0%, 100% { transform: rotate(-6deg); } 50% { transform: rotate(6deg); } }
@keyframes wh-flutter { 0%, 100% { transform: translate(80px, 60px); } 25% { transform: translate(110px, 40px) rotate(10deg); } 50% { transform: translate(140px, 70px); } 75% { transform: translate(100px, 84px) rotate(-10deg); } }
@keyframes wh-dash { to { stroke-dashoffset: -16; } }
@keyframes wh-pin { from { transform: translateY(0); } to { transform: translateY(-5px); } }
@keyframes wh-drift { from { transform: translateX(-12px); } to { transform: translateX(12px); } }
@keyframes wh-hinge { 0% { transform: scaleX(1) skewY(0); opacity: 1; } 70% { transform: scaleX(.12) skewY(-10deg); opacity: 1; } 100% { transform: scaleX(0) skewY(-12deg); opacity: 0; } }
`
