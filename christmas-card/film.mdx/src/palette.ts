// The film's colours: the same --xmas-* palette as the page (src/styles.ts), mixed from theme tokens.
// A video is drawn in a worker with no page theme, so the tokens come from data/theme.json.

export type Style = "snow-globe" | "fireplace" | "gold-night";

function hsl(triplet: string): number {
  const [h, s, l] = triplet.trim().split(/[\s,]+/).map((v) => parseFloat(v));
  const S = s / 100, L = l / 100;
  const a = S * Math.min(L, 1 - L);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (L - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  };
  return (f(0) << 16) | (f(8) << 8) | f(4);
}

/** `a` mixed with `b`: `k` = 0 is all `a`, 1 is all `b`. */
export function mix(a: number, b: number, k: number) {
  const c = (x: number, sh: number) => (x >> sh) & 255;
  const m = (sh: number) => Math.round(c(a, sh) + (c(b, sh) - c(a, sh)) * k) << sh;
  return m(16) | m(8) | m(0);
}

export function palette(theme: Record<string, string>, style: Style) {
  const light = hsl(theme.background);
  const dark = hsl(theme.foreground);
  const red = hsl(theme.destructive);
  const green = hsl(theme.success);
  const gold = hsl(theme.warning);
  const blue = hsl(theme.info);
  const snow = light;
  const look = {
    "snow-globe": { skyTop: mix(dark, blue, 0.2), skyBottom: mix(dark, blue, 0.48), glow: blue, letter: snow, accent: mix(blue, snow, 0.6) },
    fireplace: { skyTop: mix(dark, red, 0.18), skyBottom: mix(dark, red, 0.5), glow: gold, letter: mix(snow, gold, 0.2), accent: gold },
    "gold-night": { skyTop: mix(dark, blue, 0.06), skyBottom: mix(dark, gold, 0.22), glow: gold, letter: gold, accent: gold },
  }[style];
  return {
    ...look,
    light, dark, red, green, gold, blue, snow,
    pine: mix(green, dark, 0.42),
    pineDeep: mix(green, dark, 0.68),
    trunk: mix(red, dark, 0.7),
    paper: mix(light, gold, 0.06),
    ink: mix(dark, blue, 0.1),
    groundShade: mix(snow, blue, 0.2),
  };
}
export type Palette = ReturnType<typeof palette>;
