import * as React from 'react'
import { edit } from 'kunobi'
import type { WeddingQuizAnswersStore } from '../types/wedding-quiz-answers.store'
import { Confetti, Couple, MARKS, Mark } from './art'
import { STORE, firstName, points, titleKey, writeAnswers } from './party'
import type { Quiz as QuizData, Reply, StoreStatus } from './party'

/*
 * "How well do you know the couple?": one question at a time against a timer bar, points for a
 * right answer plus a bonus for speed, a reveal with a funny line after each, and a final score
 * with a playful title. The guest's answers and best score go into their own row of the
 * `wedding-quiz-answers` store; others see only first names and scores, on the leaderboard.
 *
 * The right answers come from data/quiz.json, which the page loads like any other data: a
 * determined guest could read them in the page's code. Fine for a party game, not for a contest.
 */

type W = Record<string, any>
type Phase = 'intro' | 'question' | 'reveal' | 'done'
type SaveState = '' | 'saving' | 'saved' | 'failed' | 'readonly'

interface Props {
  quiz: QuizData
  w: W
  names: { a: string; b: string }
  mine?: Reply
  board: Reply[]
  status: StoreStatus
  reduced: boolean
  blip: (kind: 'tap' | 'right' | 'wrong' | 'fanfare' | 'tick') => void
  onRsvp?: () => void
  replied: boolean
  /** Guests whose score just changed: their row drops onto the leaderboard. */
  fresh: Set<string>
}

