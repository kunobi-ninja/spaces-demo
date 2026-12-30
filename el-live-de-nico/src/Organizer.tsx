import * as React from 'react'
import * as c from './classroom.ts'
import { buildReport } from './report.ts'
import { endHolders, roundLocks } from './round.ts'
import { teamWatch, trackDwell } from './teacher.ts'
import { useOrganizer } from './useOrganizer'
import { Setup } from './Setup'
import { Race, SPOT_OF } from './Race'
import { Private, type Dwell } from './Private'
import { ReportView, SavedList, useSavedReports } from './ReportView'
import { Icon } from './Icons'
import { Dialog, SimBar } from './Bits'
import { FAST } from './sim.ts'
import type { Session } from './Game'
import type { Palette } from './palette'
import type { LiveData, Words } from './types'

/*
 * The teacher's screen (organizer mode). Before a round: the setup (level, minutes, teams, moving students).
 * During it: the race, safe for the projector, or the private view with names and tries. After it: the final
 * race, the report and a new round. Views with names (private, report, saved reports) ask first, on a wide
 * screen, because that screen may be the projector; each time the teacher goes back to the race they close.
 * The view in use is kept for a reload of this tab. Over a simulated class (`sim`, see SimClass.tsx) the same
 * screen shows with a strip that says so, the speed, the way out, and no saving.
 */

export type OrgView = 'race' | 'private' | 'report' | 'saved'
const PRIVATE: readonly OrgView[] = ['private', 'report', 'saved']
const VIEW_KEY = 'el-live-de-nico:org-view'
const SIM_VIEW_KEY = `${VIEW_KEY}:sim`

/** Forgets the simulated class's view, so a new one starts at its setup without asking. */
export function forgetSimView() {
  try {
    sessionStorage.removeItem(SIM_VIEW_KEY)
  } catch {}
}

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  room: Session
  st: Record<string, unknown>
  stage: c.Stage | null
  /** Students here, and everyone with a `p.<id>`: the organizer is in neither. */
  players: c.Player[]
  everyone: c.Player[]
  moves: Record<string, string>
  present: string[] | null
  me: string | undefined
  roomNow: () => number
  now: number
  limit: number
  penalty: number
  maxHints: number
  /** A simulated class: its speed and the way back to the real room. */
  sim?: SimControls
  /** Offered while no student is in: start a simulated class. */
  onSimulate?: () => void
}

export interface SimControls {
  speed: number
  onSpeed: (speed: number) => void
  onExit: () => void
  /** Real students in the real room meanwhile. */
  students: number
}

