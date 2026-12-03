import * as React from 'react'
import { Card, type Style } from './Card'
import { shrinkPhoto } from './photo'
import { play, stop } from './sound'
import { LENGTH, MAX_PHOTOS, MIN_PHOTOS } from '../film.mdx/src/timeline'
import type { Mood } from '../film.mdx/src/tunes'
import sledding from '../film.mdx/photos/sledding.svg'
import baking from '../film.mdx/photos/baking.svg'
import tree from '../film.mdx/photos/tree.svg'
import snowman from '../film.mdx/photos/snowman.svg'
import gifts from '../film.mdx/photos/gifts.svg'
import carols from '../film.mdx/photos/carols.svg'

type Scene = 'sledding' | 'baking' | 'tree' | 'snowman' | 'gifts' | 'carols'
const SCENES: Record<Scene, string> = { sledding, baking, tree, snowman, gifts, carols }
const STYLES: Style[] = ['snow-globe', 'fireplace', 'gold-night']
const MOODS: Mood[] = ['bells', 'cozy', 'quiet']

interface Row { id: string; scene: Scene | null; image: string | null; caption: string | null }
export interface CardData { family: string | null; greeting: string | null; wish: string | null; style: Style | null; mood: Mood | null; photos: Row[] }
/** Applies a change to the card; answers whether it was kept. */
export type Change = (fn: (d: CardData) => void) => Promise<boolean>

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const ICONS = {
  replay: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5',
  soundOn: 'M11 5 6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
  soundOff: 'M11 5 6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6',
  add: 'M12 5v14M5 12h14',
  swap: 'M4 7h13l-3-3M20 17H7l3 3',
  remove: 'M18 6 6 18M6 6l12 12',
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
}

/**
 * The page: the editor on one side, the live card on the other. `w` holds the page's words; `card`
 * is the store's data (or its start while it opens) as shown, with its translated fields.
 */