export function Quiz({ quiz, w, names, mine, board, status, reduced, blip, onRsvp, replied, fresh }: Props) {
  const total = quiz.questions.length
  const [phase, setPhase] = React.useState<Phase>('intro')
  const [i, setI] = React.useState(0)
  const [picks, setPicks] = React.useState<Record<string, number>>({})
  const [gained, setGained] = React.useState<number[]>([])
  const [left, setLeft] = React.useState(quiz.seconds)
  const [name, setName] = React.useState('')
  const [error, setError] = React.useState('')
  const [save, setSave] = React.useState<SaveState>('')
  const started = React.useRef(0)
  const lastSecond = React.useRef(0)
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const ticker = React.useRef<ReturnType<typeof setInterval>>(undefined)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const q = quiz.questions[i]
  const score = gained.reduce((a, b) => a + b, 0)
  const right = quiz.questions.filter((x) => picks[x.id] === x.correct).length

  const stop = () => {
    clearTimeout(timer.current)
    clearInterval(ticker.current)
  }
  React.useEffect(() => stop, [])

  const focusCard = () => setTimeout(() => cardRef.current?.focus({ preventScroll: true }), 30)

  const ask = (n: number) => {
    stop()
    setI(n)
    setLeft(quiz.seconds)
    setPhase('question')
    started.current = performance.now()
    ticker.current = setInterval(() => {
      const s = Math.max(0, Math.ceil(quiz.seconds - (performance.now() - started.current) / 1000))
      if (s !== lastSecond.current && s <= 3 && s > 0) blip('tick')
      lastSecond.current = s
      setLeft(s)
    }, 200)
    timer.current = setTimeout(() => answer(n, -1), quiz.seconds * 1000)
    focusCard()
  }

  const answer = (n: number, pick: number) => {
    stop()
    const question = quiz.questions[n]
    const elapsed = (performance.now() - started.current) / 1000
    const ok = pick === question.correct
    const pts = points(ok, 1 - elapsed / quiz.seconds)
    setPicks((p) => ({ ...p, [question.id]: pick }))
    setGained((g) => { const next = g.slice(0, n); next[n] = pts; return next })
    setPhase('reveal')
    blip(ok ? 'right' : 'wrong')
    focusCard()
  }

  const start = () => {
    const full = (mine?.name || name).trim()
    if (!full) return setError(w.errName)
    setError('')
    setPicks({})
    setGained([])
    setSave('')
    blip('tap')
    ask(0)
  }

  const finish = async () => {
    setPhase('done')
    blip('fanfare')
    focusCard()
    const full = (mine?.name || name).trim()
    if (status.status !== 'open' || !status.canEdit || !status.actor?.id) return setSave('readonly')
    const id = status.actor.id
    // Only the best run stays on the leaderboard.
    const keepOld = mine?.score !== null && mine?.score !== undefined && mine.score > score
    setSave('saving')
    const result = (await edit(STORE, (draft: WeddingQuizAnswersStore) => {
      const prev = draft.guests[id] ?? ({} as WeddingQuizAnswersStore['guests'][string])
      draft.guests[id] = {
        ...prev,
        name: prev.name || full,
        first: prev.first || firstName(full),
        ...(keepOld ? {} : { score, correct: right, answers: writeAnswers(picks), playedAt: new Date().toISOString() }),
      }
    })) as { status?: string } | undefined
    setSave(result?.status === 'applied' || result?.status === 'unchanged' ? 'saved' : 'failed')
  }

  const ok = q && picks[q.id] === q.correct
  const timedOut = q && picks[q.id] === -1
  const best = mine?.score ?? null
  const key = titleKey(right, total)
  const top = board.slice(0, 10)
  const myRank = mine ? board.findIndex((r) => r.id === mine.id) : -1

  return (
    <div className="qz">
      <div className={`qz-card is-${phase}`} ref={cardRef} tabIndex={-1} aria-live="polite">
        {phase === 'intro' && (
          <div className="qz-intro">
            <Couple mood="wave" live={!reduced} className="qz-intro-couple" />
            <h2 className="qz-title">{w.title(names)}</h2>
            <p className="qz-line">{w.line({ count: total, seconds: quiz.seconds })}</p>
            {best !== null ? (
              <p className="qz-best">{w.yourBest({ score: best.toLocaleString() })}</p>
            ) : (
              !mine?.name && (
                <div className="qz-field">
                  <label htmlFor="qz-name">{w.nameLabel}</label>
                  <input id="qz-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={w.namePlaceholder} autoComplete="name" />
                  <small>{w.nameNote}</small>
                </div>
              )
            )}
            {error && <p className="qz-error" role="alert">{error}</p>}
            <button type="button" className="qz-go" onClick={start}>{best !== null ? w.again : w.start}</button>
            {best !== null && <p className="qz-small">{w.againNote}</p>}
          </div>
        )}

        {phase === 'question' && q && (
          <div className="qz-q">
            <div className="qz-top">
              <span>{w.progress({ n: i + 1, total })}</span>
              <span className={`qz-secs ${left <= 5 ? 'is-low' : ''}`}>{w.secondsLeft({ count: left })}</span>
            </div>
            <div className="qz-timer" role="progressbar" aria-label={w.timeLeft} aria-valuemin={0} aria-valuemax={quiz.seconds} aria-valuenow={left}>
              <i key={i} style={{ animationDuration: `${quiz.seconds}s`, '--k': left / quiz.seconds } as React.CSSProperties} />
            </div>
            <h3 className="qz-question">{q.q}</h3>
            <div className="qz-options" role="group" aria-label={w.choose}>
              {q.options.map((opt, k) => (
                <button key={k} type="button" className="qz-opt" style={{ '--c': MARKS[k].color, '--ink': MARKS[k].ink } as React.CSSProperties} onClick={() => answer(i, k)}>
                  <Mark i={k} size={30} />
                  <span>{opt}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {phase === 'reveal' && q && (
          <div className={`qz-reveal ${ok ? 'is-right' : 'is-wrong'}`}>
            <Confetti on={!!ok && !reduced} count={24} seed={i + 2} />
            <div className="qz-verdict">
              <Couple mood={ok ? 'cheer' : 'oops'} live={!reduced} className="qz-verdict-couple" />
              <div>
                <p className="qz-verdict-word">{ok ? w.right : timedOut ? w.timeUp : w.wrong}</p>
                <p className="qz-gained">{ok ? w.gained({ points: gained[i] }) : w.noPoints}</p>
              </div>
            </div>
            <div className="qz-answer" style={{ '--c': MARKS[q.correct].color, '--ink': MARKS[q.correct].ink } as React.CSSProperties}>
              <Mark i={q.correct} size={26} />
              <span>{w.answerWas({ answer: q.options[q.correct] })}</span>
            </div>
            <p className="qz-funny">{q.reveal}</p>
            <div className="qz-row">
              <span className="qz-running">{w.runningScore({ score: score.toLocaleString() })}</span>
              <button type="button" className="qz-go" onClick={() => (i + 1 < total ? ask(i + 1) : finish())}>{i + 1 < total ? w.next : w.finish}</button>
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="qz-done">
            <Confetti on={!reduced} count={44} seed={9} />
            <p className="qz-kicker">{w.yourScore}</p>
            <p className="qz-score"><b>{score.toLocaleString()}</b> <span>{w.points}</span></p>
            <h3 className="qz-rank-title">{w.titles[key]}</h3>
            <p className="qz-line">{w.titleLines[key]}</p>
            <p className="qz-correct">{w.correctOf({ count: right, total })}</p>
            <ol className="qz-dots" aria-label={w.correctOf({ count: right, total })}>
              {quiz.questions.map((x, k) => <li key={x.id} className={picks[x.id] === x.correct ? 'is-right' : 'is-wrong'} aria-label={`${k + 1}`} />)}
            </ol>
            {save === 'saving' && <p className="qz-small">{w.saving}</p>}
            {save === 'saved' && <p className="qz-small">{best !== null && best > score ? w.keptBest({ score: best.toLocaleString() }) : w.saved}</p>}
            {save === 'failed' && <p className="qz-error">{w.notSaved}</p>}
            {save === 'readonly' && <p className="qz-small">{w.readOnly}</p>}
            <div className="qz-row center">
              {!replied && onRsvp && <button type="button" className="qz-go" onClick={onRsvp}>{w.toRsvp}</button>}
              <button type="button" className="qz-ghost" onClick={start}>{w.again}</button>
            </div>
          </div>
        )}
      </div>

      <aside className="qz-board" aria-labelledby="qz-board-title">
        <div className="qz-board-head">
          <h3 id="qz-board-title">{w.boardTitle}</h3>
          {status.status === 'open' && <span className="qz-live"><i aria-hidden="true" />{w.live}</span>}
        </div>
        <p className="qz-board-line">{w.boardLine}</p>
        {status.status === 'opening' && !board.length ? (
          <p className="qz-small">{w.connecting}</p>
        ) : top.length ? (
          <ol className="qz-ranks">
            {top.map((r, k) => (
              <li key={r.id} className={`${r.id === mine?.id ? 'is-me' : ''} ${fresh.has(r.id) ? 'is-fresh' : ''}`}>
                <span className="qz-pos">{k === 0 ? <svg viewBox="0 0 24 18" width="22" height="16" aria-label="1"><path d="M2 16 L1 4 L7 9 L12 1 L17 9 L23 4 L22 16 Z" fill="var(--wq-lemon)" stroke="var(--wq-plum)" strokeWidth="2" strokeLinejoin="round" /></svg> : k + 1}</span>
                <span className="qz-who">{r.id === mine?.id ? w.you : r.first}</span>
                <span className="qz-right">{r.correct ?? 0}/{total}</span>
                <b>{(r.score ?? 0).toLocaleString()}</b>
              </li>
            ))}
          </ol>
        ) : (
          <p className="qz-small">{w.boardEmpty}</p>
        )}
        {mine && myRank >= 10 && <p className="qz-small">{w.yourPlace({ n: myRank + 1 })}</p>}
      </aside>
    </div>
  )
}

export const QUIZ_CSS = `
.qz { display: grid; gap: 20px; grid-template-columns: minmax(0, 1fr); align-items: start; }
@media (min-width: 900px) { .qz { grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 28px; } }
.qz-card { position: relative; overflow: hidden; background: var(--wq-paper); color: var(--wq-plum); border: 4px solid var(--wq-plum); border-radius: 28px; box-shadow: 8px 8px 0 var(--wq-plum); padding: 22px 18px 24px; min-height: 420px; outline: none; }
@media (min-width: 600px) { .qz-card { padding: 30px 30px 30px; } }
.qz-card:focus-visible { box-shadow: 8px 8px 0 var(--wq-plum), 0 0 0 4px var(--wq-lemon); }
.qz-intro { display: grid; justify-items: center; text-align: center; gap: 12px; }
.qz-intro-couple { width: 170px; height: auto; }
.qz-title { margin: 0; font: 400 clamp(28px, 7vw, 44px)/1.02 var(--wq-display); letter-spacing: -.01em; max-width: 16ch; }
.qz-line { margin: 0; font: 500 17px/1.45 var(--wq-text); max-width: 46ch; }
.qz-best { margin: 4px 0 0; font: 700 18px var(--wq-text); background: var(--wq-lemon); border: 3px solid var(--wq-plum); border-radius: 999px; padding: 6px 16px; }
.qz-field { display: grid; gap: 6px; width: min(100%, 360px); text-align: left; font: 500 15px var(--wq-text); }
.qz-field label { font-weight: 700; }
.qz-field input { font: 500 17px var(--wq-text); padding: 12px 14px; border: 3px solid var(--wq-plum); border-radius: 14px; background: var(--wq-white); color: var(--wq-plum); }
.qz-field input:focus-visible { outline: 3px solid var(--wq-cobalt); outline-offset: 2px; }
.qz-field small, .qz-small { font: 500 14px/1.4 var(--wq-text); opacity: .8; margin: 0; }
.qz-error { margin: 0; font: 700 15px var(--wq-text); color: var(--wq-plum); background: var(--wq-lemon); padding: 8px 12px; border-radius: 12px; }
.qz-go, .qz-ghost { font: 400 18px var(--wq-display); padding: 14px 26px; border-radius: 999px; border: 3px solid var(--wq-plum); cursor: pointer; transition: transform .12s ease, box-shadow .12s ease; }
.qz-go { background: var(--wq-pink); color: var(--wq-white); box-shadow: 4px 4px 0 var(--wq-plum); }
.qz-ghost { background: var(--wq-white); color: var(--wq-plum); }
.qz-go:hover { transform: translate(-1px, -1px); box-shadow: 5px 5px 0 var(--wq-plum); }
.qz-go:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--wq-plum); }
.qz-go:focus-visible, .qz-ghost:focus-visible, .qz-opt:focus-visible { outline: 3px solid var(--wq-cobalt); outline-offset: 3px; }

.qz-top { display: flex; justify-content: space-between; font: 700 15px var(--wq-text); }
.qz-secs { font-variant-numeric: tabular-nums; }
.qz-secs.is-low { color: var(--wq-pink); }
.qz-timer { height: 14px; margin: 10px 0 18px; border: 3px solid var(--wq-plum); border-radius: 999px; background: var(--wq-white); overflow: hidden; }
.qz-timer i { display: block; height: 100%; background: linear-gradient(90deg, var(--wq-pink), var(--wq-orange) 60%, var(--wq-lemon)); transform-origin: left; animation: qz-drain linear forwards; }
@keyframes qz-drain { from { transform: scaleX(1) } to { transform: scaleX(0) } }
.qz-question { margin: 0 0 18px; font: 400 clamp(24px, 6vw, 34px)/1.1 var(--wq-display); }
.qz-options { display: grid; gap: 10px; grid-template-columns: 1fr; }
@media (min-width: 600px) { .qz-options { grid-template-columns: 1fr 1fr; gap: 12px; } }
.qz-opt { display: flex; align-items: center; gap: 12px; min-height: 68px; padding: 12px 16px; text-align: left; background: var(--c); color: var(--ink); border: 3px solid var(--wq-plum); border-radius: 18px; box-shadow: 4px 4px 0 var(--wq-plum); font: 700 17px/1.25 var(--wq-text); cursor: pointer; transition: transform .1s ease, box-shadow .1s ease; }
.qz-opt:hover { transform: translate(-1px, -2px); box-shadow: 5px 6px 0 var(--wq-plum); }
.qz-opt:active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--wq-plum); }
.qz-opt .wq-mark { flex: none; color: var(--ink); }

.qz-reveal { position: relative; display: grid; gap: 14px; }
.qz-verdict { display: flex; align-items: center; gap: 14px; }
.qz-verdict-couple { width: 120px; flex: none; height: auto; }
.qz-verdict-word { margin: 0; font: 400 clamp(30px, 8vw, 46px)/1 var(--wq-display); }
.qz-reveal.is-right .qz-verdict-word { color: var(--wq-cobalt); }
.qz-reveal.is-wrong .qz-verdict-word { color: var(--wq-pink); }
.qz-gained { margin: 6px 0 0; font: 700 18px var(--wq-text); }
.qz-answer { display: flex; align-items: center; gap: 10px; padding: 12px 14px; border: 3px solid var(--wq-plum); border-radius: 16px; background: var(--c); color: var(--ink); font: 700 17px/1.3 var(--wq-text); }
.qz-answer .wq-mark { color: var(--ink); flex: none; }
.qz-funny { margin: 0; font: 500 19px/1.45 var(--wq-text); padding-left: 14px; border-left: 6px solid var(--wq-lemon); }
.qz-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-top: 6px; }
.qz-row.center { justify-content: center; }
.qz-running { font: 700 16px var(--wq-text); }

.qz-done { position: relative; display: grid; justify-items: center; text-align: center; gap: 8px; }
.qz-kicker { margin: 0; font: 700 16px var(--wq-text); }
.qz-score { margin: 0; line-height: 1; }
.qz-score b { font: 400 clamp(64px, 18vw, 104px)/1 var(--wq-display); color: var(--wq-cobalt); letter-spacing: -.03em; }
.qz-score span { font: 700 18px var(--wq-text); margin-left: 6px; }
.qz-rank-title { margin: 6px 0 0; font: 400 clamp(24px, 6vw, 32px)/1.05 var(--wq-display); background: var(--wq-lemon); border: 3px solid var(--wq-plum); padding: 8px 18px; border-radius: 16px; transform: rotate(-2deg); }
.qz-correct { margin: 4px 0 0; font: 700 16px var(--wq-text); }
.qz-dots { display: flex; gap: 6px; list-style: none; padding: 0; margin: 2px 0 8px; }
.qz-dots li { width: 16px; height: 16px; border-radius: 50%; border: 3px solid var(--wq-plum); }
.qz-dots li.is-right { background: var(--wq-mint); }
.qz-dots li.is-wrong { background: var(--wq-white); }

.qz-board { background: var(--wq-lemon); color: var(--wq-plum); border: 4px solid var(--wq-plum); border-radius: 28px; padding: 20px 18px; box-shadow: 8px 8px 0 var(--wq-plum); }
.qz-board h3 { margin: 0; font: 400 28px/1 var(--wq-display); }
.qz-board-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.qz-live { display: inline-flex; align-items: center; gap: 7px; padding: 4px 10px 4px 8px; border: 3px solid var(--wq-plum); border-radius: 999px; background: var(--wq-white); font: 700 13px var(--wq-text); }
.qz-live i { position: relative; width: 9px; height: 9px; border-radius: 50%; background: var(--wq-pink); }
.qz-live i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid var(--wq-pink); animation: wq-ring 1.8s ease-out infinite; }
.qz-ranks li.is-fresh { box-shadow: 4px 4px 0 var(--wq-cobalt); }
.wq.is-armed .qz-ranks li.is-fresh { animation: wq-drop-in .7s cubic-bezier(.3,1.5,.5,1); }
.qz-board-line { margin: 6px 0 14px; font: 500 15px/1.4 var(--wq-text); }
.qz-ranks { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.qz-ranks li { display: grid; grid-template-columns: 30px 1fr auto auto; align-items: center; gap: 10px; padding: 8px 12px; background: var(--wq-white); border: 3px solid var(--wq-plum); border-radius: 14px; font: 500 16px var(--wq-text); }
.qz-ranks li:first-child { background: var(--wq-pink); color: var(--wq-white); }
.qz-ranks li.is-me { outline: 3px dashed var(--wq-cobalt); outline-offset: 2px; }
.qz-pos { font: 400 17px var(--wq-display); display: grid; place-items: center; }
.qz-who { font-weight: 700; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.qz-right { font-size: 14px; opacity: .8; font-variant-numeric: tabular-nums; }
.qz-ranks b { font: 400 17px var(--wq-display); font-variant-numeric: tabular-nums; }
@media (prefers-reduced-motion: reduce) { .qz-timer i { animation: none; transform: scaleX(var(--k, 1)); } }
`
