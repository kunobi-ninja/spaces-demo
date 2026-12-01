import { Container, Graphics, Text } from "pixi.js";
import { rng } from "@vixi/core";
import { defineVisual } from "@vixi/vx";

/*
 * Santa's reply as a film, in three scenes: a snowy night where the envelope arrives, the letter
 * writing itself with the gold Nice List stamp, and the P.S. with a Merry Christmas. Every word
 * arrives as a prop from full.mdx (which reads data/film.json); every movement is a function of the
 * scene's clock. Colours come from the Kunobi theme tokens (red = destructive, green = success,
 * gold = warning, blue = info (or chart-1); light/dark = background/foreground, swapped in dark mode), with
 * film.json's fallbackTokens when the theme is not available.
 */

const SERIF = "Fraunces";
const SANS = "Figtree";
const KID = "Fredoka";

// ── Timing ──────────────────────────────────────────────────────────────────────

export interface Film {
  lang?: string;
  name: string;
  year: number;
  greeting: string;
  opening: string;
  age: string | null;
  goodness: string;
  wishIntro: string;
  wishes: string[];
  ps: string;
  closing: string;
  signoff: string;
  signature: string;
  place: string;
  fallbackTokens: Record<string, string>;
}

const readTime = (s: string) => Math.max(0.7, Math.min(1.6, s.length / 45));

/** When each line of the letter writes itself, from the letter's words. */
export function letterPlan(film: Film) {
  const lines: { key: string; at: number; len: number }[] = [];
  let t = 1.35;
  const add = (key: string, text: string, gap = 0.22) => {
    const len = readTime(text);
    lines.push({ key, at: t, len });
    t += len + gap;
  };
  add("greeting", film.greeting);
  add("opening", film.opening);
  if (film.age) add("age", film.age);
  add("goodness", film.goodness);
  add("wishIntro", film.wishIntro, 0.1);
  film.wishes.forEach((w, i) => {
    lines.push({ key: `wish${i}`, at: t, len: 0.7 });
    t += 0.82;
  });
  t += 0.15;
  add("closing", film.closing);
  add("signoff", film.signoff, 0.1);
  add("signature", film.signature, 0.2);
  const stamp = t;
  return { lines, stamp, end: stamp + 2.1 };
}

// ── Colours ─────────────────────────────────────────────────────────────────────

function hslNumber(value: string | undefined): number | null {
  const m = value?.trim().match(/^(-?[\d.]+)(?:deg)?[\s,]+([\d.]+)%[\s,]+([\d.]+)%/);
  if (!m) return null;
  const h = (((Number(m[1]) % 360) + 360) % 360) / 360;
  const s = Number(m[2]) / 100;
  const l = Number(m[3]) / 100;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ch = (t: number) => {
    const k = t < 0 ? t + 1 : t > 1 ? t - 1 : t;
    const v = k < 1 / 6 ? p + (q - p) * 6 * k : k < 1 / 2 ? q : k < 2 / 3 ? p + (q - p) * (2 / 3 - k) * 6 : p;
    return Math.round(v * 255);
  };
  return (ch(h + 1 / 3) << 16) | (ch(h) << 8) | ch(h - 1 / 3);
}

export function mix(a: number, b: number, k: number) {
  const c = (x: number, sh: number) => (x >> sh) & 255;
  const m = (sh: number) => Math.round(c(a, sh) + (c(b, sh) - c(a, sh)) * k) << sh;
  return m(16) | m(8) | m(0);
}

export interface Pal {
  light: number; dark: number; red: number; green: number; gold: number; blue: number;
  night: number; horizon: number; snow: number; paper: number; paperEdge: number; ink: number; inkSoft: number;
  rule: number; skin: number; pine: number; house: number;
}

interface Ctx { width: number; height: number; target?: { safeArea?: { top?: number; bottom?: number; left?: number; right?: number } }; theme?: unknown }

