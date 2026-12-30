// The teacher's screens: the bar, the setup, the race (made for a projector), the private view and the
// report. Colours only from the palette's variables (UI_VARS in palette.ts) and a team's own colour
// (`--nl-team`); a status is always an icon and a word as well. Layout by the page's width: a phone is
// under 720 px, a projector 1600 px and up.

export const ORG_CSS = `
.nl-wrap.nl-org { width: min(1880px, 100%); }
.nl-linkbtn { border: none; background: none; padding: 6px 0; cursor: pointer; font-weight: 700; font-size: 14px; color: var(--nl-soft); text-decoration: underline; text-underline-offset: 3px; }
.nl-teacherlink { text-align: center; }

/* The bar */
.nl-orgbar { display: flex; align-items: center; gap: 10px 16px; flex-wrap: wrap; padding: 10px 12px; border-radius: 18px; background: var(--nl-paper); border: 1px solid var(--nl-line); box-shadow: 0 8px 24px var(--nl-shadow); position: sticky; top: 8px; z-index: 12; }
.nl-orgid { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; min-width: 0; }
.nl-orgid > b { font: 800 18px var(--nl-display); letter-spacing: -.01em; white-space: nowrap; }
.nl-orgbadge { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 8px; background: var(--nl-ink); color: var(--nl-bg); font: 700 11.5px var(--nl-mono); letter-spacing: .08em; text-transform: uppercase; }
.nl-phase { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 99px; font-size: 13px; font-weight: 800; background: var(--nl-glass); border: 1px solid var(--nl-line); }
.nl-phase::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--nl-soft); }
.nl-phase.play::before { background: var(--nl-good); animation: nl-pulse 1.4s infinite; }
.nl-phase.countdown::before { background: var(--nl-neon); animation: nl-pulse .5s infinite; }
.nl-phase.paused::before { background: var(--nl-warn); border-radius: 2px; }
.nl-tabs { display: inline-flex; gap: 4px; padding: 4px; border-radius: 14px; background: var(--nl-glass); border: 1px solid var(--nl-line); margin-left: auto; }
.nl-tabs button { display: inline-flex; align-items: center; gap: 6px; min-height: 38px; padding: 0 14px; border: none; border-radius: 10px; background: none; cursor: pointer; font-weight: 800; font-size: 14.5px; color: var(--nl-soft) !important; }
.nl-tabs button.on { background: var(--nl-paper); color: var(--nl-ink) !important; box-shadow: 0 2px 8px var(--nl-shadow); }
.nl-orgctl { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.nl-tabs + .nl-orgctl { margin-left: 0; }
.nl-orgid + .nl-orgctl { margin-left: auto; }
.nl-orgctl .nl-badge { background: var(--nl-glass-2); }
@container nl (max-width: 719px) {
  .nl-orgbar { position: static; padding: 10px; gap: 8px; }
  .nl-orgid > b { display: none; }
  .nl-tabs { margin-left: 0; order: 3; width: 100%; box-sizing: border-box; }
  .nl-tabs button { flex: 1; justify-content: center; padding: 0 8px; font-size: 13.5px; }
  .nl-orgctl { margin-left: auto; }
}
.nl-toast { margin: 0; align-self: center; padding: 8px 16px; border-radius: 12px; background: var(--nl-bad); color: var(--nl-on-brand); font-weight: 800; font-size: 14px; animation: nl-in .2s ease; }

/* Dialogs */
.nl-modal { position: fixed; inset: 0; z-index: 30; display: grid; place-items: center; padding: 16px; background: var(--nl-scrim); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.nl-dialog { width: min(460px, 100%); box-sizing: border-box; padding: 22px; border-radius: 22px; background: var(--nl-paper); border: 1px solid var(--nl-line); box-shadow: 0 24px 60px var(--nl-shadow); display: flex; flex-direction: column; gap: 12px; animation: nl-in .2s ease; }
.nl-dialog h2 { font-size: 24px; font-weight: 800; letter-spacing: -.02em; }
.nl-dialog p { margin: 0; font-size: 15.5px; line-height: 1.45; }
.nl-dialog .nl-small { font-size: 13.5px; }
.nl-dialogicon { width: 54px; height: 54px; border-radius: 16px; display: grid; place-items: center; background: var(--nl-glass-2); }
.nl-moves { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; max-height: 40vh; overflow: auto; }
.nl-moves li { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 12px; background: var(--nl-glass); font-weight: 700; font-size: 15px; }

/* Setup */
.nl-setup { display: grid; gap: 14px; grid-template-columns: minmax(0, 1fr); }
@container nl (min-width: 960px) { .nl-setup { grid-template-columns: minmax(0, 1fr) 360px; align-items: start; } .nl-settings { position: sticky; top: 84px; } }
.nl-setup-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.nl-setup-head .nl-title { font-size: clamp(34px, 5.4cqw, 64px); }
.nl-bigcount { margin: 0; display: flex; align-items: baseline; gap: 8px; }
.nl-bigcount b { font: 800 clamp(44px, 6cqw, 72px) var(--nl-display); line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.nl-bigcount span { font-weight: 800; color: var(--nl-soft); font-size: 16px; }
.nl-movetip { margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 14px; border-radius: 14px; background: var(--nl-glass); font-weight: 700; font-size: 14.5px; }
.nl-movetip.on { background: color-mix(in oklch, var(--nl-neon) 12%, var(--nl-paper)); outline: 2px solid var(--nl-brand); }
.nl-movetip .nl-btn { margin-left: auto; }
.nl-teamboard { display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.nl-teamboard:has(> .nl-teamcol:nth-child(4)) { grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); }
@container nl (max-width: 719px) { .nl-teamboard { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } }
.nl-teamcol { border-radius: 16px; border: 1px solid var(--nl-line); background: var(--nl-glass); padding: 10px; display: flex; flex-direction: column; gap: 8px; border-top: 5px solid var(--nl-team, var(--nl-line)); min-width: 0; }
.nl-teamcol.loose { border-top-style: dashed; border-top-color: var(--nl-soft); }
.nl-teamcol header { display: flex; align-items: center; gap: 8px; justify-content: space-between; }
.nl-teamcol header .nl-teamtag { flex-wrap: wrap; row-gap: 0; }
.nl-size { min-width: 28px; height: 28px; border-radius: 99px; display: inline-grid; place-items: center; font: 700 14px var(--nl-mono); background: var(--nl-paper); border: 1px solid var(--nl-line); flex: none; }
.nl-size.off { border-color: var(--nl-warn); box-shadow: 0 0 0 2px color-mix(in oklch, var(--nl-warn) 30%, transparent); }
.nl-teamcol ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 5px; }
.nl-teamcol .nl-empty { padding: 8px 10px; font-size: 13px; }
.nl-kid { width: 100%; display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 4px 10px 4px 5px; border-radius: 12px; border: 1px solid var(--nl-line); background: var(--nl-paper); cursor: grab; text-align: left; }
.nl-kid b { font-size: 14.5px; font-weight: 800; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.nl-kid small { margin-left: auto; font-size: 11.5px; font-weight: 700; color: var(--nl-soft); white-space: nowrap; }
.nl-kid svg { flex: none; }
.nl-kid.on { outline: 3px solid var(--nl-brand); background: color-mix(in oklch, var(--nl-neon) 10%, var(--nl-paper)); }
.nl-movehere { width: 100%; }
.nl-settings h3 { margin-bottom: -4px; }
.nl-setting { display: flex; flex-direction: column; gap: 8px; }
.nl-setting > span { font-weight: 800; font-size: 14.5px; }
.nl-setting.row { flex-direction: row; align-items: center; justify-content: space-between; }
.nl-levels { display: flex; flex-direction: column; gap: 6px; }
.nl-levels button { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 9px 12px; border-radius: 12px; border: 1px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; text-align: left; }
.nl-levels button b { font-size: 15px; font-weight: 800; }
.nl-levels button small { font-size: 12.5px; color: var(--nl-soft); font-weight: 600; }
.nl-levels button.on { border-color: var(--nl-brand); outline: 2px solid var(--nl-brand); background: color-mix(in oklch, var(--nl-neon) 8%, var(--nl-paper)); }
.nl-stepper { display: inline-flex; align-items: center; gap: 8px; }
.nl-stepper .nl-icon-btn { font-size: 20px; font-weight: 800; }
.nl-stepper .nl-icon-btn:disabled { opacity: .35; cursor: default; }
.nl-stepper output { min-width: 64px; text-align: center; }
.nl-stepper output b { font: 700 24px var(--nl-mono); }
.nl-stepper output small { font-size: 12px; font-weight: 700; color: var(--nl-soft); margin-left: 3px; }
.nl-start { width: 100%; margin-top: 4px; }

/* The race */
.nl-racewrap { display: flex; flex-direction: column; gap: 12px; }
.nl-racehead { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.nl-legend { list-style: none; margin: 0 0 0 auto; padding: 0; display: flex; gap: 12px; flex-wrap: wrap; font-size: 13px; font-weight: 700; color: var(--nl-soft); }
.nl-legend li { display: inline-flex; align-items: center; gap: 5px; }
.nl-legend li.open .nl-icon, .nl-locklist li.open .nl-icon { color: var(--nl-good); }
.nl-legend li.trying .nl-icon, .nl-locklist li.trying .nl-icon { color: var(--nl-warn); }
.nl-banner { margin: 0; display: flex; align-items: center; justify-content: center; gap: 10px; padding: 12px 16px; border-radius: 16px; background: var(--nl-ink); color: var(--nl-bg); font: 800 clamp(16px, 2cqw, 24px) var(--nl-display); }
.nl-podium h2 { font-size: clamp(24px, 3cqw, 40px); }
.nl-podium ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); }
.nl-podium li { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 14px; background: var(--nl-glass); }
.nl-podium li.first { background: color-mix(in oklch, var(--nl-live) 12%, var(--nl-paper)); outline: 2px solid var(--nl-live); }
.nl-podium .nl-place { font-size: 20px; }
.nl-podium .nl-place, .nl-podium .nl-raceinfo { flex: none; white-space: nowrap; }
.nl-podium li .nl-teamtag { min-width: 0; flex-wrap: wrap; row-gap: 0; }
.nl-podium li .nl-teamtag b { white-space: nowrap; }
.nl-raceboard { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
@container nl (min-width: 1200px) { .nl-raceboard { grid-template-columns: minmax(0, 1fr) 280px; align-items: start; } }
.nl-raceboard .nl-chat { flex-direction: column; border: 1px solid var(--nl-line); border-radius: 18px; padding: 12px 14px; min-height: 180px; }
.nl-raceboard .nl-chat li { display: block !important; white-space: normal; }
/*
 * The race's columns: up to 4 teams in one row, 5 to 8 in two rows of up to 4 ("rows-2", see Race.tsx).
 * Each card is its own container ("nl-card"): the clock, the names and the lock rows are sized by the card's
 * width (and on the projector by the screen's height), so nothing spills out of it and no name is cut: a
 * narrow card shows the data's short labels ("Router", "Estante", …) instead.
 */
.nl-columns { display: grid; gap: 10px; grid-template-columns: repeat(var(--nl-cols, 3), minmax(0, 1fr)); }
@container nl (max-width: 719px) { .nl-columns { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; } }
.nl-teamrace { container: nl-card / inline-size; display: flex; flex-direction: column; gap: 10px; padding: 12px clamp(10px, 4cqi, 18px); border-radius: 18px; background: var(--nl-paper); border: 1px solid var(--nl-line); border-top: 6px solid var(--nl-team); box-shadow: 0 10px 26px var(--nl-shadow); min-width: 0; transition: transform .3s; }
.nl-teamrace.out { box-shadow: 0 0 0 3px color-mix(in oklch, var(--nl-live) 40%, transparent), 0 16px 40px color-mix(in oklch, var(--nl-live) 22%, var(--nl-shadow)); }
.nl-teamrace.timeup { opacity: .7; }
.nl-teamrace header { display: flex; align-items: center; gap: clamp(6px, 3cqi, 14px); min-width: 0; }
.nl-teamrace header .nl-teamtag { flex-wrap: wrap; row-gap: 0; min-width: 0; font-size: clamp(15px, 7cqi, 30px); }
.nl-teamrace header .nl-teamtag b { white-space: nowrap; }
.nl-teamrace header .nl-teamtag small { font-size: max(11px, .45em); }
.nl-pos { flex: none; min-width: clamp(30px, 12cqi, 64px); height: clamp(30px, 12cqi, 64px); border-radius: 12px; display: grid; place-items: center; font: 700 clamp(14px, 5.2cqi, 28px) var(--nl-mono); background: var(--nl-ink); color: var(--nl-bg); white-space: nowrap; }
.nl-teamtime { display: flex; align-items: baseline; justify-content: space-between; gap: 2cqi; flex-wrap: nowrap; min-width: 0; }
.nl-teamtime > b:not(.nl-timeup) { display: inline-flex; align-items: center; gap: .1em; font: 700 clamp(24px, 17cqi, 92px) var(--nl-mono); font-variant-numeric: tabular-nums; white-space: nowrap; line-height: 1; }
.nl-teamtime > b .nl-icon { width: .36em; height: .36em; }
.nl-teamtime > b.low { color: var(--nl-bad); }
.nl-teamtime small { flex: none; font-weight: 800; font-size: clamp(12px, 4.6cqi, 22px); color: var(--nl-soft); white-space: nowrap; }
.nl-teamtime .nl-live { white-space: nowrap; font-size: clamp(12px, 4.6cqi, 22px); }
.nl-teamrace.out .nl-teamtime { flex-wrap: wrap; row-gap: 4px; }
.nl-timeup { font: 800 clamp(16px, 7cqi, 34px) var(--nl-display); color: var(--nl-soft); white-space: nowrap; line-height: 1.1; }
.nl-meter { height: 8px; border-radius: 99px; background: var(--nl-glass-2); overflow: hidden; flex: none; }
.nl-meter i { display: block; height: 100%; border-radius: inherit; background: var(--nl-team); transition: width .6s cubic-bezier(.3,1.3,.5,1); }
.nl-locklist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.nl-locklist li { display: flex; align-items: center; gap: .5em; padding: 6px .55em; border-radius: 10px; font-size: clamp(13px, 7cqi, 28px); font-weight: 700; line-height: 1.15; color: var(--nl-soft); background: var(--nl-glass); min-width: 0; }
.nl-locklist li .nl-icon { flex: none; width: 1.05em; height: 1.05em; }
.nl-lockname { min-width: 0; overflow-wrap: break-word; }
.nl-lockname .short { display: none; }
@container nl-card (max-width: 299px) { .nl-lockname .full { display: none; } .nl-lockname .short { display: inline; } }
.nl-locklist li.open { color: var(--nl-ink); background: color-mix(in oklch, var(--nl-good) 14%, var(--nl-paper)); }
.nl-locklist li.trying { color: var(--nl-ink); background: color-mix(in oklch, var(--nl-warn) 16%, var(--nl-paper)); }
.nl-locklist li.trying .nl-icon { animation: nl-pulse 1.2s infinite; }
.nl-locklist li.door { margin-top: 2px; border: 1px dashed var(--nl-line); background: none; }
.nl-locklist li.door.open { border-style: solid; border-color: var(--nl-live); background: color-mix(in oklch, var(--nl-live) 12%, var(--nl-paper)); }
/* Two rows of teams: the short labels, and on a card wide enough the six locks in two columns, the door across. */
@container nl-card (min-width: 260px) {
  .nl-columns.rows-2 .nl-locklist { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .nl-columns.rows-2 .nl-locklist li.door { grid-column: 1 / -1; }
}
.nl-columns.rows-2 .nl-lockname .full { display: none; }
.nl-columns.rows-2 .nl-lockname .short { display: inline; }
.nl-teamrace footer { font-size: clamp(12px, 4cqi, 18px); font-weight: 700; color: var(--nl-soft); }
.nl-racewrap.paused .nl-columns { opacity: .75; }
/* On the projector the race fills the screen's height, sized by it too, so the back row can read it. */
@container nl (min-width: 1600px) {
  .nl-org.projecting { min-height: 100vh; }
  .nl-org.projecting .nl-racewrap { flex: 1; }
  .nl-org.projecting .nl-raceboard { flex: 1; align-items: stretch; grid-template-columns: minmax(0, 1fr) 320px; }
  .nl-org.projecting .nl-raceboard:has(.rows-2) { grid-template-columns: minmax(0, 1fr) 250px; }
  .nl-org.projecting .nl-columns { align-items: stretch; grid-auto-rows: 1fr; }
  .nl-org.projecting .nl-teamrace { padding: 1.8vh clamp(12px, 4cqi, 20px); gap: 1.4vh; }
  .nl-org.projecting .nl-teamrace header .nl-teamtag { font-size: clamp(18px, min(7cqi, 3vh), 32px); }
  .nl-org.projecting .nl-pos { min-width: clamp(40px, min(12cqi, 6.4vh), 72px); height: clamp(40px, min(12cqi, 6.4vh), 72px); font-size: clamp(18px, min(5.2cqi, 2.8vh), 32px); border-radius: 14px; }
  .nl-org.projecting .nl-teamtime > b:not(.nl-timeup) { font-size: clamp(36px, min(17cqi, 8vh), 96px); }
  .nl-org.projecting .nl-teamtime small, .nl-org.projecting .nl-teamtime .nl-live { font-size: clamp(14px, min(4.6cqi, 2.2vh), 24px); }
  .nl-org.projecting .nl-timeup { font-size: clamp(22px, min(7cqi, 4vh), 40px); }
  .nl-org.projecting .nl-meter { height: 1.1vh; }
  .nl-org.projecting .nl-locklist { flex: 1; gap: .7vh; }
  .nl-org.projecting .nl-locklist li { flex: 1; min-height: 4.4vh; font-size: clamp(16px, min(7cqi, 2.6vh), 30px); padding: 0 .6em; border-radius: 12px; }
  .nl-org.projecting .nl-teamrace footer { font-size: clamp(13px, min(4cqi, 1.7vh), 20px); }
  /* Two rows: the screen's height is shared, so the height sets the sizes more. */
  .nl-org.projecting .nl-columns.rows-2 .nl-teamrace { padding: 1.2vh clamp(12px, 4cqi, 20px); gap: .9vh; }
  .nl-org.projecting .nl-columns.rows-2 .nl-teamrace header .nl-teamtag { font-size: clamp(18px, min(7cqi, 2.6vh), 30px); }
  .nl-org.projecting .nl-columns.rows-2 .nl-pos { min-width: clamp(36px, min(12cqi, 4.6vh), 60px); height: clamp(36px, min(12cqi, 4.6vh), 60px); font-size: clamp(16px, min(5.2cqi, 2.2vh), 26px); }
  .nl-org.projecting .nl-columns.rows-2 .nl-teamtime > b:not(.nl-timeup) { font-size: clamp(32px, min(17cqi, 5.6vh), 72px); }
  .nl-org.projecting .nl-columns.rows-2 .nl-teamtime small, .nl-org.projecting .nl-columns.rows-2 .nl-teamtime .nl-live { font-size: clamp(14px, min(4.6cqi, 2vh), 22px); }
  .nl-org.projecting .nl-columns.rows-2 .nl-locklist { gap: .6vh; }
  .nl-org.projecting .nl-columns.rows-2 .nl-locklist li { min-height: 3.6vh; font-size: clamp(16px, min(6.4cqi, 2.3vh), 28px); }
  .nl-org.projecting .nl-columns.rows-2 .nl-teamrace footer { display: none; }
  .nl-org.projecting .nl-legend { font-size: clamp(15px, 1.9vh, 22px); }
  .nl-org.projecting .nl-racehead .nl-live, .nl-org.projecting .nl-viewers { font-size: clamp(14px, 1.8vh, 20px); }
  .nl-org.projecting .nl-raceboard .nl-chat { gap: 1.2vh; }
  .nl-org.projecting .nl-raceboard .nl-chat h3 { font-size: clamp(12px, 1.4vh, 16px); }
  .nl-org.projecting .nl-raceboard .nl-chat ol { gap: 1vh; }
  .nl-org.projecting .nl-raceboard .nl-chat li { font-size: clamp(15px, 1.9vh, 21px); }
}
@container nl (max-width: 719px) {
  .nl-teamrace { padding: 9px; gap: 7px; border-radius: 14px; }
  .nl-pos { border-radius: 9px; }
  .nl-teamrace .nl-teamtag small { display: none; }
  .nl-locklist li { padding: 4px 6px; }
  .nl-legend { margin-left: 0; width: 100%; }
  .nl-raceboard .nl-chat { display: none; }
}

/* The private view */
.nl-private { display: flex; flex-direction: column; gap: 12px; }
.nl-privnote, .nl-reporthead { margin: 0; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-weight: 700; font-size: 14px; color: var(--nl-soft); }
.nl-privnote .nl-btn { margin-left: auto; }
.nl-classfails ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px 18px; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); }
.nl-classfails li { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(60px, 1fr) 28px; align-items: center; gap: 10px; }
.nl-topicname { display: flex; flex-direction: column; min-width: 0; }
.nl-topicname b { font-size: 14px; }
.nl-topicname small { font-size: 12px; color: var(--nl-soft); font-weight: 700; }
.nl-hbar, .nl-cellbar { display: block; height: 8px; border-radius: 99px; background: var(--nl-glass-2); overflow: hidden; }
.nl-hbar i, .nl-cellbar i { display: block; height: 100%; border-radius: inherit; background: var(--nl-warn); }
.nl-num { font: 700 15px var(--nl-mono); text-align: right; font-variant-numeric: tabular-nums; }
.nl-teamcards { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
@container nl (max-width: 719px) { .nl-teamcards { grid-template-columns: minmax(0, 1fr); } }
.nl-teamcard { border-top: 6px solid var(--nl-team); gap: 10px; }
.nl-teamcard header { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.nl-teamstat { font: 700 14px var(--nl-mono); color: var(--nl-soft); }
.nl-stuck { margin: 0; display: flex; align-items: center; gap: 8px; padding: 8px 10px; border-radius: 12px; background: var(--nl-glass); font-weight: 800; font-size: 14.5px; }
.nl-stuck.on { background: color-mix(in oklch, var(--nl-warn) 18%, var(--nl-paper)); }
.nl-failchips { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.nl-failchips li { display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 10px; border-radius: 99px; background: var(--nl-glass); border: 1px solid var(--nl-line); font-size: 12.5px; font-weight: 700; }
.nl-failchips li b { min-width: 20px; height: 20px; border-radius: 99px; display: inline-grid; place-items: center; background: var(--nl-warn); color: var(--nl-ink); font: 700 12px var(--nl-mono); }
.nl-failchips li.done { opacity: .6; }
.nl-hintrow { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; font-weight: 700; font-size: 14px; }
.nl-hintrow > span { display: inline-flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.nl-hintrow small { color: var(--nl-soft); }
.nl-members-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.nl-members-list li { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 5px 8px; border-radius: 10px; background: var(--nl-glass); font-size: 14px; }
.nl-members-list li b { font-weight: 800; }
.nl-members-list li small { color: var(--nl-soft); font-weight: 700; font-size: 12.5px; }
.nl-members-list em, .nl-mark { font-style: normal; font-size: 11.5px; font-weight: 800; padding: 2px 8px; border-radius: 99px; background: var(--nl-glass-2); color: var(--nl-ink); }
.nl-members-list li.quiet em:first-of-type { background: color-mix(in oklch, var(--nl-warn) 30%, var(--nl-paper)); }
.nl-members-list li.away { opacity: .6; }
.nl-members-list li.gone { opacity: .55; background: none; border: 1px dashed var(--nl-line); }
.nl-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.nl-members-list select { margin-left: auto; min-height: 34px; max-width: 130px; border-radius: 10px; border: 1px solid var(--nl-line); background: var(--nl-paper); color: var(--nl-ink); font: inherit; font-size: 13px; font-weight: 700; padding: 0 6px; }

/* The report */
.nl-report { display: flex; flex-direction: column; gap: 12px; }
.nl-headline { gap: 8px; align-items: flex-start; }
.nl-headline h2 { font-size: clamp(24px, 3.4cqw, 38px); line-height: 1.1; max-width: 32ch; }
.nl-lead { margin: 0; font-size: 18px; font-weight: 800; }
.nl-headline > p { margin: 0; font-size: 15.5px; line-height: 1.45; }
.nl-saverow { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: 6px; }
.nl-tablewrap { overflow-x: auto; margin: 0 -4px; padding: 0 4px; }
.nl-table { width: 100%; border-collapse: collapse; font-size: 14px; min-width: 620px; }
.nl-table th, .nl-table td { text-align: left; padding: 9px 10px; border-bottom: 1px solid var(--nl-line); vertical-align: middle; }
.nl-table thead th { font: 700 11.5px var(--nl-mono); letter-spacing: .06em; text-transform: uppercase; color: var(--nl-soft); white-space: nowrap; }
.nl-table tbody th { font-weight: 800; white-space: nowrap; }
.nl-table tbody th .nl-mark { margin-left: 6px; }
.nl-table tr.hard th, .nl-table tr.hard td { background: color-mix(in oklch, var(--nl-warn) 10%, transparent); }
.nl-table td .nl-cellbar { width: 70px; display: inline-block; vertical-align: middle; margin-right: 8px; }
.nl-table td .nl-cellbar i { background: var(--nl-good); }
.nl-topics, .nl-tries { display: flex; flex-wrap: wrap; gap: 4px; }
.nl-topics i { font-style: normal; font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: color-mix(in oklch, var(--nl-good) 16%, var(--nl-paper)); }
.nl-tries span { font-size: 12px; font-weight: 600; color: var(--nl-soft); padding: 2px 8px; border-radius: 99px; background: var(--nl-glass); }
.nl-tries b { color: var(--nl-ink); font-family: var(--nl-mono); }
.nl-spread { display: inline-flex; align-items: center; font-weight: 700; font-size: 13px; white-space: nowrap; }
.nl-spread .nl-cellbar i { background: var(--nl-neon-2); }
.nl-spread.low .nl-cellbar i { background: var(--nl-warn); }
/* The report on a phone: each row a card, each cell a labelled line, chips on one line. */
@container nl (max-width: 719px) {
  .nl-tablewrap { overflow: visible; margin: 0; padding: 0; }
  .nl-table { min-width: 0; }
  .nl-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .nl-table, .nl-table tbody, .nl-table tr, .nl-table th, .nl-table td { display: block; }
  .nl-table tr { padding: 10px 12px; margin-bottom: 8px; border-radius: 14px; background: var(--nl-glass); }
  .nl-table tbody th { padding: 0 0 6px; border: 0; font-size: 16px; white-space: normal; display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
  .nl-table tbody th .nl-mark { margin-left: 0; }
  .nl-table td { display: flex; align-items: center; gap: 10px; padding: 4px 0; border: 0; text-align: left; min-width: 0; }
  .nl-table td::before { content: attr(data-label); flex: none; width: 34%; font: 700 10.5px var(--nl-mono); letter-spacing: .05em; text-transform: uppercase; color: var(--nl-soft); }
  .nl-table td .nl-topics, .nl-table td .nl-tries { flex-wrap: nowrap; overflow-x: auto; min-width: 0; scrollbar-width: none; }
  .nl-table td .nl-topics > *, .nl-table td .nl-tries > * { flex: none; white-space: nowrap; }
}
.nl-saved ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.nl-saved li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 12px; background: var(--nl-glass); }
.nl-saved li span { display: flex; flex-direction: column; flex: 1; min-width: 0; }
.nl-saved li small { color: var(--nl-soft); font-weight: 600; font-size: 13px; }
`
