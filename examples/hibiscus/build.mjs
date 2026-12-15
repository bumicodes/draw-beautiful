import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as I from "../../kit/intaglio.mjs";
import { engravingSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = -38;


const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const lit = inkAt(S, START, { size: 1024, negative });
const t2 = performance.now();

const body = [
  `<path class="intaglio-ink" d="${I.ink(S.sky, S.skyTone, { from: 0.05, to: 0.9, width: 0.85 })}"/>`,
  ...S.layers.map((l) => `<path class="${l.cls ?? "intaglio-ink"}" data-layer="${l.id}" d="${lit[l.id]}"/>`),
  `<path class="intaglio-ink" d="${S.marks.green}"/>`,
  `<path class="intaglio-ink-2" d="${S.marks.red}"/>`,
].join("");

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  ink: `{ size: 448, negative: ${negative} }`,
  start: START,
  min: -70,
  max: 70,
  duration: 22,
  label: "Bearing of the light",
  format: "degrees",
  step: 5,
});

const html = pageHtml({
  title: "Hibiscus",
  theme,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: "Hibiscus rosa-sinensis" }, label: "An engraved hibiscus flower with its staminal column, stem and two leaves", body }),
  }),
  script: live,
});
const name = negative ? "hibiscus-dark.html" : "hibiscus.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