function palette(ctx: Ctx, fallback: Record<string, string>): Pal {
  const root = typeof document !== "undefined" ? document.documentElement : null;
  const css = root ? getComputedStyle(root) : null;
  const token = (name: string) => hslNumber(css?.getPropertyValue(`--${name}`)) ?? hslNumber(fallback[name]) ?? 0;
  const theme = ctx.theme as { mode?: string; dark?: boolean } | undefined;
  const isDark = theme?.mode === "dark" || theme?.dark === true || Boolean(root?.classList.contains("dark"));
  const bg = token("background");
  const fg = token("foreground");
  const light = isDark ? fg : bg;
  const dark = isDark ? bg : fg;
  const red = token("destructive");
  const green = token("success");
  const gold = token("warning");
  const blue = hslNumber(css?.getPropertyValue("--info")) ?? token("chart-1");
  const paper = mix(light, gold, 0.08);
  const ink = mix(dark, blue, 0.12);
  return {
    light, dark, red, green, gold, blue,
    night: mix(dark, blue, 0.2), horizon: mix(dark, blue, 0.42), snow: light,
    paper, paperEdge: mix(light, gold, 0.22), ink, inkSoft: mix(ink, paper, 0.38), rule: mix(paper, blue, 0.22),
    skin: mix(mix(light, gold, 0.18), red, 0.1), pine: mix(green, dark, 0.45), house: mix(red, dark, 0.45),
  };
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (t: number, start: number, length: number) => clamp01((t - start) / length);
const outCubic = (p: number) => 1 - (1 - p) ** 3;
const outBack = (p: number, s = 1.7) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);

function layout(ctx: Ctx) {
  const W = ctx.width;
  const H = ctx.height;
  const sa = ctx.target?.safeArea ?? {};
  const r = W / H;
  return { W, H, u: Math.min(W, H * 0.75) / 1080, mode: r > 1.2 ? "wide" : r < 0.8 ? "tall" : "square", top: sa.top ?? 0, bottom: H - (sa.bottom ?? 0) };
}
type Layout = ReturnType<typeof layout>;

interface TextOptions { size: number; color: number; family?: string; weight?: string; italic?: boolean; width?: number; align?: "left" | "center" | "right"; lineHeight?: number; tracking?: number }

function words(value: string, o: TextOptions) {
  return new Text({
    text: value,
    style: {
      fontFamily: o.family ?? SERIF,
      fontStyle: o.italic ? "italic" : "normal",
      fontWeight: (o.weight ?? "500") as "500",
      fontSize: o.size,
      fill: o.color,
      wordWrap: Boolean(o.width),
      wordWrapWidth: o.width ?? 0,
      lineHeight: o.lineHeight ?? Math.round(o.size * 1.3),
      align: o.align ?? "left",
      letterSpacing: o.tracking ?? 0,
    },
  });
}

/** A block that writes itself from left to right. */
function writing(item: Container, pad = 12) {
  // Measure before masking: a masked container reports the mask's (empty) bounds.
  const w = item.width + pad * 2;
  const h = item.height + pad * 2;
  const holder = new Container();
  const mask = new Graphics();
  holder.addChild(item, mask);
  item.mask = mask;
  return {
    holder,
    pose(p: number) {
      const k = inOut(clamp01(p));
      mask.clear();
      if (k > 0) mask.rect(item.x - pad, item.y - pad, w * k, h).fill(0xffffff);
      item.alpha = clamp01(p * 3);
      holder.visible = p > 0;
    },
  };
}

// ── The night ───────────────────────────────────────────────────────────────────

