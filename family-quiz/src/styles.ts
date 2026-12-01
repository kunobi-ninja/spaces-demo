// The page's styles. Every colour is a Kunobi theme token, so the quiz follows light and dark mode:
// the festive `--xmas-*` names below map Christmas red, green and gold onto those tokens.

export const CSS = `
.fq-root {
  --xmas-red: hsl(var(--destructive));
  --xmas-red-ink: hsl(var(--destructive-foreground));
  --xmas-green: hsl(var(--success));
  --xmas-green-ink: hsl(var(--success-foreground));
  --xmas-gold: hsl(var(--warning));
  --xmas-gold-ink: hsl(var(--warning-foreground));
  --xmas-berry: hsl(var(--chart-7));
  --xmas-snow: hsl(var(--foreground));
  /* Snow over a light stage is pale grey-blue; over a dark one, the theme's brightest ink. */
  --xmas-snow-day: hsl(var(--info) / 0.55);
  --xmas-snow-night: hsl(var(--foreground));
  --xmas-ink: hsl(var(--foreground));
  --xmas-soft: hsl(var(--muted-foreground));
  --xmas-paper: hsl(var(--card));
  --xmas-glass: hsl(var(--foreground) / 0.06);
  --xmas-glass-2: hsl(var(--foreground) / 0.1);
  --xmas-line: hsl(var(--foreground) / 0.12);
  --xmas-shadow: hsl(var(--foreground) / 0.16);
  --fq-display: Fraunces, Georgia, serif;
  font-family: Figtree, system-ui, sans-serif;
  color: var(--xmas-ink);
}
.fq-wrap { width: min(var(--kunobi-prose-width, 1200px), 100%); margin: 0 auto; padding: 16px 24px 40px; box-sizing: border-box; container-type: inline-size; }
.fq-stage {
  position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; min-height: clamp(580px, 62cqw, 740px);
  display: flex; flex-direction: column; padding: clamp(16px, 2.6cqw, 32px); box-sizing: border-box;
  background:
    radial-gradient(110% 70% at 50% -12%, hsl(var(--success) / 0.22), transparent 62%),
    radial-gradient(70% 55% at 105% 105%, hsl(var(--destructive) / 0.16), transparent 62%),
    radial-gradient(60% 45% at -5% 100%, hsl(var(--warning) / 0.12), transparent 60%),
    var(--xmas-paper);
  border: 1px solid var(--xmas-line);
  box-shadow: 0 24px 60px var(--xmas-shadow);
}
.fq-snow, .fq-burst { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.fq-snow { z-index: 0; }
.fq-burst { z-index: 6; }
.fq-stage > *:not(.fq-snow):not(.fq-burst) { position: relative; z-index: 1; }
.fq-stage::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 46px; z-index: 0; pointer-events: none;
  background: radial-gradient(60% 100% at 20% 100%, hsl(var(--foreground) / 0.07), transparent 70%), radial-gradient(70% 100% at 80% 100%, hsl(var(--foreground) / 0.06), transparent 70%); }

/* Header */
.fq-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.fq-top-right { display: flex; align-items: center; gap: 8px; margin-left: auto; }
.fq-chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 13px; border-radius: 999px; background: var(--xmas-glass); border: 1px solid var(--xmas-line); font-weight: 600; font-size: 14px; backdrop-filter: blur(6px); max-width: 100%; }
.fq-chip > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fq-chip svg { flex: none; }
.fq-count { font-size: 14px; font-weight: 600; color: var(--xmas-soft); }
.fq-icon { all: unset; cursor: pointer; height: 36px; padding: 0 12px; border-radius: 99px; display: inline-flex; align-items: center; gap: 6px; background: var(--xmas-glass); border: 1px solid var(--xmas-line); font-size: 13px; font-weight: 600; }
.fq-icon:hover { background: var(--xmas-glass-2); }
.fq-icon.on { color: var(--xmas-gold); }

/* Buttons */
.fq-btn { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 10px; padding: 14px 24px; border-radius: 999px; background: var(--xmas-red); color: var(--xmas-red-ink); font: 700 17px Figtree, sans-serif; box-shadow: 0 10px 26px hsl(var(--destructive) / 0.32); transition: transform .2s, box-shadow .2s; }
.fq-btn:hover { transform: translateY(-2px); box-shadow: 0 14px 30px hsl(var(--destructive) / 0.38); }
.fq-btn.gold { background: var(--xmas-gold); color: var(--xmas-gold-ink); box-shadow: 0 10px 26px hsl(var(--warning) / 0.3); }
.fq-btn.ghost { background: var(--xmas-glass-2); color: var(--xmas-ink); box-shadow: none; padding: 11px 18px; font-size: 15px; }
.fq-btn:disabled { opacity: .5; cursor: default; transform: none; }
.fq-btn:focus-visible, .fq-icon:focus-visible, .fq-option:focus-visible, .fq-vote:focus-visible, .fq-chipx:focus-visible { outline: 3px solid var(--xmas-gold); outline-offset: 3px; }

/* An ornament with a name's first letter */
.fq-orn { position: relative; flex: none; border-radius: 99px; display: inline-grid; place-items: center; color: hsl(var(--background)); font: 700 1em var(--fq-display); background: radial-gradient(circle at 32% 28%, hsl(var(--background) / 0.45), transparent 42%), var(--c); box-shadow: 0 0 0 2px var(--xmas-paper); }
.fq-orn::before { content: ''; position: absolute; top: -12%; left: 50%; width: 30%; height: 16%; transform: translateX(-50%); border-radius: 2px 2px 1px 1px; background: var(--xmas-gold); }
.fq-orns { display: flex; flex-wrap: wrap; }
.fq-orns .fq-orn { margin-left: -6px; }

/* Garland of lights */
.fq-garland { display: block; width: 100%; height: 44px; overflow: visible; }
.fq-garland .wire { fill: none; stroke: var(--xmas-soft); stroke-opacity: .5; stroke-width: 1.5; }
.fq-bulb { animation: fq-twinkle 2.4s ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 0; }
.fq-bulb .glow { opacity: .35; }
@keyframes fq-twinkle { 0%, 100% { opacity: 1; } 45% { opacity: .35; } 55% { opacity: .45; } }

/* Lobby / title */
.fq-hero { text-align: center; padding: 6px 0 4px; }
.fq-star { display: block; margin: 0 auto -4px; width: 54px; height: 54px; color: var(--xmas-gold); filter: drop-shadow(0 0 14px hsl(var(--warning) / 0.65)); animation: fq-star 3.2s ease-in-out infinite; }
@keyframes fq-star { 0%, 100% { transform: rotate(-6deg) scale(1); } 50% { transform: rotate(6deg) scale(1.08); } }
.fq-kicker { font-weight: 700; font-size: 13px; letter-spacing: .22em; text-transform: uppercase; color: var(--xmas-red); }
.fq-title { margin: 4px 0 8px; font: italic 800 clamp(40px, 8.4cqw, 104px)/0.95 var(--fq-display); letter-spacing: -0.03em; }
.fq-title span { display: inline-block; opacity: 0; transform: translateY(28px) rotate(-4deg); animation: fq-drop .8s cubic-bezier(.2,.9,.2,1.15) forwards; }
.fq-title .fq-gold { color: var(--xmas-gold); }
.fq-title .fq-red { color: var(--xmas-red); }
.fq-title .fq-green { color: var(--xmas-green); }
@keyframes fq-drop { to { opacity: 1; transform: none; } }
.fq-sub { margin: 0; font-size: clamp(14px, 1.6cqw, 18px); color: var(--xmas-soft); }
.fq-lobby { flex: 1; display: grid; grid-template-columns: 1.1fr 1fr; gap: clamp(16px, 3cqw, 36px); align-items: start; margin-top: clamp(14px, 2.4cqw, 28px); }
.fq-panel { background: hsl(var(--card) / 0.72); border: 1px solid var(--xmas-line); border-radius: 22px; padding: 18px; backdrop-filter: blur(10px); display: grid; gap: 14px; }
.fq-panel h2 { margin: 0; font: 700 19px var(--fq-display); }
.fq-panel h2 small { font: 500 13px Figtree, sans-serif; color: var(--xmas-soft); margin-left: 6px; }
.fq-how { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.fq-how li { display: flex; gap: 10px; align-items: flex-start; font-size: 14.5px; line-height: 1.45; }
.fq-how li b { flex: none; width: 24px; height: 24px; border-radius: 99px; display: grid; place-items: center; background: var(--xmas-green); color: var(--xmas-green-ink); font: 700 12px Figtree, sans-serif; }
.fq-rounds { display: flex; flex-wrap: wrap; gap: 6px; }
.fq-rounds span { font-size: 13px; font-weight: 600; padding: 5px 10px; border-radius: 99px; background: var(--xmas-glass); border: 1px solid var(--xmas-line); }
.fq-rounds span i { font-style: normal; color: var(--xmas-red); margin-right: 5px; }
.fq-go { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.fq-hint { font-size: 13.5px; color: var(--xmas-soft); }
.fq-wait { margin: 0; padding: 12px 14px; border-radius: 14px; background: var(--xmas-glass); font-weight: 600; font-size: 14.5px; }
.fq-field { display: flex; gap: 8px; }
.fq-field input { flex: 1; min-width: 0; font: 600 16px Figtree, sans-serif; color: var(--xmas-ink); background: hsl(var(--background) / 0.7); border: 1px solid var(--xmas-line); border-radius: 14px; padding: 12px 14px; outline: none; }
.fq-field input::placeholder { color: var(--xmas-soft); }
.fq-field input:focus { border-color: var(--xmas-gold); box-shadow: 0 0 0 3px hsl(var(--warning) / 0.25); }
.fq-field .fq-btn { padding: 12px 18px; font-size: 15px; }
.fq-people { display: flex; flex-wrap: wrap; gap: 8px; }
.fq-person { display: inline-flex; align-items: center; gap: 7px; padding: 3px 11px 3px 3px; border-radius: 99px; background: var(--xmas-glass); font-size: 14px; font-weight: 600; animation: fq-pop .45s cubic-bezier(.2,.9,.2,1.3); }
.fq-person.me { box-shadow: 0 0 0 2px var(--xmas-gold); }
@keyframes fq-pop { from { transform: scale(.6); opacity: 0; } }
.fq-empty { font-size: 14px; color: var(--xmas-soft); }
.fq-chipx { all: unset; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; padding: 6px 8px 6px 12px; border-radius: 99px; background: hsl(var(--success) / 0.14); border: 1px solid hsl(var(--success) / 0.35); font-size: 14px; font-weight: 600; }
.fq-chipx:hover { background: hsl(var(--destructive) / 0.14); border-color: hsl(var(--destructive) / 0.4); }
.fq-chipx svg { opacity: .6; }
.fq-names { display: flex; flex-wrap: wrap; gap: 6px; }
.fq-note-s { margin: 0; font-size: 13px; color: var(--xmas-soft); line-height: 1.45; }
.fq-hall { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.fq-hall li { display: grid; grid-template-columns: 52px 1fr auto; align-items: center; gap: 10px; font-size: 14px; padding: 8px 12px; border-radius: 12px; background: var(--xmas-glass); }
.fq-hall li b { font: 700 16px var(--fq-display); color: var(--xmas-red); }
.fq-hall li span small { display: block; color: var(--xmas-soft); font-size: 12.5px; }
.fq-hall li em { font-style: normal; font-weight: 700; color: var(--xmas-green); }

/* Round card */
.fq-round { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; cursor: pointer; }
.fq-round-label { font-weight: 700; font-size: 14px; letter-spacing: .18em; text-transform: uppercase; color: var(--xmas-soft); }
.fq-round-title { margin: 4px 0 6px; font: italic 800 clamp(40px, 7.6cqw, 96px)/0.98 var(--fq-display); letter-spacing: -0.03em; animation: fq-drop .8s cubic-bezier(.2,.9,.2,1.15) both; opacity: 0; transform: translateY(28px); }
.fq-round-kind { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 99px; font-weight: 700; font-size: 14px; background: var(--k); color: hsl(var(--background)); }
.fq-hang { width: 70px; height: 110px; margin-bottom: 4px; transform-origin: 50% 0; animation: fq-swing 2.6s ease-in-out infinite; }
@keyframes fq-swing { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(8deg); } }

/* Question */
.fq-play { flex: 1; display: flex; flex-direction: column; gap: clamp(12px, 1.6cqw, 18px); padding-top: clamp(12px, 2cqw, 24px); }
.fq-question { display: flex; align-items: center; gap: 18px; justify-content: space-between; }
.fq-question h2 { margin: 0; font: 700 clamp(23px, 3.4cqw, 42px)/1.15 var(--fq-display); letter-spacing: -0.01em; max-width: 30ch; animation: fq-rise .5s ease-out both; }
@keyframes fq-rise { from { opacity: 0; transform: translateY(10px); } }
.fq-kind { display: block; font: 700 12.5px Figtree, sans-serif; letter-spacing: .16em; text-transform: uppercase; color: var(--xmas-red); margin-bottom: 8px; }
.fq-timer { position: relative; flex: none; width: 68px; height: 68px; }
.fq-timer svg { width: 100%; height: 100%; transform: rotate(-90deg); }
.fq-timer .track { fill: var(--xmas-glass); stroke: hsl(var(--success) / 0.25); stroke-width: 6; }
.fq-timer .arc { fill: none; stroke: var(--xmas-green); stroke-width: 6; stroke-linecap: round; transition: stroke-dashoffset .1s linear; }
.fq-timer.urgent .arc { stroke: var(--xmas-red); }
.fq-timer span { position: absolute; inset: 0; display: grid; place-items: center; font: 800 22px Figtree, sans-serif; }
.fq-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.fq-option, .fq-vote { position: relative; display: flex; align-items: center; gap: 14px; width: 100%; box-sizing: border-box; padding: 14px 16px; min-height: 66px; border-radius: 18px; border: 1.5px solid hsl(var(--t) / 0.45); background: hsl(var(--t) / 0.12); color: var(--xmas-ink); font: 600 clamp(16px, 1.8cqw, 20px) Figtree, sans-serif; text-align: left; transition: background .3s, opacity .3s, transform .3s, box-shadow .3s; animation: fq-rise .45s ease-out both; }
.fq-option:disabled, .fq-vote:disabled { cursor: default; }
.fq-option.open, .fq-vote.open { cursor: pointer; }
.fq-option.open:hover, .fq-vote.open:hover { transform: translateY(-2px); background: hsl(var(--t) / 0.2); }
.fq-option.open:active, .fq-vote.open:active { transform: scale(.98); }
.fq-bauble { flex: none; width: 38px; height: 38px; position: relative; display: grid; place-items: center; border-radius: 99px; background: radial-gradient(circle at 32% 28%, hsl(var(--background) / 0.5), transparent 45%), hsl(var(--t)); color: hsl(var(--background)); font: 800 15px Figtree, sans-serif; }
.fq-bauble::before { content: ''; position: absolute; top: -5px; left: 50%; width: 12px; height: 6px; transform: translateX(-50%); border-radius: 2px; background: var(--xmas-gold); }
.fq-option-text { flex: 1; min-width: 0; }
.fq-option.dim, .fq-vote.dim { opacity: .4; }
.fq-option.chosen, .fq-vote.chosen { box-shadow: 0 0 0 3px hsl(var(--t)); background: hsl(var(--t) / 0.22); }
.fq-option.right { opacity: 1; border-color: var(--xmas-green); box-shadow: 0 0 0 2px var(--xmas-green), 0 10px 28px hsl(var(--success) / 0.22); background: hsl(var(--success) / 0.18); }
.fq-check { width: 30px; height: 30px; border-radius: 99px; display: grid; place-items: center; background: var(--xmas-green); color: var(--xmas-green-ink); flex: none; }
.fq-who-mini { display: flex; margin-left: auto; }
.fq-who-mini .fq-orn { margin-left: -6px; }
.fq-votes { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 200px), 1fr)); gap: 10px; }
.fq-vote { min-height: 58px; padding: 10px 14px; font-size: 17px; }
.fq-fact { padding: 14px 18px; border-radius: 16px; background: hsl(var(--warning) / 0.12); border: 1px solid hsl(var(--warning) / 0.35); font-size: 15px; line-height: 1.5; animation: fq-rise .5s .15s ease-out both; }
.fq-fact span { display: block; font: 700 12px Figtree, sans-serif; letter-spacing: .14em; text-transform: uppercase; color: var(--xmas-red); margin-bottom: 4px; }

/* The family's verdict */
.fq-verdict { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: clamp(14px, 3cqw, 32px); align-items: center; }
.fq-crowned { text-align: center; animation: fq-pop .7s cubic-bezier(.2,.9,.2,1.3) both; }
.fq-crowned small { display: block; font-weight: 700; font-size: 13px; letter-spacing: .16em; text-transform: uppercase; color: var(--xmas-soft); }
.fq-crown { width: 64px; height: 44px; color: var(--xmas-gold); filter: drop-shadow(0 4px 12px hsl(var(--warning) / 0.5)); margin: 8px auto -2px; display: block; }
.fq-crowned b { display: block; font: italic 800 clamp(34px, 6cqw, 72px)/1 var(--fq-display); color: var(--xmas-red); letter-spacing: -0.02em; overflow-wrap: anywhere; }
.fq-crowned b + b { font-size: clamp(24px, 3.6cqw, 40px); margin-top: 4px; }
.fq-bars { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fq-bars li { display: grid; grid-template-columns: minmax(70px, 130px) 1fr 28px; align-items: center; gap: 10px; font-weight: 600; font-size: 15px; }
.fq-bars li > span:first-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fq-bar { position: relative; height: 30px; border-radius: 10px; background: var(--xmas-glass); overflow: hidden; display: flex; align-items: center; }
.fq-bar i { position: absolute; inset: 0 auto 0 0; border-radius: 10px; background: hsl(var(--success) / 0.35); transform-origin: left; animation: fq-grow .9s cubic-bezier(.2,.8,.2,1) both; }
.fq-bars li.top .fq-bar i { background: var(--xmas-red); }
.fq-bar .fq-orns { position: relative; padding-left: 10px; }
.fq-bars li > b { text-align: right; font-size: 17px; }
@keyframes fq-grow { from { transform: scaleX(0); } }

/* Who has answered */
.fq-strip { display: flex; flex-wrap: wrap; gap: 8px; margin-top: auto; }
.fq-tag { display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px 3px 3px; border-radius: 99px; background: var(--xmas-glass); font-size: 13px; font-weight: 600; color: var(--xmas-soft); transition: color .3s, background .3s; }
.fq-tag .fq-orn { opacity: .4; transition: opacity .3s; }
.fq-tag.done { color: var(--xmas-ink); }
.fq-tag.done .fq-orn { opacity: 1; }
.fq-tag em { font-style: normal; font-weight: 800; color: var(--xmas-green); }
.fq-tag em.fast { color: var(--xmas-gold-ink); background: var(--xmas-gold); padding: 1px 7px; border-radius: 99px; }
.fq-tag.won { background: hsl(var(--success) / 0.14); }
.fq-foot { display: flex; align-items: center; justify-content: flex-end; gap: 12px; flex-wrap: wrap; }
.fq-status { margin-right: auto; font-size: 14.5px; font-weight: 600; color: var(--xmas-soft); }
.fq-status:empty { display: none; }
.fq-status.ok { color: var(--xmas-green); }

/* Tree-light scoreboard */
.fq-board { flex: 1; display: grid; grid-template-columns: minmax(180px, 0.75fr) 1.6fr; gap: clamp(14px, 3cqw, 40px); align-items: center; padding-top: 10px; }
.fq-board-title { margin: 0 0 12px; font: italic 800 clamp(28px, 4.2cqw, 50px)/1 var(--fq-display); }
.fq-tree { width: 100%; max-width: 300px; justify-self: center; overflow: visible; }
.fq-tree .tier { fill: var(--xmas-green); }
.fq-tree .shade { fill: hsl(var(--foreground) / 0.12); }
.fq-tree .trunk { fill: var(--xmas-soft); opacity: .6; }
.fq-tree .wire { fill: none; stroke: var(--xmas-gold); stroke-opacity: .55; stroke-width: 1.4; }
.fq-tree .topstar { fill: var(--xmas-gold); filter: drop-shadow(0 0 10px hsl(var(--warning) / 0.8)); }
.fq-tree text { font: 700 11px Figtree, sans-serif; fill: hsl(var(--background)); text-anchor: middle; dominant-baseline: central; pointer-events: none; }
.fq-table { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.fq-table li { display: grid; grid-template-columns: 26px 34px minmax(70px, 150px) 1fr 40px 54px; align-items: center; gap: 10px; padding: 9px 14px; border-radius: 16px; background: hsl(var(--card) / 0.72); border: 1px solid var(--xmas-line); animation: fq-rise .5s ease-out both; }
.fq-table li.lead { border-color: hsl(var(--warning) / 0.6); box-shadow: 0 0 0 1px hsl(var(--warning) / 0.4); }
.fq-place { font: 800 17px var(--fq-display); color: var(--xmas-soft); }
.fq-name { font-weight: 700; font-size: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.fq-string { display: flex; align-items: center; gap: 0; height: 18px; background: linear-gradient(var(--xmas-line), var(--xmas-line)) 0 50% / 100% 1.5px no-repeat; justify-content: space-between; }
.fq-string i { width: 11px; height: 15px; border-radius: 50% 50% 50% 50% / 40% 40% 60% 60%; background: var(--xmas-glass-2); transition: background .4s, box-shadow .4s; }
.fq-string i.lit { background: var(--c); box-shadow: 0 0 10px var(--c); animation: fq-twinkle 2.6s ease-in-out infinite; }
.fq-move { font-size: 13px; font-weight: 700; color: var(--xmas-soft); text-align: center; }
.fq-move.up { color: var(--xmas-green); }
.fq-move.down { color: var(--xmas-red); }
.fq-score { font: 800 20px Figtree, sans-serif; text-align: right; }

/* Final */
.fq-final { flex: 1; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 6px; padding-top: 4px; }
.fq-winner { margin: 0; font: italic 800 clamp(42px, 7.6cqw, 96px)/1 var(--fq-display); color: var(--xmas-red); letter-spacing: -0.03em; animation: fq-pop .9s cubic-bezier(.2,.9,.2,1.3) both; overflow-wrap: anywhere; }
.fq-podium { display: grid; grid-template-columns: repeat(3, minmax(0, 170px)); align-items: end; gap: clamp(8px, 2cqw, 18px); margin: 10px 0 6px; width: 100%; justify-content: center; }
.fq-step { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; }
.fq-step-name { font-weight: 700; font-size: 15px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fq-step-score { font: 800 17px Figtree, sans-serif; color: var(--xmas-soft); margin-bottom: 18px; }
.fq-gift { position: relative; width: 100%; border-radius: 10px 10px 6px 6px; color: hsl(var(--background)); font: italic 800 30px var(--fq-display); display: grid; place-items: center;
  background: linear-gradient(90deg, transparent 43%, var(--xmas-gold) 43%, var(--xmas-gold) 57%, transparent 57%), var(--c);
  box-shadow: inset 0 -14px 24px hsl(var(--foreground) / 0.12); animation: fq-up .9s cubic-bezier(.2,.9,.2,1.1) both; transform-origin: bottom; }
.fq-gift::before { content: ''; position: absolute; left: -4px; right: -4px; top: 0; height: 18px; border-radius: 6px; background: linear-gradient(90deg, transparent 43%, var(--xmas-gold) 43%, var(--xmas-gold) 57%, transparent 57%), var(--c); box-shadow: 0 4px 0 hsl(var(--foreground) / 0.12); }
.fq-gift svg { position: absolute; top: -22px; left: 50%; transform: translateX(-50%); width: 46px; height: 26px; color: var(--xmas-gold); }
.fq-gift b { position: relative; margin-top: 12px; }
.fq-step.p1 .fq-gift { height: 150px; animation-delay: .5s; }
.fq-step.p2 .fq-gift { height: 108px; animation-delay: .25s; }
.fq-step.p3 .fq-gift { height: 78px; }
@keyframes fq-up { from { transform: scaleY(0); } }
.fq-rest { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 16px; font-size: 14px; color: var(--xmas-soft); }
.fq-starline { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border-radius: 99px; background: hsl(var(--warning) / 0.14); border: 1px solid hsl(var(--warning) / 0.4); font-size: 15px; font-weight: 600; }
.fq-starline svg { color: var(--xmas-gold); }
.fq-end { display: grid; gap: 4px; margin-top: 8px; }
.fq-end h3 { margin: 0; font: italic 700 clamp(20px, 2.6cqw, 28px) var(--fq-display); }
.fq-end p { margin: 0; font-size: 14px; color: var(--xmas-soft); }
.fq-end-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 8px; }

/* Under the stage */
.fq-notes { display: grid; gap: 6px; margin-top: 14px; }
.fq-note { margin: 0; font-size: 14px; line-height: 1.55; color: hsl(var(--muted-foreground)); }
.fq-note b { color: hsl(var(--foreground)); }
.fq-note code { font-size: 13px; padding: 1px 6px; border-radius: 6px; background: hsl(var(--muted)); color: hsl(var(--foreground)); }
.fq-prompt { display: inline-block; margin: 4px 6px 0 0; padding: 3px 10px; border-radius: 99px; background: hsl(var(--muted)); color: hsl(var(--foreground)); font-size: 13px; }

@container (max-width: 760px) {
  .fq-wrap { padding: 8px 0 32px; }
  .fq-stage { border-radius: 22px; min-height: 600px; }
  .fq-lobby, .fq-verdict, .fq-board { grid-template-columns: 1fr; }
  .fq-options { grid-template-columns: 1fr; gap: 10px; }
  .fq-option { min-height: 56px; padding: 10px 12px; }
  .fq-votes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .fq-question { align-items: flex-start; }
  .fq-timer { width: 54px; height: 54px; }
  .fq-timer span { font-size: 18px; }
  .fq-count { display: none; }
  .fq-tree { max-width: 170px; }
  .fq-table li { grid-template-columns: 22px 30px minmax(0, 1fr) 46px; padding: 8px 12px; }
  .fq-table .fq-string { grid-column: 1 / -1; grid-row: 2; }
  .fq-table .fq-move { display: none; }
  .fq-garland { height: 34px; }
}
@container (max-width: 420px) {
  .fq-votes { grid-template-columns: 1fr; }
  .fq-field { flex-direction: column; }
  .fq-icon .fq-label { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .fq-root *, .fq-root *::before { animation: none !important; transition: none !important; }
  .fq-title span, .fq-round-title { opacity: 1; transform: none; }
}
`
