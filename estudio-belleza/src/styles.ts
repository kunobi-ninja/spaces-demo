/*
 * The studio's look: blush paper, wine ink, a serif for titles and a clear sans for prices and forms.
 * Every colour is one of the variables below, so a new palette is a change in one place.
 */
export const CSS = `
.eb {
  --eb-bg: #fff8f6; --eb-paper: #fffdfb; --eb-blush: #fbe6ea; --eb-rose: #f4bccb; --eb-line: #f0d4da;
  --eb-ink: #5e1a2c; --eb-muted: #96656f; --eb-accent: #b3243f; --eb-accent-ink: #fff8f6; --eb-gold: #e9c39b;
  --eb-sage: #dfe9dc; --eb-sage-ink: #3f5d3c; --eb-amber: #fbe4ce; --eb-amber-ink: #8f4d27; --eb-grey: #eee5e6; --eb-grey-ink: #8a7277;
  --eb-shade: rgb(65 16 32 / 0.4);
  background: var(--eb-bg); color: var(--eb-ink); min-height: 100vh;
  font: 15px/1.6 'DM Sans', system-ui, sans-serif;
}
.eb *, .eb *::before, .eb *::after { box-sizing: border-box; }
.eb h1, .eb h2, .eb h3, .eb p, .eb ul, .eb ol, .eb dl, .eb dd, .eb figure, .eb blockquote { margin: 0; }
.eb h1, .eb h2, .eb h3 { font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 500; line-height: 1.15; }
.eb h1 { font-size: clamp(38px, 5vw, 62px); letter-spacing: -0.5px; margin: 8px 0 14px; }
.eb h2 { font-size: clamp(28px, 3vw, 38px); }
.eb h3 { font-size: 23px; }
.eb p { color: var(--eb-muted); }
.eb a { color: var(--eb-accent); }
.eb button, .eb input, .eb select, .eb textarea { font: inherit; color: inherit; }
.eb button { cursor: pointer; }
.eb button:disabled { opacity: .45; cursor: not-allowed; }
.eb :focus-visible { outline: 2px solid var(--eb-accent); outline-offset: 3px; }
.eb-eyebrow { font-size: 11px; letter-spacing: 2px; text-transform: uppercase; font-weight: 600; color: var(--eb-accent) !important; }
.eb-muted { color: var(--eb-muted); font-size: 13px; }
.eb-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.eb-row.is-spread { justify-content: space-between; flex-wrap: nowrap; }
.eb-row.is-center { justify-content: center; }
.eb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 1px solid var(--eb-accent); background: var(--eb-accent); color: var(--eb-accent-ink) !important; border-radius: 999px; padding: 11px 22px; font-weight: 600; font-size: 14px; text-decoration: none; transition: filter .15s; }
.eb-btn:hover { filter: brightness(.94); }
.eb-btn.is-outline { background: transparent; color: var(--eb-ink) !important; border-color: var(--eb-line); }
.eb-btn.is-soft { background: var(--eb-blush); color: var(--eb-accent) !important; border-color: var(--eb-rose); }
.eb-btn.is-small { padding: 7px 14px; font-size: 13px; }
.eb-btn.is-wide { width: 100%; margin-top: 14px; padding: 14px; }
.eb-link { background: none; border: 0; padding: 4px 2px; color: var(--eb-accent); font-weight: 600; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; }
.eb-link.is-danger { color: var(--eb-muted); }
.eb-x { background: none; border: 0; font-size: 22px; line-height: 1; padding: 2px 8px; color: var(--eb-muted); border-radius: 8px; }
.eb-flower { color: var(--eb-accent); font-size: 96px; line-height: 1; display: inline-block; transform: rotate(12deg); }
.eb-panel { background: var(--eb-paper); border: 1px solid var(--eb-line); border-radius: 22px; padding: 24px; margin-bottom: 20px; }
.eb-panel > h2, .eb-panel > h3 { margin-bottom: 8px; }
.eb-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 18px; flex-wrap: wrap; }
.eb-notice { display: flex; justify-content: space-between; align-items: center; gap: 10px; background: var(--eb-blush); border: 1px solid var(--eb-rose); color: var(--eb-ink) !important; padding: 12px 16px; border-radius: 14px; margin: 12px 0; font-size: 14px; }
.eb-empty { text-align: center; padding: 30px 16px; }
.eb-empty > span, .eb-big { font-size: 52px; color: var(--eb-accent); display: block; line-height: 1.2; }
.eb-badge { display: inline-block; white-space: nowrap; flex-shrink: 0; font-size: 11px; font-weight: 600; border-radius: 999px; padding: 3px 10px; background: var(--eb-amber); color: var(--eb-amber-ink); width: fit-content; }
.eb-badge.is-confirmed { background: var(--eb-sage); color: var(--eb-sage-ink); }
.eb-badge.is-declined, .eb-badge.is-cancelled { background: var(--eb-grey); color: var(--eb-grey-ink); }
.eb label { display: block; font-size: 13px; font-weight: 600; margin: 12px 0; }
.eb input:not([type=checkbox]):not([type=radio]), .eb select, .eb textarea { display: block; width: 100%; margin-top: 6px; background: var(--eb-bg); border: 1px solid var(--eb-line); border-radius: 12px; padding: 11px 12px; font-size: 15px; font-weight: 400; min-height: 44px; }
.eb textarea { resize: vertical; }
.eb-check { display: flex !important; align-items: center; gap: 10px; font-weight: 500 !important; }
.eb-check input { width: 18px; height: 18px; accent-color: var(--eb-accent); }
.eb-two { display: grid; grid-template-columns: 1fr 1fr; gap: 0 14px; }
.eb-wait { min-height: 70vh; display: grid; place-content: center; text-align: center; gap: 10px; }
.eb-reconnect { text-align: center; font-size: 12px; padding: 4px; background: var(--eb-blush); }

/* The owner's switch between their page and their panel */
.eb-viewbar { position: sticky; top: 0; z-index: 20; display: flex; justify-content: center; padding: 10px; background: var(--eb-bg); border-bottom: 1px solid var(--eb-line); }
.eb-viewbar [role=tablist] { display: flex; gap: 4px; background: var(--eb-blush); border-radius: 999px; padding: 4px; }
.eb-viewbar button { border: 0; background: none; border-radius: 999px; padding: 7px 18px; font-weight: 600; font-size: 13px; color: var(--eb-muted); }
.eb-viewbar button[aria-selected=true] { background: var(--eb-paper); color: var(--eb-accent); box-shadow: 0 1px 3px var(--eb-line); }

/* The client page */
.eb-client { max-width: 1160px; margin: 0 auto; padding: 0 28px 40px; }
.eb-top { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 22px 0; border-bottom: 1px solid var(--eb-line); }
.eb-brand { display: flex; align-items: center; gap: 12px; background: none; border: 0; padding: 0; text-align: left; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: 600; }
.eb-brand small { display: block; font: 600 10px/1.4 'DM Sans', sans-serif; letter-spacing: 2px; text-transform: uppercase; color: var(--eb-muted); }
.eb-mark { width: 46px; height: 46px; border-radius: 50%; background: var(--eb-accent); color: var(--eb-rose); display: grid; place-items: center; font-size: 30px; font-style: italic; flex-shrink: 0; }
.eb-nav { display: flex; gap: 4px; }
.eb-nav button { background: none; border: 0; padding: 8px 12px; font-weight: 600; font-size: 14px; color: var(--eb-muted); border-radius: 999px; }
.eb-nav button:hover { color: var(--eb-accent); background: var(--eb-blush); }
.eb-hero { display: grid; grid-template-columns: 1.1fr 1fr; gap: 40px; align-items: center; padding: 48px 0 36px; }
.eb-lead { font-size: 18px; max-width: 520px; margin-bottom: 24px !important; }
.eb .eb-chips { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 24px; }
.eb-chips li { background: var(--eb-blush); border-radius: 999px; padding: 6px 14px; font-size: 13px; }
.eb-chips a { text-decoration: none; font-weight: 600; }
.eb-hero-art { position: relative; }
.eb-hero-art img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 200px 200px 28px 28px; display: block; border: 1px solid var(--eb-line); }
.eb-hero-art .eb-flower { position: absolute; left: -24px; bottom: -20px; font-size: 80px; }
.eb-promos { display: flex; gap: 12px; flex-wrap: wrap; margin-bottom: 8px; }
.eb-promo { flex: 1; min-width: 240px; display: flex; flex-direction: column; gap: 2px; background: var(--eb-accent); color: var(--eb-accent-ink); border-radius: 18px; padding: 16px 22px; }
.eb-promo strong { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 24px; font-weight: 600; }
.eb-promo small { opacity: .8; }
.eb-section { padding: 44px 0 8px; }
.eb-head { max-width: 640px; margin-bottom: 24px; }
.eb-head h2 { margin: 6px 0 8px; }
.eb-filter { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 6px; margin-bottom: 20px; }
.eb-filter button { flex-shrink: 0; border: 1px solid var(--eb-line); background: var(--eb-paper); border-radius: 999px; padding: 8px 16px; font-weight: 600; font-size: 14px; }
.eb-filter button[aria-selected=true] { background: var(--eb-accent); border-color: var(--eb-accent); color: var(--eb-accent-ink); }
.eb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 18px; }
.eb-svc { display: flex; flex-direction: column; background: var(--eb-paper); border: 1px solid var(--eb-line); border-radius: 22px; overflow: hidden; transition: border-color .2s, box-shadow .2s; }
.eb-svc.is-in, .eb-svc.is-open { border-color: var(--eb-accent); box-shadow: 0 0 0 2px var(--eb-rose); }
.eb-svc-photo { position: relative; border: 0; padding: 0; background: var(--eb-blush); display: block; }
.eb-svc-photo img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
.eb-tag { position: absolute; top: 12px; left: 12px; background: var(--eb-paper); color: var(--eb-accent); font-size: 11px; font-weight: 700; letter-spacing: .5px; border-radius: 999px; padding: 4px 10px; }
.eb-svc-body { padding: 16px 18px 18px; display: flex; flex-direction: column; gap: 6px; flex: 1; }
.eb-svc-desc { font-size: 14px; flex: 1; }
.eb-svc-meta { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--eb-line); padding-top: 10px; margin: 6px 0 8px; font-size: 14px; color: var(--eb-muted); }
.eb-svc-meta strong { color: var(--eb-ink); font-size: 18px; }
.eb-book-grid { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 22px; align-items: start; }
.eb .eb-cart { list-style: none; padding: 0; margin: 10px 0 4px; }
.eb-cart li { display: flex; justify-content: space-between; align-items: center; gap: 10px; border: 1px solid var(--eb-line); background: var(--eb-bg); border-radius: 14px; padding: 10px 12px; margin-bottom: 8px; }
.eb-cart small { display: block; color: var(--eb-muted); font-size: 13px; }
.eb-days { display: flex; gap: 8px; overflow-x: auto; padding: 12px 0 8px; }
.eb-day { flex-shrink: 0; min-width: 60px; border: 1px solid var(--eb-line); background: var(--eb-bg); border-radius: 14px; padding: 8px; text-align: center; }
.eb-day small { display: block; font-size: 11px; color: var(--eb-muted); }
.eb-day strong { display: block; font-size: 20px; font-weight: 500; }
.eb-day[aria-selected=true], .eb-time[aria-pressed=true] { background: var(--eb-accent); border-color: var(--eb-accent); color: var(--eb-accent-ink); }
.eb-day[aria-selected=true] small { color: var(--eb-accent-ink); }
.eb-date { font-weight: 600; color: var(--eb-ink) !important; margin: 8px 0 10px !important; }
.eb-times { display: grid; grid-template-columns: repeat(auto-fill, minmax(78px, 1fr)); gap: 8px; }
.eb-time { border: 1px solid var(--eb-line); background: var(--eb-bg); border-radius: 12px; padding: 10px; font-weight: 600; }
.eb-summary { position: sticky; top: 70px; border: 1px solid var(--eb-line); border-radius: 22px; overflow: hidden; background: var(--eb-paper); }
.eb-summary-art { background: var(--eb-rose); text-align: center; padding: 18px 16px 22px; color: var(--eb-accent); }
.eb-summary-art span { font-size: 72px; line-height: 1.2; display: block; }
.eb-summary-art p { font-family: 'Cormorant Garamond', Georgia, serif; font-style: italic; font-size: 26px; line-height: 1.2; color: var(--eb-ink); }
.eb-summary-body { padding: 20px; }
.eb-summary-body h3 { margin: 4px 0; }
.eb-summary hr { border: 0; border-top: 1px solid var(--eb-line); margin: 14px 0; }
.eb-total { font-size: 26px; display: block; margin-bottom: 6px; }
.eb-sent { text-align: center; max-width: 560px; margin: 0 auto 20px; }
.eb-when { font-weight: 600; color: var(--eb-ink) !important; margin: 8px 0 !important; }
.eb-turn { display: flex; align-items: center; gap: 16px; border-top: 1px solid var(--eb-line); padding: 14px 0; flex-wrap: wrap; }
.eb-turn-time { font-size: 22px; min-width: 70px; font-weight: 500; }
.eb-turn-time small { display: block; font-size: 12px; color: var(--eb-muted); }
.eb-turn-info { flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 2px; font-size: 14px; }
.eb-turn-info small { color: var(--eb-muted); }
.eb-quote { font-style: italic; }
.eb-flag { color: var(--eb-amber-ink) !important; font-weight: 600; }
.eb-packs { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
.eb-pack { display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--eb-line); background: var(--eb-paper); border-radius: 22px; padding: 22px; }
.eb-pack p { flex: 1; font-size: 14px; }
.eb-pack strong { font-size: 22px; }
.eb-pack.is-gift { background: var(--eb-ink); border-color: var(--eb-ink); color: var(--eb-accent-ink); }
.eb-pack.is-gift p { color: var(--eb-rose); }
.eb-pack.is-gift .eb-eyebrow { color: var(--eb-gold) !important; }
.eb-pack.is-gift .eb-btn { color: var(--eb-accent-ink) !important; border-color: var(--eb-rose); }
.eb-team { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 18px; }
.eb-team article { text-align: center; padding: 10px; }
.eb-team article p:last-child { font-size: 14px; margin-top: 6px; }
.eb-avatar { width: 96px; height: 96px; margin: 0 auto 10px; border-radius: 50%; background: var(--eb-rose); color: var(--eb-accent); display: grid; place-items: center; font: italic 500 46px 'Cormorant Garamond', Georgia, serif; border: 4px solid var(--eb-paper); box-shadow: 0 0 0 1px var(--eb-line); }
.eb-reviews { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
.eb-reviews figure { background: var(--eb-blush); border-radius: 22px; padding: 22px; }
.eb-stars { color: var(--eb-accent); letter-spacing: 2px; }
.eb-reviews blockquote { font-family: 'Cormorant Garamond', Georgia, serif; font-size: 22px; line-height: 1.3; margin: 8px 0 12px; }
.eb-reviews figcaption { font-size: 13px; color: var(--eb-muted); }
.eb-before { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
.eb-policies { list-style: none; padding: 0; }
.eb-policies li { display: flex; flex-direction: column; border-top: 1px solid var(--eb-line); padding: 12px 0; font-size: 14px; }
.eb-policies span { color: var(--eb-muted); }
.eb-faq details { border-top: 1px solid var(--eb-line); padding: 12px 0; }
.eb-faq summary { cursor: pointer; font-weight: 600; }
.eb-faq details p { margin-top: 6px; font-size: 14px; }
.eb-where-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; align-items: start; }
.eb-date::first-letter, .eb-when::first-letter, .eb-hours dt::first-letter, .eb-hours-row > *::first-letter, .eb-turn-time small::first-letter, .eb-day small::first-letter, .eb-wday-head small::first-letter { text-transform: uppercase; }
.eb-where-grid .eb-row { margin-top: 16px; }
.eb-hours > div { display: flex; justify-content: space-between; border-top: 1px solid var(--eb-line); padding: 8px 0; font-size: 14px; }

.eb-hours .is-today { font-weight: 700; color: var(--eb-accent); }
.eb-foot { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; border-top: 1px solid var(--eb-line); margin-top: 40px; padding-top: 20px; font-family: 'Cormorant Garamond', Georgia, serif; font-size: 20px; }
.eb-foot .eb-muted { font-family: 'DM Sans', sans-serif; }
.eb-backdrop { position: fixed; inset: 0; z-index: 50; background: var(--eb-shade); display: flex; align-items: center; justify-content: center; padding: 20px; }
.eb-sheet { position: relative; background: var(--eb-bg); border-radius: 24px; width: min(560px, 100%); max-height: 92vh; overflow: auto; border: 1px solid var(--eb-line); }
.eb-sheet > img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
.eb-sheet-body { padding: 22px 24px 26px; display: flex; flex-direction: column; gap: 8px; }
.eb-close { position: absolute; top: 10px; right: 10px; background: var(--eb-paper); border-radius: 50%; width: 38px; height: 38px; }
.eb-form { padding: 24px; }

/* The owner's panel */
.eb-owner { display: grid; grid-template-columns: 220px 1fr; min-height: calc(100vh - 56px); }
.eb-side { padding: 28px 16px; border-right: 1px solid var(--eb-line); background: var(--eb-blush); }
.eb-side > .eb-eyebrow { padding-left: 12px; margin-bottom: 14px; }
.eb-tab { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: 0; background: none; border-radius: 12px; padding: 12px; margin-bottom: 4px; font-weight: 600; font-size: 14px; color: var(--eb-muted); }
.eb-tab span { font-size: 18px; width: 22px; text-align: center; }
.eb-tab[aria-current=true] { background: var(--eb-paper); color: var(--eb-accent); }
.eb-main { padding: 32px 36px 48px; min-width: 0; max-width: 1060px; }
.eb-intro { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 20px; }
.eb-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 20px; }
.eb-stats > div { background: var(--eb-blush); border: 1px solid var(--eb-line); border-radius: 18px; padding: 16px 20px; }
.eb-stats span { display: block; font-size: 13px; color: var(--eb-muted); }
.eb-stats strong { font: 500 40px/1.3 'Cormorant Garamond', Georgia, serif; }
.eb-setup ul { list-style: none; padding: 0; }
.eb-setup li { display: flex; justify-content: space-between; align-items: center; gap: 10px; border-top: 1px solid var(--eb-line); padding: 10px 0; font-size: 14px; }
.eb-week { display: grid; grid-template-columns: repeat(7, minmax(84px, 1fr)); overflow-x: auto; min-height: 160px; }
.eb-wday { border-left: 1px solid var(--eb-line); padding: 0 5px; }
.eb-wday:first-child { border-left: 0; }
.eb-wday-head { text-align: center; border-bottom: 1px solid var(--eb-line); padding-bottom: 8px; }
.eb-wday-head small { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: 1px; color: var(--eb-muted); }
.eb-wday-head strong { display: block; margin: auto; width: 32px; line-height: 32px; font-size: 18px; font-weight: 500; }
.eb-wday.is-today .eb-wday-head strong { background: var(--eb-accent); color: var(--eb-accent-ink); border-radius: 50%; }
.eb-dash { display: block; text-align: center; color: var(--eb-rose); padding-top: 30px; }
.eb-mini { border-radius: 10px; padding: 7px; background: var(--eb-amber); margin-top: 8px; font-size: 12px; overflow-wrap: anywhere; }
.eb-mini.is-confirmed { background: var(--eb-sage); }
.eb-mini > * { display: block; }
.eb-mini small { color: var(--eb-muted); }
.eb-count { border-radius: 999px; background: var(--eb-blush); font: 600 13px 'DM Sans', sans-serif; padding: 3px 10px; vertical-align: middle; }
.eb-cat { margin-bottom: 26px; }
.eb-cat h2 { font-size: 26px; margin-bottom: 12px; }
.eb-admin-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
.eb-admin-card { display: grid; grid-template-columns: 88px 1fr; gap: 14px; align-items: center; border: 1px solid var(--eb-line); background: var(--eb-paper); border-radius: 18px; padding: 12px; }
.eb-admin-card img { width: 88px; height: 88px; object-fit: cover; border-radius: 14px; }
.eb-admin-card h3 { font-size: 19px; }
.eb-photos { border: 0; padding: 0; margin: 12px 0; display: flex; flex-wrap: wrap; gap: 8px; }
.eb-photos legend { font-size: 13px; font-weight: 600; margin-bottom: 8px; }
.eb-photos label { margin: 0; border: 2px solid transparent; border-radius: 12px; overflow: hidden; cursor: pointer; }
.eb-photos label.is-on { border-color: var(--eb-accent); }
.eb-photos input { position: absolute; opacity: 0; }
.eb-photos img { width: 74px; height: 56px; object-fit: cover; display: block; }
.eb-photos p { flex-basis: 100%; }
.eb-ribbon { background: var(--eb-blush); border-radius: 14px; padding: 12px 18px; font-size: 13px; margin-bottom: 20px !important; color: var(--eb-ink) !important; }
.eb-hours-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; border-bottom: 1px solid var(--eb-line); padding: 12px 0; font-size: 14px; }
.eb-hours-row > strong { min-width: 110px; }
.eb-chip { display: inline-flex; align-items: center; border-radius: 999px; background: var(--eb-blush); padding: 2px 4px 2px 12px; margin: 3px; font-size: 13px; }
.eb-inline { display: flex; align-items: end; gap: 12px; flex-wrap: wrap; padding-top: 12px; }
.eb-inline label { flex: 1; min-width: 130px; }
.eb-inline .eb-btn { margin-bottom: 12px; }
.eb-share { text-align: center; }
.eb-url { display: block; word-break: break-all; padding: 16px; border: 1px dashed var(--eb-rose); border-radius: 14px; background: var(--eb-blush); margin: 18px 0; }
.eb-message { white-space: pre-wrap; text-align: left; font: 14px/1.5 'DM Sans', sans-serif; background: var(--eb-bg); border: 1px solid var(--eb-line); border-radius: 14px; padding: 16px; margin-top: 16px; }
.eb .eb-how { padding-left: 20px; margin: 8px 0 4px; }
.eb-how li { margin: 6px 0; font-size: 14px; }

@media (max-width: 900px) {
  .eb-hero, .eb-book-grid, .eb-before, .eb-where-grid { grid-template-columns: 1fr; }
  .eb-hero { gap: 24px; padding-top: 28px; }
  .eb-hero-art { order: -1; }
  .eb-summary { position: static; }
  .eb-summary-art { display: none; }
  .eb-owner { grid-template-columns: 1fr; }
  .eb-side { display: flex; gap: 4px; overflow-x: auto; padding: 8px; border-right: 0; border-bottom: 1px solid var(--eb-line); }
  .eb-side > .eb-eyebrow { display: none; }
  .eb-tab { width: auto; flex-shrink: 0; margin: 0; padding: 8px 12px; font-size: 13px; }
  .eb-main { padding: 22px 16px 40px; }
  .eb-intro .eb-flower { font-size: 60px; }
}
@media (max-width: 600px) {
  .eb-client { padding: 0 16px 32px; }
  .eb-nav { display: none; }
  .eb-two { grid-template-columns: 1fr; }
  .eb-panel { padding: 18px 16px; border-radius: 18px; }
  .eb-stats { gap: 8px; }
  .eb-stats > div { padding: 12px; }
  .eb-stats strong { font-size: 30px; }
  .eb-grid { grid-template-columns: 1fr; }
}
`
