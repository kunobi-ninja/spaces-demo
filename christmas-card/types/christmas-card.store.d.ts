/** The `christmas-card` LiveStore's data (version 3), as `useStore('christmas-card')` returns it. */
export interface ChristmasCardStore {
  family: string | null;
  greeting: string | null;
  mood: "bells" | "cozy" | "quiet" | null;
  photos: Array<{ id: string; caption: string | null; image: string | null; scene: "sledding" | "baking" | "tree" | "snowman" | "gifts" | "carols" | null }>;
  style: "snow-globe" | "fireplace" | "gold-night" | null;
  wish: string | null;
}