/** A phone or a narrow window: not the projector, so private views open without asking. */
function useNarrow() {
  const query = '(max-width: 719px)'
  const [narrow, setNarrow] = React.useState(() => typeof matchMedia === 'function' && matchMedia(query).matches)
  React.useEffect(() => {
    if (typeof matchMedia !== 'function') return
    const m = matchMedia(query)
    const on = () => setNarrow(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return narrow
}

function storedView(key: string): OrgView {
  try {
    const v = sessionStorage.getItem(key)
    return v === 'private' || v === 'report' || v === 'saved' ? v : 'race'
  } catch {
    return 'race'
  }
}

export function Organizer(props: Props) {
  const { data, w, p, locale, room, st, stage, players, everyone, present, me, now, limit, penalty, maxHints, sim } = props
  // A simulated class keeps its own view, so leaving it does not bring a private view to the real one.
  const viewKey = sim ? SIM_VIEW_KEY : VIEW_KEY
  const org = useOrganizer({ data, room, me, present, roomNow: props.roomNow, limit, penalty })
  const narrow = useNarrow()
  const saved = useSavedReports()

  // A view with names asks first on a wide screen, also when it comes back after a reload.
  const [view, setViewState] = React.useState<OrgView>('race')
  const [asking, setAsking] = React.useState<OrgView | null>(() => storedView(viewKey) === 'race' ? null : storedView(viewKey))
  const [savedKey, setSavedKey] = React.useState<string | null>(null)
  const [preparing, setPreparing] = React.useState(false)
  const [endAsk, setEndAsk] = React.useState(false)
  const keep = (v: OrgView) => {
    try {
      sessionStorage.setItem(viewKey, v)
    } catch {}
  }
  const show = (v: OrgView) => {
    setAsking(null)
    if (PRIVATE.includes(v) && !narrow && view !== v && !PRIVATE.includes(view)) return setAsking(v)
    setViewState(v)
    keep(v)
  }
  React.useEffect(() => {
    if (asking && narrow) show(asking)
  }, [asking, narrow]) // eslint-disable-line react-hooks/exhaustive-deps
  const confirm = () => {
    if (!asking) return
    setViewState(asking)
    keep(asking)
    setAsking(null)
  }
  // "Not now": the view on screen stays, and so does what a reload comes back to.
  const decline = () => {
    setAsking(null)
    keep(view)
  }

  const phase = stage?.phase ?? 'lobby'
  const isRunning = phase === 'play' || phase === 'paused'
  const ended = phase === 'end'
  const counting = phase === 'play' && !!stage && now < stage.startedAt
  // A new round's setup is shown only until it starts; the round's report only once it has ended.
  React.useEffect(() => {
    if (isRunning) setPreparing(false)
    if (isRunning && view === 'report') show('race')
  }, [isRunning]) // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => {
    if (ended && endAsk) setEndAsk(false)
  }, [ended, endAsk])

  const teamIds = data.teams.map((t) => t.id)
  // The round's own level: the config may already be set for the next one.
  const level = c.playedWith(stage, org.config).level ?? data.level
  const locks = React.useMemo(() => {
    if (!stage || phase === 'lobby') return null
    try {
      return roundLocks(stage, teamIds, level, data.doorWord, data.locks)
    } catch {
      return null
    }
  }, [stage?.n, stage?.seed, Object.keys(stage?.teams ?? {}).join(','), level]) // eslint-disable-line react-hooks/exhaustive-deps
  const valid = React.useMemo(
    () => (stage && phase !== 'lobby' ? { solved: c.validSolved(st, stage, everyone), hints: c.validHints(st, stage, everyone, maxHints), done: c.validDone(st, stage, everyone) } : null),
    [st, maxHints], // eslint-disable-line react-hooks/exhaustive-deps
  )
  // Who was in the room when the round ended (when this window first saw it ended): closing a phone after the
  // bell does not take a student's data away from the report.
  const endPresent = React.useRef<{ n: number; ids: string[] | null } | null>(null)
  if (stage && ended && endPresent.current?.n !== stage.n) endPresent.current = { n: stage.n, ids: present && [...present] }
  const report = React.useMemo(() => {
    if (!stage || !ended || !locks) return null
    return buildReport(st, stage, everyone, endHolders(stage, locks, endPresent.current?.ids ?? present), maxHints)
  }, [st, ended, locks]) // eslint-disable-line react-hooks/exhaustive-deps

  // Since when each team stands at each spot, kept across views so the private one sees how long.
  const dwell = React.useRef<{ n: number; by: Dwell }>({ n: 0, by: {} })
  if (stage && valid && isRunning) {
    if (dwell.current.n !== stage.n) dwell.current = { n: stage.n, by: {} }
    const by: Dwell = {}
    for (const t of Object.keys(stage.teams)) by[t] = trackDwell(dwell.current.by[t] ?? {}, teamWatch(stage, t, everyone, valid.solved[t] ?? {}, present, SPOT_OF).at, now)
    dwell.current.by = by
  }

  const inSetup = !stage || phase === 'lobby' || (ended && preparing)
  const current: OrgView = view === 'report' && !ended ? 'race' : view
  const savedOne = savedKey ? saved.list.find((r) => r.key === savedKey) : undefined

  let body: React.ReactNode
  if (current === 'saved') {
    body = savedOne ? (
      <ReportView data={data} w={w} p={p} locale={locale} report={savedOne.report} savedAt={savedOne.report.at} onBack={() => setSavedKey(null)} />
    ) : (
      <SavedList w={w} locale={locale} list={saved.list} onOpen={setSavedKey} onBack={() => show('race')} />
    )
  } else if (inSetup) {
    body = (
      <Setup
        data={data}
        w={w}
        p={p}
        players={players}
        stage={stage}
        moves={props.moves}
        config={org.config}
        proposal={org.proposal}
        busy={org.busy}
        onConfig={org.setConfig}
        onMove={org.move}
        onStart={org.start}
        onSimulate={sim ? undefined : props.onSimulate}
        sim={!!sim}
      />
    )
  } else if (current === 'private' && stage && valid) {
    body = <Private data={data} w={w} p={p} stage={stage} everyone={everyone} present={present} valid={valid} st={st} now={now} limit={limit} penalty={penalty} maxHints={maxHints} dwell={dwell.current.by} busy={org.busy} onGrant={org.grant} onMove={org.move} />
  } else if (current === 'report' && report) {
    body = <ReportView data={data} w={w} p={p} locale={locale} report={report} stage={stage!} simulated={!!sim} onBack={() => show('race')} />
  } else if (stage && valid) {
    body = <Race data={data} w={w} p={p} locale={locale} stage={stage} everyone={everyone} present={present} valid={valid} now={now} limit={limit} penalty={penalty} />
  }

  const tabs: { id: OrgView; label: string; icon: 'race' | 'eye' | 'report' }[] = [
    { id: 'race', label: w.viewRace, icon: 'race' },
    { id: 'private', label: w.viewPrivate, icon: 'eye' },
    ...(ended ? [{ id: 'report' as const, label: w.viewReport, icon: 'report' as const }] : []),
  ]
  const tabOn = (id: OrgView) => current === id || (id === 'report' && current === 'report')

  return (
    <div className={`nl-wrap nl-org${current === 'race' && !inSetup ? ' projecting' : ''}`}>
      {sim && (
        <SimBar text={w.simBanner}>
          <span className="nl-simspeed" role="group" aria-label={w.simSpeed}>
            {[1, FAST].map((x) => (
              <button key={x} className={sim.speed === x ? 'on' : ''} aria-pressed={sim.speed === x} onClick={() => sim.onSpeed(x)}>
                {x === 1 ? w.simNormal : w.simFast}
              </button>
            ))}
          </span>
          {sim.students > 0 && <span className="nl-simreal">{w.simRealStudents({ count: sim.students })}</span>}
          <button className="nl-btn ghost small nl-simexit" onClick={sim.onExit}>
            {w.simExit}
          </button>
        </SimBar>
      )}
      <header className="nl-orgbar">
        <div className="nl-orgid">
          <span className="nl-orgbadge">
            <Icon name="user" size={14} />
            {w.orgBadge}
          </span>
          <b>{data.title}</b>
          {stage && phase !== 'lobby' && !inSetup && (
            <span className={`nl-phase ${counting ? 'countdown' : phase}`}>
              {w.orgRound({ n: stage.n })} · {w.orgPhase[counting ? 'countdown' : phase]}
            </span>
          )}
        </div>
        {!inSetup && current !== 'saved' && (
          <nav className="nl-tabs" aria-label={w.viewsLabel}>
            {tabs.map((t) => (
              <button key={t.id} className={tabOn(t.id) ? 'on' : ''} aria-pressed={tabOn(t.id)} onClick={() => show(t.id)}>
                <Icon name={t.icon} size={16} />
                {t.label}
              </button>
            ))}
          </nav>
        )}
        <div className="nl-orgctl">
          {inSetup && !sim && saved.available && current !== 'saved' && (
            <button className="nl-btn ghost small" onClick={() => show('saved')}>
              <Icon name="report" size={16} />
              {w.savedReports}
              {saved.list.length > 0 && <span className="nl-badge">{saved.list.length}</span>}
            </button>
          )}
          {stage?.phase === 'play' && !inSetup && (
            <button className="nl-btn small nl-ctl-pause" onClick={org.pause} disabled={org.busy}>
              <Icon name="pause" size={16} />
              {w.pause}
            </button>
          )}
          {stage?.phase === 'paused' && !inSetup && (
            <button className="nl-btn small nl-ctl-resume" onClick={org.resume} disabled={org.busy}>
              <Icon name="play" size={16} />
              {w.resume}
            </button>
          )}
          {isRunning && !inSetup && (
            <button className="nl-btn ghost small nl-ctl-end" onClick={() => setEndAsk(true)} disabled={org.busy}>
              <Icon name="stop" size={16} />
              {w.end}
            </button>
          )}
          {ended && !inSetup && (
            <button className="nl-btn small nl-ctl-new" onClick={() => setPreparing(true)} title={w.newRoundHint}>
              <Icon name="play" size={16} />
              {w.newRound}
            </button>
          )}
          {ended && preparing && inSetup && (
            <button className="nl-btn ghost small" onClick={() => setPreparing(false)}>
              {w.reportBack}
            </button>
          )}
        </div>
      </header>
      {org.failed > 0 && <OrgToast key={org.failed} text={w.orgFailed} />}

      {body}

      {asking && !narrow && (
        <Dialog label={w.projectorTitle} onClose={decline}>
          <span className="nl-dialogicon" aria-hidden>
            <Icon name="eye" size={30} />
          </span>
          <h2>{w.projectorTitle}</h2>
          <p>{w.projectorBody}</p>
          <div className="nl-row">
            <button className="nl-btn nl-confirm" onClick={confirm} autoFocus>
              {w.projectorYes}
            </button>
            <button className="nl-btn ghost" onClick={decline}>
              {w.projectorNo}
            </button>
          </div>
          <p className="nl-small">
            <Icon name="phone" size={16} />
            {w.projectorTip}
          </p>
        </Dialog>
      )}
      {endAsk && isRunning && (
        <Dialog label={w.endAsk} onClose={() => setEndAsk(false)}>
          <h2>{w.endAsk}</h2>
          <p>{w.endAskBody}</p>
          <div className="nl-row">
            <button
              className="nl-btn nl-confirm-end"
              onClick={() => {
                setEndAsk(false)
                void org.end()
              }}
            >
              {w.endYes}
            </button>
            <button className="nl-btn ghost" onClick={() => setEndAsk(false)} autoFocus>
              {w.endNo}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}

function OrgToast({ text }: { text: string }) {
  const [on, setOn] = React.useState(true)
  React.useEffect(() => {
    const t = setTimeout(() => setOn(false), 4000)
    return () => clearTimeout(t)
  }, [])
  return on ? (
    <p className="nl-toast" role="alert">
      {text}
    </p>
  ) : null
}
