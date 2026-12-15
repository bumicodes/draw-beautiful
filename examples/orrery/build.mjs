import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as I from "../../kit/intaglio.mjs";
import { engravingSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, NOW, WIDTH, frameAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const f = frameAt(S, NOW, { size: 1024, negative });
const t2 = performance.now();

const statics = S.layers.map((l) => `<path class="intaglio-ink" data-layer="${l.id}" d="${f[l.id]}"/>`).join("");
const body = [
  `<mask id="orrery-sky" maskUnits="userSpaceOnUse" x="0" y="0" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="#fff"/><path data-layer="knock" d="${f.knock}" fill="#000" stroke="#000" stroke-width="16" stroke-linejoin="round"/></mask>`,
  `<path class="intaglio-ink" mask="url(#orrery-sky)" d="${I.ink(S.sky, S.skyTone, { from: 0.05, to: 0.9, width: 0.9 })}"/>`,
  statics,
  `<path class="intaglio-ink" d="${S.marks}"/>`,
  `<path class="intaglio-ground" data-layer="knock" d="${f.knock}"/>`,
  `<path class="intaglio-ink" data-layer="moving" d="${f.moving}"/>`,
].join("");

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  frame: `D.frameAt(S, v, { size: 560, negative: ${negative} })`,
  start: NOW,
  min: NOW,
  max: NOW + 4,
  duration: 120,
  mode: "loop",
  label: "Date",
  format: `(v) => new Date(Date.UTC(2000, 0, 1, 12) + v * 365.25 * 864e5).toLocaleDateString("en", { month: "short", year: "numeric" })`,
  step: 7 / 365.25,
});

const html = pageHtml({
  title: "The Orrery",
  theme,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: "The orrery" }, label: "An engraved brass orrery: Mercury, Venus, Earth with its Moon, and Mars on arms round a central sun, each lit on the side that faces it", body }),
  }),
  script: live,
});
const name = negative ? "orrery-dark.html" : "orrery.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, frame ${(t2 - t1).toFixed(0)} ms`);