function sky(L: Layout, C: Pal, seed: number) {
  const { W, H, u } = L;
  const root = new Container();
  const bands = new Graphics();
  const steps = 48;
  for (let i = 0; i < steps; i++) bands.rect(0, (H * i) / steps, W, H / steps + 1).fill(mix(C.night, C.horizon, (i / steps) ** 1.6));
  const r = rng(seed);
  const stars = Array.from({ length: 90 }, () => ({ x: r() * W, y: r() * H * 0.62, s: (1.2 + r() * 2.6) * u, sp: 1 + r() * 2.5, ph: r() * 6 }));
  const starG = new Graphics();
  const moon = new Graphics();
  const mx = L.mode === "wide" ? W * 0.8 : W * 0.76;
  const my = L.mode === "tall" ? L.top + H * 0.1 : H * 0.18;
  const mr = 82 * u;
  for (let i = 5; i >= 1; i--) moon.circle(mx, my, mr * (1 + i * 0.45)).fill({ color: C.gold, alpha: 0.045 });
  moon.circle(mx, my, mr).fill(mix(C.snow, C.gold, 0.12));
  moon.circle(mx - mr * 0.3, my - mr * 0.15, mr * 0.16).fill({ color: C.gold, alpha: 0.12 });
  moon.circle(mx + mr * 0.25, my + mr * 0.3, mr * 0.1).fill({ color: C.gold, alpha: 0.12 });

  const hills = new Graphics();
  const curve = (base: number, amp: number, f: number, ph: number) => {
    const pts: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = (W * i) / 40;
      pts.push(x, base + Math.sin((i / 40) * Math.PI * f + ph) * amp);
    }
    return [...pts, W, H, 0, H];
  };
  const far = H - 300 * u;
  hills.poly(curve(far, 34 * u, 3, 0.6)).fill(mix(C.snow, C.horizon, 0.45));
  const rt = rng(seed + 1);
  for (let i = 0; i < 9; i++) {
    const x = rt() * W;
    const y = far + Math.sin((x / W) * Math.PI * 3 + 0.6) * 34 * u + 10 * u;
    const s = (0.7 + rt() * 0.6) * u;
    hills.poly([x, y - 120 * s, x + 42 * s, y - 36 * s, x + 22 * s, y - 36 * s, x + 50 * s, y + 8 * s, x - 50 * s, y + 8 * s, x - 22 * s, y - 36 * s, x - 42 * s, y - 36 * s]).fill(C.pine);
  }
  const near = H - 170 * u;
  hills.poly(curve(near, 28 * u, 2, 2.2)).fill(C.snow);
  const house = (x: number, s: number) => {
    const y = near + Math.sin((x / W) * Math.PI * 2 + 2.2) * 28 * u + 16 * u;
    hills.rect(x - 55 * s, y - 70 * s, 110 * s, 70 * s).fill(C.house);
    hills.poly([x - 72 * s, y - 64 * s, x, y - 120 * s, x + 72 * s, y - 64 * s]).fill(C.snow);
    hills.roundRect(x - 36 * s, y - 50 * s, 24 * s, 24 * s, 3 * s).fill(C.gold);
    hills.roundRect(x + 12 * s, y - 50 * s, 24 * s, 24 * s, 3 * s).fill(C.gold);
  };
  house(W * 0.2, u);
  house(W * 0.72, 0.8 * u);

  const snow = new Graphics();
  const rs = rng(seed + 2);
  const flakes = Array.from({ length: Math.round(150 * (W * H) / (1080 * 1920)) + 60 }, () => ({ x: rs() * W, y: rs() * H, r: (1.4 + rs() * 4) * u, v: (50 + rs() * 90) * u, ph: rs() * 6 }));
  root.addChild(bands, starG, moon, hills, snow);
  return {
    root,
    moon: { x: mx, y: my, r: mr },
    pose(clock: number) {
      starG.clear();
      for (const s of stars) starG.circle(s.x, s.y, s.s * (0.8 + 0.3 * Math.sin(clock * s.sp + s.ph))).fill({ color: C.snow, alpha: 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(clock * s.sp + s.ph)) });
      snow.clear();
      for (const f of flakes) {
        const y = (((f.y + f.v * clock) % (H + 20)) + H + 20) % (H + 20) - 10;
        const x = f.x + Math.sin(clock * 0.8 + f.ph) * 16 * u;
        snow.circle(x, y, f.r).fill({ color: C.snow, alpha: 0.4 + f.r / (12 * u) });
      }
    },
  };
}

