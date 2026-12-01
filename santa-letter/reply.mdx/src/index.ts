import "@fontsource/fraunces/500-italic.css";
import "@fontsource/fraunces/700-italic.css";
import "@fontsource/fraunces/800-italic.css";
import "@fontsource/figtree/700.css";
import "@fontsource/figtree/900.css";
import "@fontsource/fredoka/600.css";
import { loadFaces } from "@vixi/helpers";
import { vxFamily, type VxModule } from "@vixi/vx";

export { Night, Letter, Finale, letterPlan } from "./film";

export function createCut(id: string, doc: VxModule) {
  return vxFamily({
    id,
    doc,
    themes: [{ id: "night", name: "Snowy night", intent: "A snowy night over a little village, a letter on festive paper, a gold Nice List stamp." }],
    load: () =>
      loadFaces([
        'italic 500 40px "Fraunces"',
        'italic 700 40px "Fraunces"',
        'italic 800 40px "Fraunces"',
        '700 32px "Figtree"',
        '900 32px "Figtree"',
        '600 32px "Fredoka"',
      ]),
  });
}