export function ChristmasCard({ w, card, canEdit, change }: { w: any; card: CardData; canEdit: boolean; change: Change }) {
  const data = card
  // Photos the store would not keep (too large, or a read-only copy): shown here until the page closes.
  const [local, setLocal] = React.useState<Record<string, string>>({})
  const [note, setNote] = React.useState<{ text: string; warn?: boolean } | null>(null)

  // Text boxes keep their own draft and send it a moment after typing stops.
  const [draft, setDraft] = React.useState({ family: data.family ?? '', greeting: data.greeting ?? '', wish: data.wish ?? '' })
  const typing = React.useRef(false)
  React.useEffect(() => {
    if (!typing.current) setDraft({ family: data.family ?? '', greeting: data.greeting ?? '', wish: data.wish ?? '' })
  }, [data.family, data.greeting, data.wish])
  React.useEffect(() => {
    if (!typing.current) return
    const id = setTimeout(() => {
      typing.current = false
      void change((d) => { d.family = draft.family; d.greeting = draft.greeting; d.wish = draft.wish })
    }, 450)
    return () => clearTimeout(id)
  }, [draft, change])
  const type = (field: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement>) => {
    typing.current = true
    setDraft((d) => ({ ...d, [field]: e.target.value }))
  }

  const style = (data.style ?? 'snow-globe') as Style
  const mood = (data.mood ?? 'bells') as Mood
  const rows = (data.photos ?? []).slice(0, MAX_PHOTOS)
  const photos = rows.map((row) => ({
    id: row.id,
    src: local[row.id] || row.image || SCENES[(row.scene ?? 'tree') as Scene],
    caption: row.caption ?? '',
  }))

  // The card restarts when its look or its photos change, and from the Replay button.
  const [run, setRun] = React.useState(0)
  const started = React.useRef(Date.now())
  const shape = `${style}|${photos.map((p) => p.id + p.src.length).join(',')}`
  React.useEffect(() => setRun((r) => r + 1), [shape])
  React.useEffect(() => { started.current = Date.now() }, [run])

  // Sound stays off until the person turns it on.
  const [sound, setSound] = React.useState(false)
  React.useEffect(() => {
    if (!sound) return stop()
    const elapsed = (Date.now() - started.current) / 1000
    if (elapsed < LENGTH - 1) play(mood, elapsed, LENGTH)
    return stop
  }, [sound, mood, run])

  const file = React.useRef<HTMLInputElement>(null)
  const target = React.useRef<string | null>(null)
  const pick = (rowId: string | null) => {
    target.current = rowId
    file.current?.click()
  }
  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].filter((f) => f.type.startsWith('image/'))
    e.target.value = ''
    if (!files.length) return
    setNote({ text: w.photoWorking })
    let kept = true
    const used = new Set(rows.map((r) => r.scene))
    const free = (Object.keys(SCENES) as Scene[]).filter((s) => !used.has(s))
    let room = MAX_PHOTOS - rows.length
    for (const [i, f] of files.entries()) {
      let image: string
      try { image = await shrinkPhoto(f) } catch { setNote({ text: w.photoUnreadable, warn: true }); continue }
      const replace = i === 0 ? target.current : null
      if (!replace && room <= 0) break
      const id = replace ?? `p${Date.now().toString(36)}${i}`
      const ok = replace
        ? await change((d) => { const r = d.photos.find((p) => p.id === replace); if (r) r.image = image })
        : await change((d) => { d.photos.push({ id, scene: free.shift() ?? 'tree', image, caption: '' }) })
      if (!replace) room -= 1
      if (!ok) {
        kept = false
        if (replace) setLocal((m) => ({ ...m, [id]: image }))
      }
    }
    setNote(kept ? { text: w.photoAdded } : { text: w.photoNotSaved, warn: true })
  }

  const caption = (id: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    void change((d) => { const r = d.photos.find((p) => p.id === id); if (r) r.caption = value })
  }

  const label = `${draft.greeting} ${draft.family}. ${draft.wish}`

  return (
    <div className="xc">
      <header className="xc-hero">
        <p className="xc-eyebrow">{w.eyebrow}</p>
        <h1 className="xc-h1">{w.headline} <em>{w.headlineEm}</em></h1>
        <p className="xc-lead">{w.lead}</p>
      </header>
      <div className="xc-wrap">
        <div className="xc-stagecol">
          <Card key={run} family={draft.family} greeting={draft.greeting} wish={draft.wish} style={style} photos={photos} label={label} />
          <div className="xc-bar">
            <button type="button" className="xc-btn primary" onClick={() => setRun((r) => r + 1)}><Icon d={ICONS.replay} />{w.replay}</button>
            <button type="button" className="xc-btn" aria-pressed={sound} onClick={() => setSound((v) => !v)}>
              <Icon d={sound ? ICONS.soundOn : ICONS.soundOff} />{sound ? w.soundOn : w.soundOff}
            </button>
          </div>
        </div>

        <div className="xc-panel">
          <section className="xc-step">
            <div className="xc-label"><b>1</b>{w.stepWords}</div>
            <div className="xc-row">
              <label><span className="sr">{w.greetingLabel}</span><input className="xc-input" value={draft.greeting} onChange={type('greeting')} placeholder={w.greetingLabel} disabled={!canEdit} maxLength={40} /></label>
              <label><span className="sr">{w.familyLabel}</span><input className="xc-input" value={draft.family} onChange={type('family')} placeholder={w.familyLabel} disabled={!canEdit} maxLength={36} /></label>
            </div>
            <label><span className="sr">{w.wishLabel}</span><input className="xc-input" value={draft.wish} onChange={type('wish')} placeholder={w.wishLabel} disabled={!canEdit} maxLength={60} /></label>
          </section>

          <section className="xc-step">
            <div className="xc-label"><b>2</b>{w.stepPhotos}</div>
            <p className="xc-hint">{w.photosHint}</p>
            <div className="xc-photos">
              {rows.map((row) => {
                const own = Boolean(local[row.id] || row.image)
                return (
                  <div key={row.id} className="xc-slot">
                    <img src={local[row.id] || row.image || SCENES[(row.scene ?? 'tree') as Scene]} alt={row.caption ?? ''} />
                    {own ? null : <span className="tag">{w.drawing}</span>}
                    {canEdit ? (
                      <div className="tools">
                        <button type="button" className="xc-icon" title={w.usePhoto} aria-label={w.usePhoto} onClick={() => pick(row.id)}><Icon d={ICONS.swap} /></button>
                        {own ? <button type="button" className="xc-icon" title={w.backToDrawing} aria-label={w.backToDrawing}
                          onClick={() => { setLocal((m) => { const { [row.id]: _, ...rest } = m; return rest }); void change((d) => { const r = d.photos.find((p) => p.id === row.id); if (r) r.image = '' }) }}><Icon d={ICONS.undo} /></button> : null}
                        {rows.length > MIN_PHOTOS ? <button type="button" className="xc-icon" title={w.removePhoto} aria-label={w.removePhoto}
                          onClick={() => void change((d) => { d.photos = d.photos.filter((p) => p.id !== row.id) })}><Icon d={ICONS.remove} /></button> : null}
                      </div>
                    ) : null}
                    <input className="cap" defaultValue={row.caption ?? ''} key={row.caption ?? ''} onBlur={caption(row.id)} aria-label={w.captionLabel} disabled={!canEdit} maxLength={22} />
                  </div>
                )
              })}
              {canEdit && rows.length < MAX_PHOTOS ? (
                <button type="button" className="xc-add" onClick={() => pick(null)}><Icon d={ICONS.add} />{w.addPhotos}</button>
              ) : null}
            </div>
            <input ref={file} type="file" accept="image/*" multiple hidden onChange={onFiles} />
            {note ? <p className={note.warn ? 'xc-note warn' : 'xc-note'} role="status">{note.text}</p> : null}
          </section>

          <section className="xc-step">
            <div className="xc-label"><b>3</b>{w.stepStyle}</div>
            <div className="xc-chips" role="radiogroup" aria-label={w.stepStyle}>
              {STYLES.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={style === s} className="xc-chip" data-style={s} disabled={!canEdit}
                  onClick={() => void change((d) => { d.style = s })}>
                  <span className="xc-swatch" aria-hidden="true" />
                  {w.styles[s]}
                </button>
              ))}
            </div>
          </section>

          <section className="xc-step">
            <div className="xc-label"><b>4</b>{w.stepMusic}</div>
            <div className="xc-chips" role="radiogroup" aria-label={w.stepMusic}>
              {MOODS.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={mood === m} className="xc-chip" disabled={!canEdit}
                  onClick={() => { void change((d) => { d.mood = m }); setSound(true) }}>
                  {w.moods[m]}<small>{w.songs[m]}</small>
                </button>
              ))}
            </div>
          </section>

          <section className="xc-share">
            <h3>{w.sendTitle}</h3>
            <ol>
              <li>{w.sendLink}</li>
              <li>{w.sendVideo} <a href="film.mdx/">{w.videoLink}</a></li>
              <li>{w.sendOwn}</li>
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
