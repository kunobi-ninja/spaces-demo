import * as React from 'react'
import { HERO, LENGTH, MOMENTS, PULL, STAGE, MONTAGE, montageAt, photoAt, polaroidTall, slot } from '../film.mdx/src/timeline'

export type Style = 'snow-globe' | 'fireplace' | 'gold-night'
export interface CardPhoto {
  id: string
  src: string
  caption: string
}
export interface CardProps {
  family: string
  greeting: string
  wish: string
  style: Style
  photos: CardPhoto[]
  label: string
}

/** A repeatable pseudo-random sequence, so the snow falls the same way every time. */
function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

const FLAKES = (() => {
  const r = seeded(7)
  return Array.from({ length: 38 }, () => ({
    left: r() * 100,
    size: 0.7 + r() * 1.7,
    duration: 7 + r() * 8,
    delay: -r() * 14,
    drift: (r() - 0.5) * 18,
    opacity: 0.45 + r() * 0.5,
  }))
})()

const LIGHTS = [
  [38, 34], [58, 30], [66, 40], [30, 60], [48, 64], [70, 58], [80, 68], [20, 92], [40, 98], [60, 96], [84, 100], [12, 104],
]

const s = (t: number) => `${t}s`

function Tree() {
  const tiers = [
    { at: MOMENTS.tree, points: '50,40 98,108 2,108', shade: '50,40 98,108 50,108' },
    { at: MOMENTS.tree + 0.35, points: '50,20 86,72 14,72', shade: '50,20 86,72 50,72' },
    { at: MOMENTS.tree + 0.7, points: '50,4 76,42 24,42', shade: '50,4 76,42 50,42' },
  ]
  return (
    <div className="xc-tree" aria-hidden="true">
      <svg viewBox="0 0 100 120">
        <rect className="trunk tier" x="44" y="104" width="12" height="16" rx="1.5" style={{ animationDelay: s(MOMENTS.tree - 0.2) }} />
        {tiers.map((tier) => (
          <g key={tier.points} className="tier" style={{ animationDelay: s(tier.at) }}>
            <polygon className="pine" points={tier.points} />
            <polygon className="pine2" points={tier.shade} opacity="0.55" />
          </g>
        ))}
        {LIGHTS.map(([x, y], i) => (
          <circle key={i} className="light" cx={x} cy={y} r="1.6" fill={i % 3 === 0 ? 'var(--xmas-red)' : i % 3 === 1 ? 'var(--xmas-gold)' : 'var(--accent)'}
            style={{ animationDelay: s(MOMENTS.lights + (i % 4) * 0.25), animationDuration: s(1 + (i % 5) * 0.2) }} />
        ))}
        <circle className="burst" cx="50" cy="4" r="9" style={{ animationDelay: s(MOMENTS.star + 0.2) }} opacity="0" />
        <path className="star" d="M50 -4 l2.6 5.4 5.9 .8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -.8z" style={{ animationDelay: s(MOMENTS.star) }} />
      </svg>
    </div>
  )
}

function Polaroid({ photo }: { photo: CardPhoto }) {
  return (
    <div className="xc-polaroid">
      <img src={photo.src} alt="" draggable={false} />
      <figcaption>{photo.caption}</figcaption>
    </div>
  )
}

/** The animated card: snow, the family name, the tree, each photo shown big and flying onto it as a hanging polaroid, a quick montage of them all, the wish. */
export function Card({ family, greeting, wish, style, photos, label }: CardProps) {
  const n = photos.length
  return (
    <div className="xc-card" data-style={style} role="img" aria-label={label}>
      <div className="xc-glow" />
      {style === 'snow-globe' ? <div className="xc-globe" /> : null}
      <div className="xc-progress"><i style={{ animationDuration: s(LENGTH) }} /></div>
      <div className="xc-world" style={{ animationDelay: s(MOMENTS.wish - 0.6), transformOrigin: `50% ${PULL.y * 100}cqw`, ['--pull' as string]: PULL.scale }}>
      <div className="xc-ground" />
      <Tree />
      {photos.map((photo, i) => {
        const p = slot(i, n)
        return (
          <figure key={photo.id} className="xc-photo"
            style={{ left: `${(p.x - p.w / 2) * 100}cqw`, top: `${p.y * 100}cqw`, width: `${p.w * 100}cqw`, margin: 0, animationDelay: s(photoAt(i, n) + HERO.hold + HERO.fly), ['--tilt' as string]: `${p.tilt}deg` }}>
            <div className="swing" style={{ animationDelay: s(-i * 0.7) }}>
              <span className="string" />
              <span className="bow" />
              <Polaroid photo={photo} />
            </div>
          </figure>
        )
      })}
      </div>
      {photos.map((photo, i) => {
        // The photo big in the middle, then flying to where it hangs: the hanging one appears as it lands.
        const p = slot(i, n)
        const scale = STAGE.w / p.w
        const dx = (0.5 - p.x) * 100
        const dy = (STAGE.y - (p.y + polaroidTall(p.w) / 2)) * 100
        return (
          <div key={photo.id} className="xc-hero" aria-hidden="true"
            style={{ left: `${(p.x - p.w / 2) * 100}cqw`, top: `${p.y * 100}cqw`, width: `${p.w * 100}cqw`, animationDelay: s(photoAt(i, n)), animationDuration: s(HERO.hold + HERO.fly),
              ['--dx' as string]: `${dx}cqw`, ['--dy' as string]: `${dy}cqw`, ['--k' as string]: scale, ['--tilt' as string]: `${p.tilt}deg` }}>
            <Polaroid photo={photo} />
          </div>
        )
      })}
      <div className="xc-montage" aria-hidden="true">
        <div className="xc-dim" style={{ animationDelay: s(MOMENTS.montage), animationDuration: s(MONTAGE) }} />
        {photos.map((photo, i) => {
          const m = montageAt(i, n)
          return (
            <div key={photo.id} className="xc-shot" style={{ animationDelay: s(m.at), animationDuration: s(m.len), ['--tilt' as string]: `${i % 2 ? 3 : -3}deg` }}>
              <Polaroid photo={photo} />
            </div>
          )
        })}
        {photos.map((photo, i) => <i key={photo.id} className="xc-flash" style={{ animationDelay: s(montageAt(i, n).at) }} />)}
      </div>
      {FLAKES.map((f, i) => (
        <span key={i} className="xc-flake" style={{ left: `${f.left}%`, width: `${f.size}cqw`, height: `${f.size}cqw`, opacity: f.opacity, zIndex: i % 3 === 0 ? 5 : 0,
          animationDuration: s(f.duration), animationDelay: s(f.delay), ['--drift' as string]: `${f.drift}cqw` }} />
      ))}
      <div className="xc-title">
        <div className="xc-greet">{greeting}</div>
        <div className={family.length > 20 ? 'xc-family long' : 'xc-family'}>{family}</div>
        <div className="xc-rule" />
      </div>
      <div className="xc-wish" style={{ animationDelay: s(MOMENTS.wish) }}>
        <p><span className="shine">{wish}</span></p>
      </div>
    </div>
  )
}
