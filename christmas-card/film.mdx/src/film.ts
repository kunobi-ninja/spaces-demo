import { Container, Graphics, Sprite, Text, BlurFilter, type Texture } from "pixi.js";
import { DropShadowFilter } from "pixi-filters";
import { rng } from "@vixi/core";
import { assetScene, spring, rasterTexture } from "@vixi/helpers";
import { defineVisual } from "@vixi/vx";
import { HERO, MOMENTS, PULL, STAGE, montageAt, photoAt, slot } from "./timeline";
import { palette, mix, type Style } from "./palette";
import sledding from "../photos/sledding.svg?raster&width=720";
import baking from "../photos/baking.svg?raster&width=720";
import tree from "../photos/tree.svg?raster&width=720";
import snowman from "../photos/snowman.svg?raster&width=720";
import gifts from "../photos/gifts.svg?raster&width=720";
import carols from "../photos/carols.svg?raster&width=720";

// The whole card as one visual, posed from the card's clock: the same moments as the page
// (src/timeline.ts), drawn with Pixi so it exports as a video. Every word arrives as a prop.

const SCENES = { sledding, baking, tree, snowman, gifts, carols };
type Scene = keyof typeof SCENES;

export interface FilmPhoto { id: string; scene?: string | null; image?: string | null; caption?: string | null }
interface Props {
  family: string;
  greeting: string;
  wish: string;
  style: Style;
  photos: FilmPhoto[];
  theme: Record<string, string>;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (t: number, at: number, len: number) => clamp01((t - at) / len);
const outCubic = (p: number) => 1 - (1 - p) ** 3;
const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const outBack = (p: number, s = 2.2) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;

function star(g: Graphics, x: number, y: number, r: number) {
  const pts: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.45 : r;
    pts.push(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  return g.poly(pts);
}

export const CardFilm = defineVisual<Props>({
  name: "CardFilm",
  create(p, ctx) {
    const W = ctx.width;
    const H = ctx.height;
    const u = W / 100;
    const sa = (ctx.target as { safeArea?: { top?: number; bottom?: number } } | undefined)?.safeArea ?? {};
    const C = palette(p.theme, p.style);
    const root = new Container();
    const photos = p.photos.slice(0, 6);
    const n = photos.length;

    // ── Sky, glow and (for the snow globe) the glass ──
    const sky = new Graphics();
    const bands = 48;
    for (let i = 0; i < bands; i++) sky.rect(0, (H * i) / bands, W, H / bands + 1).fill(mix(C.skyTop, C.skyBottom, i / (bands - 1)));
    const glow = new Graphics();
    for (let i = 0; i < 18; i++) glow.ellipse(W / 2, H * 0.98, W * (0.95 - i * 0.045), H * (0.42 - i * 0.02)).fill({ color: C.glow, alpha: 0.035 });
    root.addChild(sky, glow);
    if (p.style === "snow-globe") {
      const globe = new Graphics()
        .ellipse(W / 2, H * 0.47, W * 0.46, H * 0.38).stroke({ color: C.snow, alpha: 0.2, width: 0.6 * u });
      const shine = new Graphics()
        .moveTo(W / 2 + Math.cos(Math.PI * 1.08) * W * 0.42, H * 0.47 + Math.sin(Math.PI * 1.08) * W * 0.42)
        .arc(W / 2, H * 0.47, W * 0.42, Math.PI * 1.08, Math.PI * 1.32)
        .stroke({ color: C.snow, alpha: 0.18, width: 1.2 * u, cap: "round" });
      globe.addChild(shine);
      root.addChild(globe);
    }
    if (p.style === "gold-night") {
      const r = rng(31);
      const stars = new Graphics();
      for (let i = 0; i < 40; i++) stars.circle(r() * W, r() * H * 0.55, (0.15 + r() * 0.35) * u).fill({ color: C.gold, alpha: 0.35 + r() * 0.5 });
      root.addChild(stars);
    }

    // ── The world: ground, tree, photos. It pulls back for the wish. ──
    const world = new Container();
    world.pivot.set(W / 2, PULL.y * W);
    world.position.set(W / 2, PULL.y * W);
    root.addChild(world);
    const groundY = H - 22 * u;
    const ground = new Graphics().ellipse(W / 2, groundY + 24 * u, W * 0.75, 34 * u).fill(C.snow).rect(-W * 0.3, groundY + 24 * u, W * 1.6, H * 0.6).fill(C.snow).ellipse(W / 2, groundY + 30 * u, W * 0.7, 26 * u).fill({ color: C.groundShade, alpha: 0.5 });

    const treeW = 84 * u;
    const treeH = treeW * 1.2;
    const tx = W / 2 - treeW / 2;
    const ty = groundY - treeH;
    const X = (v: number) => tx + (v / 100) * treeW;
    const Y = (v: number) => ty + (v / 120) * treeH;
    const trunk = new Graphics().roundRect(X(44), Y(104), (12 / 100) * treeW, (16 / 120) * treeH, u).fill(C.trunk);
    const tiers = [
      [50, 40, 98, 108, 2, 108],
      [50, 20, 86, 72, 14, 72],
      [50, 4, 76, 42, 24, 42],
    ].map((t) => {
      const g = new Graphics()
        .poly([X(t[0]), Y(t[1]), X(t[2]), Y(t[3]), X(t[4]), Y(t[5])]).fill(C.pine)
        .poly([X(t[0]), Y(t[1]), X(t[2]), Y(t[3]), X(50), Y(t[5])]).fill({ color: C.pineDeep, alpha: 0.55 });
      g.pivot.set(X(50), Y(t[3]));
      g.position.set(X(50), Y(t[3]));
      return g;
    });
    const LIGHTS = [[38, 34], [58, 30], [66, 40], [30, 60], [48, 64], [70, 58], [80, 68], [20, 92], [40, 98], [60, 96], [84, 100], [12, 104]];
    const lights = new Graphics();
    const topStar = star(new Graphics(), 0, 0, 7 * u).fill(C.gold);
    topStar.position.set(X(50), Y(4));
    const burst = new Graphics().circle(0, 0, 9 * u).fill({ color: C.gold, alpha: 0.22 }).circle(0, 0, 9 * u).stroke({ color: C.gold, alpha: 0.9, width: 0.5 * u });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      burst.moveTo(Math.cos(a) * 4 * u, Math.sin(a) * 4 * u).lineTo(Math.cos(a) * 8 * u, Math.sin(a) * 8 * u).stroke({ color: C.gold, alpha: 0.8, width: 0.4 * u, cap: "round" });
    }
    burst.position.set(X(50), Y(4));
    world.addChild(ground, trunk, ...tiers, lights, burst, topStar);

    // ── Photos ──
    // A polaroid `w` wide, its top centre at the origin: paper, the photo (added once loaded) and its caption.
    const polaroid = (w: number, text: string) => {
      const pad = 1.6 * u;
      const imgW = w - pad * 2;
      const imgH = imgW * 1.25;
      const capH = 7 * u;
      const tall = imgH + pad + capH;
      const c = new Container();
      const shadow = new Graphics().roundRect(-w / 2 + u, 1.6 * u, w, tall, 0.6 * u).fill({ color: C.dark, alpha: 0.35 });
      shadow.filters = [new BlurFilter({ strength: 2 * u })];
      const paper = new Graphics().roundRect(-w / 2, 0, w, tall, 0.6 * u).fill(C.paper);
      const frame = new Container();
      frame.position.set(-imgW / 2, pad);
      const mask = new Graphics().rect(0, 0, imgW, imgH).fill(C.snow);
      frame.addChild(mask);
      frame.mask = mask;
      const caption = new Text({
        text,
        style: { fontFamily: "Fraunces", fontStyle: "italic", fontWeight: "500", fontSize: 3.2 * u, fill: C.ink, align: "center", wordWrap: true, wordWrapWidth: w - 2 * u, lineHeight: 3.6 * u },
      });
      caption.anchor.set(0.5, 0.5);
      caption.position.set(0, pad + imgH + capH / 2);
      if (caption.height > capH) caption.scale.set(capH / caption.height);
      c.addChild(shadow, paper, frame, caption);
      return { c, frame, imgW, imgH, tall };
    };
    const cards = photos.map((photo, i) => {
      const s = slot(i, n);
      const w = s.w * W;
      const pol = polaroid(w, photo.caption ?? "");
      const c = new Container();
      c.position.set(s.x * W, s.y * W);
      const string = new Graphics().rect(-0.18 * u, -14 * u, 0.36 * u, 15 * u).fill({ color: C.accent, alpha: 0.8 });
      const bow = new Graphics().ellipse(-1.6 * u, 0, 1.8 * u, 1.2 * u).fill(C.red).ellipse(1.6 * u, 0, 1.8 * u, 1.2 * u).fill(C.red).circle(0, 0, 0.9 * u).fill(mix(C.red, C.dark, 0.3));
      c.addChild(string, pol.c, bow);
      world.addChild(c);
      return { c, string, bow, frame: pol.frame, imgW: pol.imgW, imgH: pol.imgH, tall: pol.tall, s, at: photoAt(i, n), photo };
    });
    // The montage: every photo big, one after the other, a flash on each cut, over a darkened sky.
    const montage = new Container();
    const dim = new Graphics().rect(0, 0, W, H).fill({ color: C.dark, alpha: 0.7 });
    const flash = new Graphics().rect(0, 0, W, H).fill(C.snow);
    const shots = photos.map((photo, i) => {
      // Built at a hanging photo's size and scaled up, so its caption grows with it.
      const pol = polaroid(28 * u, photo.caption ?? "");
      pol.c.pivot.set(0, pol.tall / 2);
      pol.c.position.set(W / 2, H * 0.56);
      pol.c.rotation = ((i % 2 ? 3 : -3) * Math.PI) / 180;
      return { ...pol, m: montageAt(i, n) };
    });
    montage.addChild(dim, ...shots.map((k) => k.c), flash);

    // ── Snow, behind and in front ──
    const r = rng(7);
    const flakes = Array.from({ length: 110 }, () => ({ x: r() * W, y: r() * H, size: (0.35 + r() * 0.85) * u, speed: (8 + r() * 10) * u, drift: (r() - 0.5) * 8 * u, ph: r() * 6, front: r() < 0.3, a: 0.45 + r() * 0.5 }));
    const snowBack = new Graphics();
    const snowFront = new Graphics();
    world.addChildAt(snowBack, 1);

    // ── Words ──
    const titleTop = Math.max(9 * u, (sa.top ?? 0) + 3 * u);
    const greet = new Text({ text: p.greeting.toUpperCase(), style: { fontFamily: "Figtree", fontWeight: "700", fontSize: 3.6 * u, fill: C.accent, letterSpacing: 1 * u } });
    greet.anchor.set(0.5, 0);
    greet.position.set(W / 2, titleTop);
    const famStyle = { fontFamily: "Fraunces", fontStyle: "italic" as const, fontWeight: "600" as const, fontSize: 11.5 * u, fill: C.letter, padding: 2 * u };
    const family = new Text({ text: p.family, style: famStyle });
    family.anchor.set(0.5, 0);
    const fit = Math.min(1, (88 * u) / Math.max(1, family.width));
    family.scale.set(fit);
    family.position.set(W / 2, titleTop + 6 * u);
    const familyGlow = new DropShadowFilter({ offset: { x: 0, y: 0 }, blur: 3 * u, quality: 4, color: C.glow, alpha: 0 });
    family.filters = [familyGlow];
    const wipe = new Graphics();
    family.mask = wipe;
    const rule = new Graphics().roundRect(-15 * u, -0.25 * u, 30 * u, 0.5 * u, 0.5 * u).fill(C.accent);
    rule.position.set(W / 2, family.y + family.height + 3 * u);

    const wishBox = new Container();
    const wishText = new Text({ text: p.wish, style: { fontFamily: "Fraunces", fontStyle: "italic", fontWeight: "600", fontSize: 6.8 * u, fill: C.letter, align: "center", wordWrap: true, wordWrapWidth: 78 * u, lineHeight: 7.8 * u } });
    wishText.anchor.set(0.5);
    const bw = wishText.width + 10 * u;
    const bh = wishText.height + 5 * u;
    const wishBg = new Graphics().roundRect(-bw / 2, -bh / 2, bw, bh, 3 * u).fill({ color: mix(C.skyTop, C.dark, 0.3), alpha: 0.9 }).stroke({ color: C.accent, alpha: 0.55, width: 0.4 * u });
    const sparkle = new Graphics();
    wishBox.addChild(wishBg, wishText, sparkle);
    const wishBottom = H - Math.max(5 * u, (sa.bottom ?? 0) + 2 * u);
    wishBox.position.set(W / 2, wishBottom - bh / 2);
    // How far the world pulls back so the photos clear the wish.
    const lowest = Math.max(0, ...cards.map((k) => k.c.y + k.imgH + 12 * u));
    const room = wishBottom - bh - 3 * u;
    const pull = Math.min(PULL.scale, lowest > room ? Math.max(0.7, (room - PULL.y * W) / (lowest - PULL.y * W)) : 1);

    root.addChild(montage, snowFront, greet, family, wipe, rule, wishBox);

    return assetScene(root, async (assets) => {
      await assets.fonts(['700 36px "Figtree"', 'italic 600 64px "Fraunces"', 'italic 500 32px "Fraunces"']);
      const fill = (k: { frame: Container; imgW: number; imgH: number }, texture: Texture) => {
        const sp = new Sprite(texture);
        const scale = Math.max(k.imgW / texture.width, k.imgH / texture.height);
        sp.scale.set(scale);
        sp.position.set((k.imgW - texture.width * scale) / 2, (k.imgH - texture.height * scale) / 3);
        k.frame.addChildAt(sp, 0);
      };
      for (const [i, k] of cards.entries()) {
        const scene = (k.photo.scene ?? "tree") as Scene;
        const texture: Texture = k.photo.image
          ? await assets.texture(k.photo.image, `photos/${k.photo.id}`)
          : await rasterTexture(SCENES[scene] ?? tree);
        fill(k, texture);
        fill(shots[i], texture);
      }
      // Measure the family name again now that its font has loaded.
      const fit2 = Math.min(1, (88 * u) / Math.max(1, family.width / family.scale.x));
      family.scale.set(fit2);
      rule.position.y = family.y + family.height + 3 * u;

      return (t: number) => {
        // Snow.
        snowBack.clear();
        snowFront.clear();
        for (const f of flakes) {
          const y = (f.y + f.speed * t) % (H + 4 * u) - 2 * u;
          const x = f.x + Math.sin(t * 0.6 + f.ph) * f.drift;
          (f.front ? snowFront : snowBack).circle(x, y, f.size).fill({ color: C.snow, alpha: f.a });
        }
        glow.alpha = p.style === "fireplace" ? 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 3.1) : 1;

        // Title.
        const g = outCubic(span(t, MOMENTS.greet, 0.9));
        greet.alpha = g;
        greet.y = titleTop + (1 - g) * 4 * u;
        const reveal = inOut(span(t, MOMENTS.family, 1.6));
        const fw = family.width + 8 * u;
        wipe.clear().rect(W / 2 - fw / 2, family.y - 4 * u, fw * reveal, family.height + 8 * u).fill(C.snow);
        familyGlow.alpha = 0.7 * reveal * (0.8 + 0.2 * Math.sin(t * 2));
        rule.scale.x = outCubic(span(t, MOMENTS.tree - 0.2, 0.8));

        // Tree.
        trunk.alpha = span(t, MOMENTS.tree - 0.2, 0.3);
        tiers.forEach((tier, i) => tier.scale.set(Math.max(0.0001, outBack(span(t, MOMENTS.tree + i * 0.35, 0.7)))));
        const lit = span(t, MOMENTS.lights, 0.6);
        lights.clear();
        if (lit > 0)
          LIGHTS.forEach(([lx, ly], i) => {
            const k = lit * (0.55 + 0.45 * Math.sin(t * (4 + (i % 5)) + i));
            const col = [C.red, C.gold, C.accent][i % 3];
            lights.circle(X(lx), Y(ly), 2.4 * u).fill({ color: col, alpha: 0.18 * k }).circle(X(lx), Y(ly), 1.3 * u).fill({ color: col, alpha: k });
          });
        const st = span(t, MOMENTS.star, 1);
        topStar.scale.set(Math.max(0.0001, outBack(st)));
        topStar.rotation = (1 - outCubic(st)) * -Math.PI / 2 + Math.sin(t * 1.5) * 0.04 * st;
        const b = span(t, MOMENTS.star + 0.2, 1.6);
        burst.alpha = b > 0 && b < 1 ? (b < 0.25 ? b / 0.25 : 1 - (b - 0.25) / 0.75) * 0.8 : 0;
        burst.scale.set(0.2 + b * 2.8);

        // Each photo pops up big in the middle, flies to the tree and swings on its string.
        const life = HERO.hold + HERO.fly;
        cards.forEach((k, i) => {
          const e = t - k.at;
          if (e <= 0) { k.c.visible = false; return; }
          k.c.visible = true;
          const hung = e >= life;
          k.string.visible = k.bow.visible = hung;
          if (!hung) {
            if (world.children[world.children.length - 1] !== k.c) world.setChildIndex(k.c, world.children.length - 1);
            const big = (STAGE.w * W) / (k.s.w * W);
            const pop = outBack(span(e, 0, 0.3), 2.6);
            const fly = inOut(span(e, HERO.hold, HERO.fly));
            const scale = big * (0.35 + 0.65 * pop) * (1 - fly) + fly;
            const fromY = STAGE.y * W - (k.tall * big) / 2;
            k.c.scale.set(scale);
            k.c.x = W / 2 + (k.s.x * W - W / 2) * fly;
            k.c.y = fromY + (k.s.y * W - fromY) * fly;
            k.c.alpha = clamp01(e / 0.12);
            k.c.rotation = ((-14 * (1 - pop) - 3 * (1 - fly) + k.s.tilt * fly) * Math.PI) / 180;
            return;
          }
          const h = e - life;
          k.c.scale.set(1 + 0.12 * Math.max(0, 1 - h / 0.4) * Math.cos(h * 14));
          k.c.position.set(k.s.x * W, k.s.y * W);
          k.c.alpha = 1;
          const settle = clamp01(h / 1.4);
          k.c.rotation = ((k.s.tilt * (1 - 0.4 * settle) + Math.sin((t + i * 0.7) * 1.9) * 3 * settle) * Math.PI) / 180;
        });

        // The montage.
        const mv = span(t, MOMENTS.montage, shots.length ? shots[shots.length - 1].m.at + shots[shots.length - 1].m.len - MOMENTS.montage : 0);
        montage.visible = mv > 0 && mv < 1;
        if (montage.visible) {
          dim.alpha = Math.min(1, mv / 0.08, (1 - mv) / 0.08);
          let cut = -1;
          shots.forEach((k, i) => {
            const e = t - k.m.at;
            const on = e >= 0 && e < k.m.len;
            k.c.visible = on;
            if (on) { cut = i; const z = outCubic(span(e, 0, k.m.len * 0.14)); k.c.scale.set(2.6 * (1.3 - 0.3 * z - 0.07 * (e / k.m.len))); k.c.alpha = z; }
          });
          flash.alpha = cut >= 0 ? 0.75 * Math.max(0, 1 - (t - shots[cut].m.at) / 0.28) : 0;
        }

        // The pull back and the wish.
        const back = inOut(span(t, MOMENTS.wish - 0.6, 1.4));
        world.scale.set(1 - (1 - pull) * back);
        const wv = outCubic(span(t, MOMENTS.wish, 1.2));
        wishBox.alpha = wv;
        wishBox.y = wishBottom - bh / 2 + (1 - wv) * 4 * u;
        sparkle.clear();
        if (wv > 0) {
          const sr = rng(5);
          for (let i = 0; i < 9; i++) {
            const sx = (sr() - 0.5) * (bw + 6 * u);
            const sy = (sr() - 0.5) * (bh + 6 * u);
            const k = wv * Math.max(0, Math.sin(t * (2 + sr() * 3) + sr() * 6));
            star(sparkle, sx, sy, (0.8 + sr()) * u * k).fill({ color: C.gold, alpha: k });
          }
        }
      };
    });
  },
});