/** Santa's sleigh and two reindeer, as a silhouette; 240 units wide. */
function sleigh(C: Pal, scale: number) {
  const c = new Container();
  const g = new Graphics();
  const ink = mix(C.night, C.dark, 0.5);
  g.circle(38, 20, 6).fill(ink);
  g.poly([30, 34, 31, 25, 38, 24, 45, 25, 46, 34]).fill(ink);
  g.poly([14, 34, 12, 24, 20, 20, 27, 23, 26, 34]).fill(ink);
  g.poly([8, 50, 9, 40, 22, 34, 58, 34, 64, 26, 68, 26, 64, 44, 56, 54, 16, 54]).fill(ink);
  g.moveTo(2, 60).lineTo(60, 60).quadraticCurveTo(70, 60, 70, 52).stroke({ color: ink, width: 3 });
  g.moveTo(66, 36).lineTo(118, 42).moveTo(66, 36).lineTo(174, 40).stroke({ color: ink, width: 1.4 });
  for (const [x, lift] of [[110, 2], [166, -2]]) {
    g.ellipse(x + 20, 40 + lift, 16, 7).fill(ink);
    g.poly([x + 32, 37 + lift, x + 39, 26 + lift, x + 45, 24 + lift, x + 48, 27 + lift, x + 42, 30 + lift, x + 37, 40 + lift]).fill(ink);
    g.moveTo(x + 42, 25 + lift).lineTo(x + 40, 16 + lift).moveTo(x + 44, 24 + lift).lineTo(x + 47, 15.5 + lift)
      .moveTo(x + 6, 45 + lift).lineTo(x, 51 + lift).moveTo(x + 10, 46 + lift).lineTo(x + 8, 54 + lift)
      .moveTo(x + 28, 45 + lift).lineTo(x + 34, 51 + lift).moveTo(x + 31, 45 + lift).lineTo(x + 38, 49 + lift)
      .stroke({ color: ink, width: 2.4, cap: "round" });
  }
  const trail = new Graphics();
  for (let i = 0; i < 6; i++) trail.circle(-10 - i * 12, 58 + i * 2, 2.6 - i * 0.3).fill({ color: C.gold, alpha: 0.9 - i * 0.13 });
  c.addChild(trail, g);
  c.scale.set(scale);
  c.pivot.set(120, 40);
  return c;
}

function envelope(C: Pal, w: number) {
  const s = w / 300;
  const c = new Container();
  const body = new Graphics().roundRect(0, 0, 300, 200, 10).fill(C.paperEdge);
  body.moveTo(2, 198).lineTo(150, 104).lineTo(298, 198).stroke({ color: C.rule, width: 3 });
  body.roundRect(244, 18, 38, 46, 3).fill(C.red).roundRect(249, 23, 28, 36, 2).fill(C.paper);
  body.poly([263, 30, 267, 39, 263, 42, 259, 39]).fill(C.green);
  const flap = new Graphics().poly([0, 0, 300, 0, 150, 116]).fill(C.paper).stroke({ color: C.rule, width: 2 });
  const seal = new Container();
  seal.addChild(new Graphics().circle(0, 0, 24).fill(C.red).circle(0, 0, 17).stroke({ color: C.light, width: 2, alpha: 0.45 }));
  const n = words("N", { size: 24, color: C.light, weight: "800" });
  n.anchor.set(0.5);
  seal.addChild(n);
  seal.position.set(150, 114);
  c.addChild(body, flap, seal);
  c.scale.set(s);
  c.pivot.set(150, 100);
  return { root: c, flap, seal };
}

function santaFace(C: Pal, size: number) {
  const g = new Graphics();
  g.poly([20, 44, 26, 22, 44, 10, 66, 10, 84, 16, 90, 30, 84, 44]).fill(C.red);
  g.circle(90, 32, 8).fill(C.snow);
  g.ellipse(50, 58, 24, 19).fill(C.skin);
  g.moveTo(22, 58).quadraticCurveTo(20, 92, 50, 98).quadraticCurveTo(80, 92, 78, 58).quadraticCurveTo(72, 74, 62, 72)
    .quadraticCurveTo(50, 80, 38, 72).quadraticCurveTo(28, 74, 22, 58).fill(C.snow).stroke({ color: C.rule, width: 1.5 });
  g.roundRect(16, 38, 70, 14, 7).fill(C.snow).stroke({ color: C.rule, width: 1.5 });
  g.circle(40, 58, 3).fill(C.ink).circle(60, 58, 3).fill(C.ink);
  g.circle(33, 66, 5).fill({ color: C.red, alpha: 0.35 }).circle(67, 66, 5).fill({ color: C.red, alpha: 0.35 });
  g.ellipse(41, 70, 10, 4).fill(C.snow).ellipse(59, 70, 10, 4).fill(C.snow);
  g.circle(50, 66, 4).fill({ color: C.red, alpha: 0.75 });
  g.scale.set(size / 100);
  return g;
}

