import * as React from 'react'
import * as kunobi from 'kunobi'
import type { Stage } from './classroom.ts'
import { LOCKS, type LockId } from './math.ts'
import { packReport, struggles, unpackReport, type Report } from './report.ts'
import { clock } from './round.ts'
import { rosterChanges } from './teacher.ts'
import { TeamTag } from './Bits'
import { Icon } from './Icons'
import type { Palette } from './palette'
import type { LiveData, Words } from './types'
import type { ElLiveDeNicoInformesStore } from '../types/el-live-de-nico-informes.store'

/*
 * The teacher's report of a round: a headline in plain words (what cost the class most), then per topic, per
 * student and per team. It does not grade. "Guardar informe" adds one row to the Space's LiveStore
 * `el-live-de-nico-informes` (students cannot read it); where there is no store (a try on the web) the
 * button says why it is off and the report stays on screen. Saved reports are listed and open read-only.
 */

export const STORE = 'el-live-de-nico-informes'
const K = kunobi as Record<string, any>
const useStoreData: (name: string) => unknown = typeof K.useStore === 'function' ? K.useStore : () => undefined
const useStoreState: (name: string) => unknown = typeof K.useStoreStatus === 'function' ? K.useStoreStatus : () => ({ status: 'refused' })
const SAVED = new Set(['applied', 'unchanged'])
const OPENING = new Set(['opening', 'connecting', 'loading'])

/** One row per round: the same report saved twice (or from two windows) is the same row. */
export const reportKey = (report: Report) => `r${Math.round(report.at)}`

/** The saved reports (newest first, rows that are not a report left out) and how to save one. */
export function useSavedReports() {
  const data = useStoreData(STORE) as Partial<ElLiveDeNicoInformesStore> | undefined
  const status = (useStoreState(STORE) ?? {}) as { status?: string; canEdit?: boolean }
  const available = status.status === 'open'
  // Still opening: say so. Refused or closed: there is no store here (a try on the web). Anything else not
  // open (revoked, paused, …): it cannot be saved now.
  const loading = !available && (status.status === undefined || OPENING.has(status.status))
  const offWeb = status.status === 'refused' || status.status === 'closed'
  const canSave = available && status.canEdit !== false && typeof K.edit === 'function'
  const rows = data?.reports
  const list = React.useMemo(() => {
    const out: { key: string; report: Report }[] = []
    for (const [key, row] of Object.entries(rows ?? {})) {
      let report: Report | null = null
      try {
        report = row?.packed ? unpackReport(JSON.parse(row.packed)) : null
      } catch {
        report = null
      }
      if (report) out.push({ key, report })
    }
    return out.sort((a, b) => b.report.at - a.report.at)
  }, [rows])
  const save = async (report: Report): Promise<boolean> => {
    if (!canSave) return false
    const row = { at: new Date(report.at).toISOString(), level: report.level, packed: JSON.stringify(packReport(report)) }
    const res = (await Promise.resolve(
      K.edit(STORE, (draft: Partial<ElLiveDeNicoInformesStore>) => {
        draft.reports = draft.reports ?? {}
        draft.reports[reportKey(report)] = row
      }),
    ).catch(() => null)) as { status?: string } | null
    return !!res && SAVED.has(res.status ?? '')
  }
  return { available, loading, offWeb, canSave, list, save, has: (report: Report) => !!rows?.[reportKey(report)] }
}

interface Props {
  data: LiveData
  w: Words
  p: Palette
  locale: string
  report: Report
  /** The round it was made from: a report that can be saved. Absent for a saved one. */
  stage?: Stage
  savedAt?: number
  /** Made from a simulated class: never saved. */
  simulated?: boolean
  onBack: () => void
}

const spreadWord = (s: number) => (s < 0.4 ? 'low' : s < 0.75 ? 'mid' : 'high')

