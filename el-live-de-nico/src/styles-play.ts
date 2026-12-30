// The styles of the lobby, the game, the locks and the end. Colours only from the palette's variables
// (UI_VARS in palette.ts) and a team's own colour (`--nl-team`, set from the palette); layout by the page's
// width (container queries): a phone is under 720 px.

export const PLAY_CSS = `
.nl-icon, .nl-glyph { flex: none; display: inline-block; vertical-align: middle; }
.nl-card { background: var(--nl-paper); border: 1px solid var(--nl-line); border-radius: 20px; padding: clamp(14px, 2.2cqw, 22px); box-shadow: 0 10px 30px var(--nl-shadow); display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.nl-card h2 { font-size: clamp(22px, 3cqw, 28px); font-weight: 800; letter-spacing: -.02em; }
.nl-card h3 { margin: 0; font: 800 12px var(--nl-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--nl-soft); }
.nl-small { margin: 0; font-size: 14px; color: var(--nl-soft); font-weight: 600; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.nl-fail { color: var(--nl-bad); font-weight: 600; }
.nl-ok { color: var(--nl-good); flex-wrap: nowrap; align-items: flex-start; }
.nl-note { margin: 0; font-size: 14px; color: var(--nl-soft); line-height: 1.5; }
.nl-note b { color: var(--nl-ink); }
.nl-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }

/* Buttons and fields */
.nl-btn { display: inline-flex; align-items: center; justify-content: center; gap: 7px; min-height: 46px; padding: 0 18px; border-radius: 14px; border: none; cursor: pointer; font-weight: 800 !important; font-size: 16px !important; background: var(--nl-brand); color: var(--nl-on-brand) !important; box-shadow: 0 6px 18px color-mix(in oklch, var(--nl-neon) 35%, transparent); transition: transform .12s, filter .12s; -webkit-tap-highlight-color: transparent; }
.nl-btn:active:not(:disabled) { transform: scale(.97); }
.nl-btn:hover:not(:disabled) { filter: brightness(1.06); }
.nl-btn:disabled { opacity: .45; cursor: default; box-shadow: none; }
.nl-btn.big { min-height: 54px; font-size: 18px !important; padding: 0 24px; }
.nl-btn.small { min-height: 40px; font-size: 14px !important; padding: 0 12px; border-radius: 11px; }
.nl-btn.ghost { background: var(--nl-glass); color: var(--nl-ink) !important; border: 1px solid var(--nl-line); box-shadow: none; }
.nl-btn.grow { flex: 1; }
.nl-icon-btn { width: 40px; height: 40px; border-radius: 12px; border: 1px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; display: inline-grid; place-items: center; }
.nl-field { display: flex; gap: 8px; align-items: stretch; }
.nl-field input { flex: 1; min-width: 0; min-height: 50px; padding: 0 14px; border-radius: 14px; border: 2px solid var(--nl-line); background: var(--nl-bg); color: var(--nl-ink); font: 700 19px Figtree, system-ui, sans-serif; outline: none; }
.nl-field input:focus { border-color: var(--nl-brand); box-shadow: 0 0 0 4px color-mix(in oklch, var(--nl-neon) 18%, transparent); }
.nl-field input::placeholder { color: var(--nl-soft); font-weight: 600; }

/* Team tag: the team colour always with its name */
.nl-teamtag { display: inline-flex; align-items: center; gap: 7px; font-size: 15px; min-width: 0; }
.nl-teamtag i { width: 14px; height: 14px; border-radius: 50%; background: var(--nl-team); box-shadow: 0 0 0 3px color-mix(in oklch, var(--nl-team) 25%, transparent); flex: none; }
.nl-teamtag b { font-weight: 800; white-space: nowrap; }
.nl-teamtag small { font-size: 12px; font-weight: 600; color: var(--nl-soft); }
.nl-teamtag.small { font-size: 13px; }
.nl-teamtag.small i { width: 11px; height: 11px; }

/* Lobby */
.nl-lobby { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
@container nl (min-width: 900px) { .nl-lobby { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: start; } }
.nl-step { display: flex; flex-direction: column; gap: 8px; }
.nl-step > span:first-child { font: 800 12px var(--nl-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--nl-soft); }
.nl-chars { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.nl-chars button { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 4px 9px; border-radius: 14px; border: 2px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; min-width: 0; }
.nl-chars button b { font-size: 14px; font-weight: 800; }
.nl-chars button small { font-size: 11px; color: var(--nl-soft); font-weight: 600; text-align: center; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.nl-chars button.on { border-color: var(--nl-brand); background: color-mix(in oklch, var(--nl-neon) 12%, var(--nl-paper)); box-shadow: 0 0 0 3px color-mix(in oklch, var(--nl-neon) 20%, transparent); }
.nl-teams { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.nl-teams button { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 10px 12px; border-radius: 14px; border: 2px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; text-align: left; min-height: 60px; }
.nl-teams button.on { border-color: var(--nl-ink); background: var(--nl-glass-2); }
.nl-teams .nl-teamtag { flex-wrap: wrap; row-gap: 0; }
.nl-members { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 700; color: var(--nl-soft); }
.nl-wait { gap: 12px; }
.nl-waiting { margin: 0; display: flex; align-items: center; gap: 10px; font: 800 clamp(18px, 2.4cqw, 22px) var(--nl-display); letter-spacing: -.01em; }
.nl-dots { display: inline-flex; gap: 4px; }
.nl-dots i { width: 7px; height: 7px; border-radius: 50%; background: var(--nl-neon); animation: nl-pulse 1.2s infinite; }
.nl-dots i:nth-child(2) { animation-delay: .2s; } .nl-dots i:nth-child(3) { animation-delay: .4s; }
.nl-stagebox.small { border-radius: 16px; box-shadow: none; }
.nl-roster { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.nl-roster li { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; font-size: 14px; padding: 8px 10px; border-radius: 12px; background: var(--nl-glass); }
.nl-roster li > span:last-child { color: var(--nl-soft); font-weight: 600; }
.nl-noteam { font-size: 13px; }

/* Playing: the team bar */
.nl-playing { gap: 12px; padding-top: 0; }
.nl-hud { position: sticky; top: 0; z-index: 6; display: flex; align-items: center; gap: 8px 12px; flex-wrap: wrap; padding: 10px clamp(10px, 2cqw, 16px); margin: 0 calc(-1 * clamp(10px, 2.4cqw, 28px)); background: color-mix(in oklch, var(--nl-bg) 88%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border-bottom: 1px solid var(--nl-line); }
.nl-timer { position: relative; display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 12px; background: var(--nl-ink); color: var(--nl-bg); font: 700 22px var(--nl-mono); font-variant-numeric: tabular-nums; }
.nl-timer.low { background: var(--nl-bad); color: var(--nl-on-brand); animation: nl-pulse 1s infinite; }
.nl-timer.paused { background: var(--nl-glass-2); color: var(--nl-ink); }
.nl-penalty { position: absolute; left: 50%; top: 100%; transform: translateX(-50%); margin-top: 6px; padding: 3px 9px; border-radius: 8px; background: var(--nl-bad); color: var(--nl-on-brand); font: 700 15px var(--nl-mono); white-space: nowrap; animation: nl-drop 2.6s ease forwards; pointer-events: none; }
.nl-progress { list-style: none; margin: 0; padding: 0; display: flex; gap: 4px; }
.nl-progress li { width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--nl-glass); border: 1px solid var(--nl-line); color: var(--nl-soft); }
.nl-progress li.on { background: var(--nl-good); border-color: transparent; color: var(--nl-on-brand); }
.nl-progress li.door { margin-left: 4px; }
.nl-hintbox { position: relative; margin-left: auto; }
.nl-hintbtn { gap: 6px; }
.nl-badge { min-width: 22px; height: 22px; border-radius: 99px; background: var(--nl-warn); color: var(--nl-ink); font: 700 13px var(--nl-mono); display: inline-grid; place-items: center; padding: 0 5px; }
.nl-pop { position: absolute; right: 0; top: calc(100% + 8px); width: min(300px, 86vw); padding: 14px; border-radius: 16px; background: var(--nl-paper); border: 1px solid var(--nl-line); box-shadow: 0 18px 40px var(--nl-shadow); z-index: 8; display: flex; flex-direction: column; gap: 10px; }
.nl-pop p { margin: 0; font-weight: 700; font-size: 15px; line-height: 1.4; }
.nl-pop p.nl-hintfail { color: var(--nl-bad); }
@container nl (max-width: 719px) {
  .nl-hud { gap: 6px; padding: 8px 10px; }
  .nl-hud > .nl-teamtag { flex: 1; min-width: 0; }
  .nl-hud > .nl-teamtag b { overflow: hidden; text-overflow: ellipsis; }
  .nl-hud > .nl-teamtag small { display: none; }
  .nl-hud .nl-hintbox { margin-left: 0; }
  .nl-hintbtn .nl-hintword { display: none; }
  .nl-hud .nl-viewers { order: 5; font-size: 12px; padding: 3px 9px; }
  .nl-hud .nl-progress { order: 6; margin-left: auto; }
  .nl-hud .nl-progress { gap: 3px; }
  .nl-hud .nl-progress li { width: 19px; height: 19px; border-radius: 6px; }
  .nl-hud .nl-progress li.door { margin-left: 2px; }
  .nl-timer { font-size: 19px; padding: 5px 10px; }
}

/* Playing: the board */
.nl-board { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); grid-template-areas: "stage" "panel" "talk"; }
.nl-stagecol { display: contents; }
.nl-stagecol > .nl-stagebox { grid-area: stage; }
.nl-stagecol > .nl-talk { grid-area: talk; }
.nl-panelcol { grid-area: panel; min-width: 0; }
@container nl (min-width: 900px) {
  .nl-board { grid-template-columns: minmax(0, 1.55fr) minmax(340px, 1fr); grid-template-areas: "stage panel" "talk panel"; align-items: start; }
  .nl-panelcol { position: sticky; top: 76px; }
}
.nl-chat { display: flex; align-items: flex-start; gap: 10px; padding: 8px 14px; border-top: 1px solid var(--nl-line); background: var(--nl-paper); min-height: 44px; box-sizing: border-box; }
.nl-chat h3 { margin: 2px 0 0; flex: none; display: flex; align-items: center; gap: 6px; font: 700 11px var(--nl-mono); letter-spacing: .1em; text-transform: uppercase; color: var(--nl-soft); white-space: nowrap; }
.nl-rec { width: 8px; height: 8px; border-radius: 50%; background: var(--nl-live); animation: nl-pulse 1.2s infinite; }
.nl-chat ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 2px; flex: 1; min-width: 0; }
.nl-chat ol { overflow: hidden; }
.nl-chat li { font-size: 13.5px; line-height: 1.35; animation: nl-fade .35s ease; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.nl-chat li:not(:nth-last-child(-n+2)) { display: none; }
.nl-chat li b { font-weight: 800; margin-right: 4px; }
@container nl (max-width: 719px) {
  .nl-chat { padding: 7px 12px; min-height: 34px; align-items: center; }
  .nl-chat h3 { font-size: 0; gap: 0; margin: 0; }
  .nl-chat li:not(:last-child) { display: none; }
}
.nl-talk { display: flex; flex-direction: column; gap: 8px; }
.nl-emotes, .nl-phrases { display: flex; gap: 6px; overflow-x: auto; scrollbar-width: none; padding-bottom: 2px; }
.nl-emotes button { flex: none; width: 46px; height: 46px; border-radius: 14px; border: 1px solid var(--nl-line); background: var(--nl-glass); font-size: 22px; cursor: pointer; }
.nl-emotes button:active, .nl-phrases button:active { transform: scale(.94); }
.nl-phrases button { flex: none; min-height: 40px; padding: 8px 14px; border-radius: 99px; border: 1px solid var(--nl-line); background: var(--nl-glass); font-size: 13px; font-weight: 700; cursor: pointer; white-space: nowrap; }

/* A lock */
.nl-lock-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.nl-lock-head h2 { margin-right: auto; }
.nl-topic { padding: 4px 10px; border-radius: 99px; font-size: 12px; font-weight: 800; background: color-mix(in oklch, var(--nl-neon-3) 14%, transparent); color: var(--nl-ink); border: 1px solid color-mix(in oklch, var(--nl-neon-3) 35%, transparent); }
.nl-status { display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 99px; font-size: 12px; font-weight: 800; }
.nl-status.shut { background: var(--nl-glass-2); color: var(--nl-ink); }
.nl-status.open { background: var(--nl-good); color: var(--nl-on-brand); }
.nl-help { margin: 0; font-size: 14.5px; line-height: 1.45; color: var(--nl-soft); }
.nl-parts { display: flex; flex-direction: column; gap: 10px; }
.nl-part { margin: 0; padding: 14px; border-radius: 16px; background: var(--nl-bg); border: 1px solid var(--nl-line); display: flex; flex-direction: column; gap: 10px; position: relative; }
.nl-part p { margin: 0; font-size: 16px; line-height: 1.45; }
.nl-part p b { font: 700 1.06em var(--nl-mono); color: var(--nl-ink); background: color-mix(in oklch, var(--nl-neon-2) 16%, transparent); padding: 0 4px; border-radius: 5px; }
.nl-part figcaption { font: 700 11px var(--nl-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--nl-soft); }
.nl-part.kind-merch-0, .nl-part.kind-merch-1 { border-style: dashed; border-width: 2px; background: var(--nl-paper); }
.nl-part.kind-monitor-1 { background: color-mix(in oklch, var(--nl-warn) 22%, var(--nl-paper)); transform: rotate(-.6deg); border-color: transparent; box-shadow: 0 6px 14px var(--nl-shadow); }
.nl-part.kind-merch-2 { border-radius: 18px 18px 18px 4px; background: color-mix(in oklch, var(--nl-neon-2) 12%, var(--nl-paper)); }
.nl-part.kind-sorteo-0, .nl-part.kind-sorteo-1, .nl-part.kind-wifi-1 { background: var(--nl-ink); color: var(--nl-bg); border-color: transparent; }
.nl-part.kind-sorteo-0 p b, .nl-part.kind-sorteo-1 p b, .nl-part.kind-wifi-1 p b { color: var(--nl-bg); background: color-mix(in oklch, var(--nl-neon) 40%, transparent); }
.nl-sticker { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.nl-sticker li { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 10px 2px 8px; border-radius: 12px; background: var(--nl-paper); border: 1px solid var(--nl-line); color: var(--nl-brand); }
.nl-sticker b { font: 700 clamp(14px, 4cqw, 17px) var(--nl-mono); color: var(--nl-ink); white-space: nowrap; }
.nl-sticker small { font-size: 11px; color: var(--nl-soft); font-weight: 700; }
.nl-graph { width: 100%; height: auto; display: block; }
.nl-graph text { font: 600 11px var(--nl-mono); fill: var(--nl-soft); }
.nl-graph .label { font: 700 11px Figtree, system-ui, sans-serif; fill: var(--nl-ink); }
.nl-graph .point { font: 700 12px var(--nl-mono); fill: var(--nl-ink); }
.nl-graph .grid { stroke: var(--nl-line); stroke-width: 1; }
.nl-graph .axis { stroke: var(--nl-soft); stroke-width: 1.5; }
.nl-graph .guide { stroke: var(--nl-neon-2); stroke-width: 1.5; stroke-dasharray: 3 4; }
.nl-graph .line { stroke: var(--nl-neon); stroke-width: 3.5; stroke-linecap: round; }
.nl-graph .dot { fill: var(--nl-paper); stroke: var(--nl-neon-2); stroke-width: 3.5; }
.nl-bars { display: flex; gap: 8px; align-items: flex-end; height: 128px; padding-top: 4px; }
.nl-bar { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 4px; min-width: 0; }
.nl-bar .fill { width: 100%; max-width: 46px; border-radius: 8px 8px 3px 3px; background: linear-gradient(180deg, var(--nl-neon-2), var(--nl-neon-3)); }
.nl-bar .value { font: 700 12px var(--nl-mono); }
.nl-bar small { font-size: 12px; font-weight: 700; color: var(--nl-soft); }
.nl-empty { margin: 0; padding: 12px 14px; border-radius: 14px; border: 1px dashed var(--nl-line); color: var(--nl-soft); font-weight: 600; font-size: 14.5px; }
.nl-askmates { margin: 0; display: flex; gap: 8px; align-items: center; font-weight: 700; font-size: 14.5px; padding: 10px 12px; border-radius: 14px; background: color-mix(in oklch, var(--nl-neon-2) 10%, transparent); }
.nl-ask { padding: 12px 14px; border-radius: 16px; background: color-mix(in oklch, var(--nl-neon) 9%, var(--nl-paper)); border: 1px solid color-mix(in oklch, var(--nl-neon) 30%, var(--nl-line)); }
.nl-question { margin: 0; font: 800 clamp(18px, 2.4cqw, 21px) var(--nl-display); letter-spacing: -.01em; line-height: 1.2; }
.nl-unit { margin: 4px 0 0; font-size: 13.5px; color: var(--nl-soft); font-weight: 600; }
.nl-hint { display: flex; gap: 10px; padding: 12px 14px; border-radius: 16px; background: color-mix(in oklch, var(--nl-warn) 16%, var(--nl-paper)); border: 1px solid color-mix(in oklch, var(--nl-warn) 45%, transparent); }
.nl-hint p { margin: 0; font-size: 15px; line-height: 1.45; font-weight: 600; }
.nl-hint small { color: var(--nl-soft); font-weight: 700; font-size: 12px; }
.nl-answer { display: flex; flex-direction: column; gap: 10px; }
.nl-answer.shake { animation: nl-shake .45s ease; }
.nl-slots { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.nl-slots li { height: 50px; border-radius: 12px; border: 2px dashed var(--nl-line); display: grid; place-items: center; color: var(--nl-soft); font: 700 14px var(--nl-mono); }
.nl-slots li.on { border-style: solid; border-color: var(--nl-brand); color: var(--nl-brand); background: color-mix(in oklch, var(--nl-neon) 8%, transparent); animation: nl-pop .25s ease; }
.nl-keys { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px; }
.nl-key { display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 10px 2px 8px; border-radius: 14px; border: 1px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; color: var(--nl-brand); }
.nl-key small { font-size: 11px; font-weight: 700; color: var(--nl-ink); }
.nl-key:disabled { opacity: .35; cursor: default; }
.nl-feedback { margin: 0; display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 15px; }
.nl-feedback.ok { color: var(--nl-good); }
.nl-feedback.wrong { color: var(--nl-bad); }
.nl-feedback.repeat { color: var(--nl-soft); }
.nl-feedback.unsaved { color: var(--nl-bad); }
.nl-lock-head .nl-back { padding: 0 10px; gap: 4px; }
.nl-hintbtn.empty { opacity: .7; }
.nl-opened { display: flex; flex-direction: column; gap: 8px; }
.nl-piece { margin: 0; display: flex; align-items: center; gap: 10px; }
.nl-piece small { font: 700 11px var(--nl-mono); letter-spacing: .08em; text-transform: uppercase; color: var(--nl-soft); }
.nl-piece b { font: 800 30px var(--nl-display); letter-spacing: .08em; padding: 2px 14px; border-radius: 12px; background: var(--nl-ink); color: var(--nl-bg); }
.nl-lock.solved { border-color: color-mix(in oklch, var(--nl-good) 50%, var(--nl-line)); }

/* The door */
.nl-pieces { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 6px; }
.nl-pieces li { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 10px 2px; border-radius: 14px; border: 2px dashed var(--nl-line); text-align: center; }
.nl-pieces li b { font: 800 24px var(--nl-display); letter-spacing: .06em; color: var(--nl-soft); }
.nl-pieces li small { display: flex; align-items: center; gap: 3px; font-size: 10.5px; font-weight: 700; color: var(--nl-soft); line-height: 1.15; }
.nl-pieces li.on { border-style: solid; border-color: transparent; background: var(--nl-ink); }
.nl-pieces li.on b, .nl-pieces li.on small { color: var(--nl-bg); }
@container nl (max-width: 719px) { .nl-pieces { grid-template-columns: repeat(3, minmax(0, 1fr)); } .nl-pieces li small { font-size: 11.5px; } }
.nl-missing p { margin: 0 0 6px; font-weight: 800; }
.nl-missing ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
.nl-missing li { display: inline-flex; align-items: center; gap: 5px; padding: 5px 10px; border-radius: 99px; background: var(--nl-glass-2); font-size: 13px; font-weight: 700; }

/* When I stand nowhere: my data and my team */
.nl-goto { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.nl-goto button { width: 100%; display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-rows: auto auto; column-gap: 10px; align-items: center; text-align: left; padding: 10px 12px; border-radius: 14px; border: 1px solid var(--nl-line); background: var(--nl-glass); cursor: pointer; }
.nl-goto button .nl-icon { grid-row: 1 / 3; }
.nl-goto button b { font-size: 15px; }
.nl-goto button small { grid-column: 2; font-size: 12.5px; color: var(--nl-soft); font-weight: 600; }
.nl-go { grid-column: 3; grid-row: 1 / 3; font-weight: 800; font-size: 14px; color: var(--nl-brand); }
.nl-crewlist, .nl-hintlist { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.nl-crewlist li { display: flex; align-items: center; gap: 10px; font-size: 14.5px; }
.nl-crewlist li > svg { height: 34px; width: auto; }
.nl-crewlist li small { color: var(--nl-soft); font-weight: 600; }
.nl-crewlist li.away { opacity: .5; }
.nl-tag { padding: 1px 7px; border-radius: 99px; background: var(--nl-glass-2); font-size: 11px; }
.nl-hintlist li { display: flex; gap: 8px; font-size: 14px; line-height: 1.4; }

/* Countdown and pause */
.nl-overlay { position: fixed; inset: 0; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: var(--nl-scrim); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); text-align: center; padding: 20px; }
.nl-overlay p { margin: 0; font: 700 clamp(18px, 3cqw, 24px) var(--nl-display); color: var(--nl-soft); }
.nl-count { font: 800 clamp(120px, 30cqw, 220px) var(--nl-display); line-height: 1; background: linear-gradient(120deg, var(--nl-neon), var(--nl-neon-3), var(--nl-neon-2)); -webkit-background-clip: text; background-clip: text; color: transparent; animation: nl-zoom .9s ease; }
.nl-paused { font: 800 clamp(40px, 9cqw, 76px) var(--nl-display); letter-spacing: -.03em; }
.nl-pausemark { width: 104px; height: 104px; border-radius: 30px; display: grid; place-items: center; background: var(--nl-ink); color: var(--nl-bg); }

/* The end */
.nl-endbar { display: flex; align-items: center; gap: 10px; padding-top: 4px; }
.nl-endbar .nl-live { margin-left: auto; }
.nl-end { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; padding: clamp(18px, 4cqw, 36px) 12px; border-radius: 24px; background: var(--nl-paper); border: 1px solid var(--nl-line); }
.nl-end.won { border-color: color-mix(in oklch, var(--nl-live) 50%, var(--nl-line)); box-shadow: 0 0 0 4px color-mix(in oklch, var(--nl-live) 12%, transparent), 0 24px 60px color-mix(in oklch, var(--nl-live) 22%, var(--nl-shadow)); }
.nl-kicker { font: 700 13px var(--nl-mono); letter-spacing: .16em; text-transform: uppercase; padding: 5px 12px; border-radius: 8px; background: var(--nl-glass-2); }
.nl-end.won .nl-kicker { background: var(--nl-live); color: var(--nl-on-brand); display: inline-flex; align-items: center; gap: 8px; }
.nl-end.won .nl-kicker::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: currentColor; animation: nl-pulse 1.4s infinite; }
.nl-end h2 { font-size: clamp(26px, 5cqw, 48px); font-weight: 800; letter-spacing: -.03em; max-width: 22ch; line-height: 1.05; }
.nl-endstats { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; }
.nl-endstats span { display: flex; flex-direction: column; align-items: center; padding: 10px 16px; border-radius: 16px; background: var(--nl-glass); border: 1px solid var(--nl-line); min-width: 86px; }
.nl-endstats small { font-size: 12px; font-weight: 700; color: var(--nl-soft); }
.nl-endstats b { font: 700 28px var(--nl-mono); }
.nl-endgrid { display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr); }
@container nl (min-width: 900px) { .nl-endgrid { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); align-items: start; } }
.nl-endgrid .nl-stagebox { position: relative; }
.nl-crewend ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.nl-crewend li { display: flex; align-items: center; gap: 12px; }
.nl-crewend li > svg { height: 52px; width: auto; }
.nl-crewend li span { display: flex; flex-direction: column; gap: 2px; }
.nl-crewend li b { font-size: 16px; }
.nl-crewend li small { display: inline-flex; align-items: center; gap: 5px; color: var(--nl-soft); font-weight: 700; font-size: 13.5px; }
.nl-crewend li small .nl-icon { color: var(--nl-warn); }
.nl-race ol { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.nl-race li { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border-radius: 12px; background: var(--nl-glass); }
.nl-race li.me { background: var(--nl-glass-2); outline: 2px solid var(--nl-ink); }
.nl-place { font: 700 16px var(--nl-mono); width: 30px; }
.nl-raceinfo { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font: 700 14px var(--nl-mono); color: var(--nl-soft); }
.nl-org .nl-row { gap: 10px; }

@keyframes nl-shake { 0%, 100% { transform: translateX(0) } 20% { transform: translateX(-9px) } 40% { transform: translateX(8px) } 60% { transform: translateX(-6px) } 80% { transform: translateX(4px) } }
@keyframes nl-drop { 0% { opacity: 0; transform: translate(-50%, -6px) scale(.8) } 12% { opacity: 1; transform: translate(-50%, 0) scale(1.1) } 25% { transform: translate(-50%, 0) scale(1) } 80% { opacity: 1 } 100% { opacity: 0; transform: translate(-50%, 8px) } }
@keyframes nl-zoom { from { transform: scale(1.6); opacity: 0 } 30% { opacity: 1 } to { transform: scale(1); opacity: 1 } }
@keyframes nl-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes nl-in { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
`