function starShape(g: Graphics, x: number, y: number, r: number, color: number) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    pts.push(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.poly(pts).fill(color);
}

// ── Scene 1: the night, the envelope arrives ────────────────────────────────────

interface NightProps { eyebrow: string; title: string; drop: number; offset: number; fallbackTokens: Record<string, string> }

export const Night = defineVisual<NightProps>({
  name: "Night",
  times: { drop: "at" },
  defaults: { drop: 0.9, offset: 0 },
  create(p, ctx) {
    const C = palette(ctx, p.fallbackTokens);
    const L = layout(ctx);
    const { W, H, u } = L;
    const bg = sky(L, C, 5);
    const root = new Container();
    const sl = sleigh(C, 1.5 * u);
    const titleW = Math.min(W * 0.86, 960 * u);
    const eyebrow = words(p.eyebrow.toUpperCase(), { family: SANS, size: 34 * u, weight: "700", color: C.gold, tracking: 6 * u, align: "center", width: titleW });
    eyebrow.anchor.set(0.5, 1);
    const title = words(p.title, { size: 128 * u, weight: "800", italic: true, color: C.snow, align: "center", width: titleW, lineHeight: 136 * u });
    title.anchor.set(0.5, 0);
    const ty = L.mode === "tall" ? H * 0.3 : H * 0.24;
    eyebrow.position.set(W / 2, ty);
    title.position.set(W / 2, ty + 24 * u);
    const env = envelope(C, (L.mode === "tall" ? 620 : 520) * u);
    const ey = L.mode === "tall" ? H * 0.6 : H * 0.66;
    root.addChild(bg.root, sl, eyebrow, title, env.root);
    return {
      root,
      seek(t) {
        const clock = p.offset + t;
        bg.pose(clock);
        const k = span(t, 0.2, 3.2);
        sl.position.set(-200 * u + (W + 400 * u) * k, bg.moon.y + 140 * u - k * 260 * u);
        sl.rotation = -0.14;
        sl.visible = k > 0 && k < 1;
        const e = outCubic(span(t, 0.1, 0.7));
        eyebrow.alpha = e;
        eyebrow.y = ty + (1 - e) * 20 * u;
        const n = span(t, 0.35, 0.7);
        title.alpha = clamp01(n * 2.5);
        title.scale.set(0.8 + 0.2 * outBack(n, 2));
        const d = span(t, p.drop, 1.1);
        env.root.position.set(W / 2, -300 * u + (ey + 300 * u) * outBack(d, 1.2));
        env.root.rotation = (1 - outCubic(d)) * -0.35 + Math.sin(clock * 1.4) * 0.02;
        const sp = span(t, p.drop + 1.0, 0.45);
        env.seal.visible = sp > 0;
        env.seal.scale.set(Math.max(0.001, outBack(sp, 3)));
      },
      destroy() {
        root.destroy({ children: true });
      },
    };
  },
});

// ── Scene 2: the letter writes itself, the stamp lands ──────────────────────────

interface LetterProps extends Film { from: string; stampWord: string; stampAt: number; done: number; offset: number }