export function ReportView({ data, w, p, locale, report, stage, savedAt, simulated, onBack }: Props) {
  const store = useSavedReports()
  const [saving, setSaving] = React.useState<'idle' | 'saving' | 'saved' | 'failed'>('idle')
  // Saved here, or found in the store (saved before, or from another organizer window).
  const isSaved = !simulated && (saving === 'saved' || store.has(report))
  const topic = (l: LockId) => data.locks[l]?.topic ?? l
  const team = (id: string) => data.teams.find((t) => t.id === id)
  const nameOf = (id: string) => report.students.find((s) => s.id === id)?.name ?? w.someone
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(savedAt ?? report.at))
  const hard = struggles(report)
  // With no hint asked, what cost most is what fewer teams opened (then more tries, then more time).
  const unopened = report.topics
    .filter((t) => t.opened < t.teams)
    .sort((a, b) => a.opened - b.opened || b.medianTries - a.medianTries || (b.medianSec ?? Infinity) - (a.medianSec ?? Infinity))
  // One topic is named as what cost most only when fewer teams opened it than any other; else all of the least opened are.
  const clearLead = unopened.length === 1 || (unopened.length > 1 && unopened[0].opened < unopened[1].opened)
  const leastOpened = unopened.filter((t) => t.opened === unopened[0]?.opened)
  const out = report.teams.filter((t) => t.doneSec !== null).length
  const order = new Map(data.teams.map((t, i) => [t.id, i]))
  const students = [...report.students].sort((a, b) => (order.get(a.team) ?? 0) - (order.get(b.team) ?? 0) || a.name.localeCompare(b.name, locale))
  // Who changed team during the round (only known for a report made from its round, not a saved one).
  const changes = stage ? Object.fromEntries(Object.keys(stage.teams).map((t) => [t, rosterChanges(stage, t)])) : {}
  const teamName = (id: string) => team(id)?.name ?? id
  const markOf = (id: string, inTeam: string) => {
    const ch = changes[inTeam]
    if (!ch) return null
    if (ch.late.includes(id)) return w.lateMark
    return ch.movedIn[id] ? w.movedInMark({ team: teamName(ch.movedIn[id]) }) : null
  }

  const decimal = React.useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale])
  const list = (items: string[]) => (typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(locale, { type: 'conjunction' }).format(items) : items.join(', '))

  const save = async () => {
    if (simulated) return
    setSaving('saving')
    setSaving((await store.save(report)) ? 'saved' : 'failed')
  }
  const why = simulated ? w.saveOffSim : store.loading ? w.saveLoading : store.offWeb ? w.saveOffWeb : !store.available ? w.saveUnavailable : !store.canSave ? w.saveNoRights : ''

  return (
    <div className="nl-report">
      <div className="nl-reporthead">
        <button className="nl-btn ghost small" onClick={onBack}>
          {w.reportBack}
        </button>
        <span className="nl-small">
          <Icon name="eye" size={16} />
          {w.privateNote}
        </span>
      </div>

      <section className="nl-card nl-headline">
        <span className="nl-kicker">{stage ? w.reportTitle({ n: stage.n }) : w.reportSavedTitle({ date })}</span>
        {hard.length ? (
          <>
            <h2>{w.headStruggle({ topic: topic(hard[0].lock) })}</h2>
            <p className="nl-lead">{w.headStruggleDetail({ count: hard[0].teamsNeedingHint, of: hard[0].of })}</p>
            <p>{w.headNext({ topics: list(hard.slice(0, 2).map((h) => topic(h.lock))) })}</p>
          </>
        ) : unopened.length ? (
          <>
            <h2>{clearLead ? w.headStruggle({ topic: topic(unopened[0].lock) }) : w.headMissing({ topics: list([...leastOpened.slice(0, 3).map((t) => topic(t.lock)), ...(leastOpened.length > 3 ? [w.moreTopics({ count: leastOpened.length - 3 })] : [])]) })}</h2>
            <p className="nl-lead">{clearLead ? w.headUnopened({ count: unopened[0].opened, of: unopened[0].teams }) : w.headMissingDetail({ count: unopened[0].teams - unopened[0].opened })}</p>
            <p>{w.headNext({ topics: list((clearLead ? unopened : leastOpened).slice(0, 2).map((t) => topic(t.lock))) })}</p>
          </>
        ) : (
          <h2>{w.headNone}</h2>
        )}
        <p className="nl-small">
          {w.headOut({ out, of: report.teams.length })} {w.reportMeta({ teams: w.reportTeams({ count: report.teams.length }), level: w.levels[report.level], minutes: report.minutes })}
        </p>
        <p className="nl-small">{w.noGrade}</p>
        {stage && (
          <div className="nl-saverow">
            <button className="nl-btn nl-save" onClick={save} disabled={simulated || !store.canSave || isSaved || saving === 'saving'}>
              <Icon name={isSaved ? 'check' : 'report'} size={18} />
              {isSaved ? w.saved : saving === 'saving' ? w.saving : w.save}
            </button>
            <span className="nl-small">{why || (saving === 'failed' ? w.saveFailed : w.saveNote)}</span>
          </div>
        )}
      </section>

      <section className="nl-card">
        <h3>{w.topicsTitle}</h3>
        <div className="nl-tablewrap">
          <table className="nl-table">
            <thead>
              <tr>
                <th>{w.colTopic}</th>
                <th>{w.colOpened}</th>
                <th>{w.colTries}</th>
                <th>{w.colTime}</th>
                <th>{w.colHints}</th>
              </tr>
            </thead>
            <tbody>
              {report.topics.map((t) => (
                <tr key={t.lock} className={hard[0]?.lock === t.lock ? 'hard' : ''}>
                  <th scope="row">{topic(t.lock)}</th>
                  <td data-label={w.colOpened}>
                    <span className="nl-cellbar">
                      <i style={{ width: `${t.teams ? (t.opened / t.teams) * 100 : 0}%` }} />
                    </span>
                    {w.openedOf({ count: t.opened, of: t.teams })}
                  </td>
                  <td className="nl-num" data-label={w.colTries}>{t.opened ? decimal.format(t.medianTries) : w.none}</td>
                  <td className="nl-num" data-label={w.colTime}>{t.medianSec !== null ? clock(t.medianSec) : w.none}</td>
                  <td className="nl-num" data-label={w.colHints}>{t.hints || w.none}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {report.topics.some((t) => t.opened < t.teams) && <p className="nl-small nl-tablenote">{w.topicsOpenedOnly}</p>}
      </section>

      <section className="nl-card">
        <h3>{w.studentsTitle}</h3>
        <div className="nl-tablewrap">
          <table className="nl-table">
            <thead>
              <tr>
                <th>{w.colStudent}</th>
                <th>{w.colTeam}</th>
                <th>{w.colRight}</th>
                <th>{w.colTriesBy}</th>
                <th>{w.colHints}</th>
                <th>{w.colParts}</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => {
                const t = team(s.team)
                const tries = LOCKS.filter((l) => s.triesBy[l])
                return (
                  <tr key={s.id}>
                    <th scope="row">
                      {s.name}
                      {markOf(s.id, s.team) && <em className="nl-mark">{markOf(s.id, s.team)}</em>}
                    </th>
                    <td data-label={w.colTeam}>{t ? <TeamTag team={t} data={data} p={p} small /> : s.team}</td>
                    <td data-label={w.colRight}>{s.correctBy.length ? <span className="nl-topics">{s.correctBy.map((l) => <i key={l}>{topic(l)}</i>)}</span> : w.none}</td>
                    <td data-label={w.colTriesBy}>
                      {!tries.length && s.correctBy.length ? (
                        w.none
                      ) : tries.length ? (
                        <span className="nl-tries">
                          {tries.map((l) => (
                            <span key={l}>
                              {topic(l)} <b>{s.triesBy[l]}</b>
                            </span>
                          ))}
                        </span>
                      ) : (
                        <em className="nl-mark">{w.quietMark}</em>
                      )}
                    </td>
                    <td className="nl-num" data-label={w.colHints}>{s.hints || w.none}</td>
                    <td data-label={w.colParts}>{s.heldParts.length && tries.length + s.correctBy.length > 0 ? w.partsUsed({ used: s.heldUsed.length, held: s.heldParts.length }) : w.none}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="nl-card">
        <h3>{w.teamsTitle}</h3>
        <div className="nl-tablewrap">
          <table className="nl-table">
            <thead>
              <tr>
                <th>{w.colTeam}</th>
                <th>{w.colMembers}</th>
                <th>{w.colLocks}</th>
                <th>{w.colOut}</th>
                <th>{w.colSpread}</th>
                <th>{w.colQuiet}</th>
              </tr>
            </thead>
            <tbody>
              {report.teams.map((t) => {
                const info = team(t.team)
                const kind = spreadWord(t.spread)
                return (
                  <tr key={t.team}>
                    <th scope="row">{info ? <TeamTag team={info} data={data} p={p} small /> : t.team}</th>
                    <td className="nl-num" data-label={w.colMembers}>
                      {t.members}
                    </td>
                    <td className="nl-num" data-label={w.colLocks}>
                      {t.locks}/{LOCKS.length}
                    </td>
                    <td className="nl-num" data-label={w.colOut}>{t.doneSec !== null ? clock(t.doneSec) : w.notOut}</td>
                    <td data-label={w.colSpread}>
                      <span className={`nl-spread ${kind}`}>
                        <span className="nl-cellbar">
                          <i style={{ width: `${Math.max(4, t.spread * 100)}%` }} />
                        </span>
                        {w.spread[kind]}
                      </span>
                    </td>
                    <td data-label={w.colQuiet}>{t.silent.length ? list(t.silent.map(nameOf)) : w.none}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
      {stage && !simulated && store.available && <SavedList w={w} locale={locale} list={store.list} embedded />}
    </div>
  )
}

/** The saved reports, newest first. */
export function SavedList({ w, locale, list, onOpen, onBack, embedded }: { w: Words; locale: string; list: { key: string; report: Report }[]; onOpen?: (key: string) => void; onBack?: () => void; embedded?: boolean }) {
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <section className={`nl-card nl-saved${embedded ? ' embedded' : ''}`} aria-label={w.savedTitle}>
      <div className="nl-reporthead">
        {onBack && (
          <button className="nl-btn ghost small" onClick={onBack}>
            {w.reportBack}
          </button>
        )}
        <h3>{w.savedTitle}</h3>
      </div>
      {list.length ? (
        <ul>
          {list.map(({ key, report }) => (
            <li key={key}>
              <Icon name="report" size={18} />
              <span>
                <b>{date.format(new Date(report.at))}</b>
                <small>{w.savedRow({ teams: w.reportTeams({ count: report.teams.length }), level: w.levels[report.level] })}</small>
              </span>
              {onOpen && (
                <button className="nl-btn ghost small" onClick={() => onOpen(key)}>
                  {w.openSaved}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="nl-small">{w.savedNone}</p>
      )}
    </section>
  )
}
