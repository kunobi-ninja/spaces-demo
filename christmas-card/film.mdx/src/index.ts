import "@fontsource/fraunces/600-italic.css";
import "@fontsource/fraunces/500-italic.css";
import "@fontsource/figtree/700.css";
import { loadFaces } from "@vixi/helpers";
import { vxFamily, type VxModule } from "@vixi/vx";

export { CardFilm } from "./film";
export { carol } from "./carol";

export function createCut(id: string, doc: VxModule) {
  return vxFamily({
    id,
    doc,
    themes: [{ id: "card", name: "Christmas card", intent: "A night-sky Christmas card: snowfall, a tree that grows, family photos hanging as polaroids, gold lettering." }],
    load: () => loadFaces(['italic 600 64px "Fraunces"', 'italic 500 32px "Fraunces"', '700 32px "Figtree"']),
  });
}