export const Letter = defineVisual<LetterProps>({
  name: "Letter",
  times: { stampAt: "at", done: "at" },
  defaults: { offset: 0 },
  create(p, ctx) {
    const C = palette(ctx, p.fallbackTokens);
    const L = layout(ctx);
    const { W, H, u } = L;
    const plan = letterPlan(p);
    const at = Object.fromEntries(plan.lines.map((l) => [l.key, l]));
    const bg = sky(L, C, 9);
    const dim = new Graphics().rect(0, 0, W, H).fill({ color: C.night, alpha: 0.35 });
    const root = new Container();
    root.addChild(bg.root, dim);

    // The paper, built at its natural size, then scaled to fit the frame.
    const PW = Math.min(W - 80 * u, 980 * u);
    const padL = 92 * u;
    const padR = 44 * u;
    const TW = PW - padL - padR;
    const LH = 56 * u;
    const paper = new Container();
    const content = new Container();
    const blocks: { key: string; w: ReturnType<typeof writing> }[] = [];
    let y = 46 * u;
    const head = new Container();
    const face = santaFace(C, 110 * u);
    const place = words(`${p.place} ${p.year}`.toUpperCase(), { family: SANS, size: 22 * u, weight: "700", color: C.green, tracking: 4 * u });
    const from = words(p.from, { size: 36 * u, weight: "700", italic: true, color: C.red });
    place.position.set(130 * u, 26 * u);
    from.position.set(130 * u, 58 * u);
    head.addChild(face, place, from);
    head.position.set(padL - 20 * u, y);
    content.addChild(head);
    y += 130 * u;
    const add = (key: string, text: string, o: Partial<TextOptions> = {}, gap = 0) => {
      const item = words(text, { size: 38 * u, italic: true, color: C.ink, width: TW, lineHeight: LH, ...o });
      item.position.set(padL, y);
      const height = item.height;
      const w = writing(item);
      content.addChild(w.holder);
      blocks.push({ key, w });
      y += height + gap;
      return item;
    };
    add("greeting", p.greeting, { size: 60 * u, weight: "700", color: C.red, lineHeight: 72 * u }, 6 * u);
    add("opening", p.opening, {}, 0);
    if (p.age) add("age", p.age, {}, 0);
    add("goodness", p.goodness, {}, 14 * u);
    add("wishIntro", p.wishIntro, {}, 4 * u);
    const stars = new Graphics();
    content.addChild(stars);
    const starAt: { x: number; y: number; key: string }[] = [];
    p.wishes.forEach((wish, i) => {
      const sep = wish.indexOf(":");
      const item = new Container();
      const what = words(sep > 0 ? wish.slice(0, sep + 1) : wish, { family: KID, size: 36 * u, weight: "600", color: mix(C.blue, C.ink, 0.45) });
      const rest = sep > 0 ? words(wish.slice(sep + 1).trim(), { size: 34 * u, italic: true, color: C.ink, width: TW - 48 * u, lineHeight: 48 * u }) : null;
      item.addChild(what);
      if (rest) {
        // The comment follows the wish on the same line when it fits, else on the next.
        if (what.width + 12 * u + rest.width <= TW - 48 * u) rest.position.set(what.width + 12 * u, 2 * u);
        else rest.position.set(0, what.height);
        item.addChild(rest);
      }
      item.position.set(padL + 48 * u, y);
      const height = item.height;
      const w = writing(item);
      content.addChild(w.holder);
      blocks.push({ key: `wish${i}`, w });
      starAt.push({ x: padL + 18 * u, y: y + 26 * u, key: `wish${i}` });
      y += height + 8 * u;
    });
    y += 14 * u;
    add("closing", p.closing, {}, 10 * u);
    const sigTop = y;
    add("signoff", p.signoff, {}, 0);
    add("signature", p.signature, { size: 92 * u, weight: "800", color: C.red, lineHeight: 100 * u }, 0);
    const PH = Math.max(y + 60 * u, sigTop + 260 * u);

    const frame = new Graphics();
    frame.roundRect(-14 * u, -14 * u, PW + 28 * u, PH + 28 * u, 10 * u).fill(C.red);
    const stripes = new Graphics();
    for (let x = -PH; x < PW + 40 * u; x += 64 * u) {
      stripes.poly([x, -14 * u, x + 22 * u, -14 * u, x + 22 * u + PH + 28 * u, PH + 14 * u, x + PH + 28 * u, PH + 14 * u]).fill(C.paper);
      stripes.poly([x + 32 * u, -14 * u, x + 50 * u, -14 * u, x + 50 * u + PH + 28 * u, PH + 14 * u, x + 32 * u + PH + 28 * u, PH + 14 * u]).fill(C.green);
    }
    const stripeMask = new Graphics().roundRect(-14 * u, -14 * u, PW + 28 * u, PH + 28 * u, 10 * u).fill(0xffffff);
    stripes.mask = stripeMask;
    const sheet = new Graphics().rect(0, 0, PW, PH).fill(C.paper);
    for (let ly = 46 * u + 130 * u + LH; ly < PH; ly += LH) sheet.rect(0, ly - 6 * u, PW, 2 * u).fill(C.rule);
    sheet.rect(padL - 30 * u, 0, 2.5 * u, PH).fill({ color: C.red, alpha: 0.4 });
    paper.addChild(frame, stripes, stripeMask, sheet, content);

    // The stamp and its confetti.
    const stamp = new Container();
    const SR = 120 * u;
    const ring = new Graphics().circle(0, 0, SR).fill(mix(C.paper, C.gold, 0.16)).stroke({ color: C.gold, width: 8 * u })
      .circle(0, 0, SR - 16 * u).stroke({ color: C.gold, width: 3 * u });
    const yr = words(`★ ${p.year} ★`, { family: SANS, size: 18 * u, weight: "700", color: mix(C.gold, C.dark, 0.25), tracking: 3 * u });
    yr.anchor.set(0.5);
    yr.y = -78 * u;
    const big = words(p.stampWord.toUpperCase(), { family: SANS, size: 38 * u, weight: "900", color: mix(C.gold, C.red, 0.3), tracking: 2 * u, align: "center" });
    big.anchor.set(0.5);
    if (big.width > SR * 1.55) big.scale.set((SR * 1.55) / big.width);
    big.y = -28 * u;
    const check = new Graphics().moveTo(-26 * u, 18 * u).lineTo(-6 * u, 38 * u).lineTo(30 * u, 2 * u).stroke({ color: C.green, width: 12 * u, cap: "round", join: "round" });
    const who = words(p.name, { size: 32 * u, weight: "800", italic: true, color: C.red });
    who.anchor.set(0.5);
    who.y = 70 * u;
    if (who.width > SR * 1.5) who.scale.set((SR * 1.5) / who.width);
    stamp.addChild(ring, yr, big, check, who);
    stamp.position.set(PW - SR * 1.1, sigTop + 120 * u);
    paper.addChild(stamp);
    const rc = rng(17);
    const bits = Array.from({ length: 36 }, (_, i) => {
      const a = rc() * Math.PI * 2;
      return { dx: Math.cos(a), dy: Math.sin(a), d: (140 + rc() * 220) * u, c: [C.red, C.green, C.gold, C.snow][i % 4], s: (8 + rc() * 8) * u, spin: rc() * 8 - 4 };
    });
    const burst = new Graphics();
    paper.addChild(burst);

    // Scale the whole sheet to the frame and centre it.
    const availW = W - 60 * u;
    const availH = L.bottom - L.top - 80 * u;
    const fit = Math.min(1, availW / (PW + 28 * u), availH / (PH + 28 * u));
    paper.pivot.set(PW / 2, PH / 2);
    const px = W / 2;
    const py = L.top + (L.bottom - L.top) / 2;

    const env = envelope(C, (L.mode === "tall" ? 620 : 520) * u);
    const ey = L.mode === "tall" ? H * 0.6 : H * 0.66;
    root.addChild(paper, env.root);

    return {
      root,
      seek(t) {
        const clock = p.offset + t;
        bg.pose(clock);
        // The envelope opens and the letter rises out of it, unfolding to full size.
        const open = span(t, 0.05, 0.4);
        env.flap.scale.y = 1 - 2 * inOut(open);
        env.seal.alpha = 1 - open;
        env.root.position.set(W / 2, ey + span(t, 0.55, 0.6) * 120 * u);
        env.root.alpha = 1 - span(t, 0.8, 0.4);
        env.root.visible = env.root.alpha > 0;
        const rise = outCubic(span(t, 0.35, 0.9));
        paper.alpha = clamp01(rise * 3);
        const s = fit * (0.35 + 0.65 * rise) * (1 + 0.025 * span(t, 1.2, plan.end));
        paper.scale.set(s, s * (0.2 + 0.8 * outBack(rise, 1.1)));
        paper.position.set(px, ey + (py - ey) * rise);
        dim.alpha = rise;
        for (const b of blocks) {
          const l = at[b.key];
          b.w.pose(l ? (t - l.at) / l.len : 0);
        }
        stars.clear();
        for (const st of starAt) {
          const l = at[st.key];
          const k = span(t, l.at, 0.35);
          if (k > 0) starShape(stars, st.x, st.y, 15 * u * outBack(k, 2.5), C.gold);
        }
        // The stamp lands at stampAt: big and turned, then pressed onto the paper.
        const sk = span(t, p.stampAt, 0.35);
        stamp.visible = sk > 0;
        stamp.alpha = clamp01(sk * 4);
        stamp.scale.set(2.6 - 1.6 * outBack(sk, 1.4));
        stamp.rotation = -0.5 + 0.26 * outCubic(sk);
        const shake = span(t, p.stampAt + 0.3, 0.3);
        content.x = shake > 0 && shake < 1 ? Math.sin(shake * 40) * 4 * u * (1 - shake) : 0;
        burst.clear();
        const bk = span(t, p.stampAt + 0.28, 1.3);
        if (bk > 0 && bk < 1) {
          for (const b of bits) {
            const e = outCubic(bk);
            const x = stamp.x + b.dx * b.d * e;
            const y2 = stamp.y + b.dy * b.d * e + 160 * u * bk * bk;
            burst.rect(x - b.s / 2, y2 - b.s / 4, b.s, b.s / 2).fill({ color: b.c, alpha: 1 - bk });
          }
        }
      },
      destroy() {
        root.destroy({ children: true });
      },
    };
  },
});

// ── Scene 3: the P.S. and Merry Christmas ──────────────────────────────────────

interface FinaleProps { ps: string; merry: string; cta: string; name: string; offset: number; fallbackTokens: Record<string, string> }

export const Finale = defineVisual<FinaleProps>({
  name: "Finale",
  defaults: { offset: 0 },
  create(p, ctx) {
    const C = palette(ctx, p.fallbackTokens);
    const L = layout(ctx);
    const { W, H, u } = L;
    const bg = sky(L, C, 13);
    const root = new Container();
    const sl = sleigh(C, 1.7 * u);
    const CW = Math.min(W - 120 * u, 860 * u);
    const card = new Container();
    const ps = words(p.ps, { size: 40 * u, italic: true, color: C.ink, width: CW - 100 * u, lineHeight: 56 * u });
    ps.position.set(50 * u, 46 * u);
    const CH = ps.height + 92 * u;
    const sheet = new Graphics().roundRect(0, 0, CW, CH, 8 * u).fill(C.paper).stroke({ color: C.paperEdge, width: 3 * u });
    sheet.rect(-4 * u, -18 * u, 120 * u, 34 * u).fill({ color: C.gold, alpha: 0.55 });
    const psw = writing(ps);
    card.addChild(sheet, psw.holder);
    card.pivot.set(CW / 2, CH / 2);
    const tall = L.mode === "tall";
    const cy = tall ? H * 0.33 : H * 0.3;
    const merry = words(p.merry, { size: 104 * u, weight: "800", italic: true, color: C.gold, align: "center", width: W - 120 * u, lineHeight: 112 * u });
    merry.anchor.set(0.5, 0);
    const cta = words(p.cta, { family: SANS, size: 36 * u, weight: "700", color: C.snow, align: "center", width: W - 160 * u });
    cta.anchor.set(0.5, 0);
    root.addChild(bg.root, sl, card, merry, cta);
    return {
      root,
      seek(t) {
        const clock = p.offset + t;
        bg.pose(clock);
        const k = span(t, 0.0, 3.4);
        sl.position.set(W + 200 * u - (W + 400 * u) * k, bg.moon.y + 60 * u + Math.sin(k * Math.PI) * -80 * u);
        sl.scale.x = -1.7 * u;
        sl.visible = k > 0 && k < 1;
        const c = outBack(span(t, 0.05, 0.6), 1.3);
        card.position.set(W / 2, cy + (1 - c) * 300 * u);
        card.rotation = -0.04;
        card.alpha = clamp01(c * 2);
        psw.pose((t - 0.45) / 1.3);
        const m = span(t, 1.9, 0.6);
        merry.position.set(W / 2, cy + CH / 2 + 70 * u);
        merry.alpha = clamp01(m * 3);
        merry.scale.set(0.7 + 0.3 * outBack(m, 2.2));
        const a = outCubic(span(t, 2.5, 0.6));
        cta.position.set(W / 2, cy + CH / 2 + 90 * u + merry.height + (1 - a) * 20 * u);
        cta.alpha = a;
      },
      destroy() {
        root.destroy({ children: true });
      },
    };
  },
});
