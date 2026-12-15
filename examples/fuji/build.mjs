import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as I from "../../kit/intaglio.mjs";
import { engravingSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { ARCH, HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 8.5;

// One ink, the grey-green of a bank-note back, on a faintly green paper.
const INKS = `<style>
.intaglio{--intaglio-ink:#2f4438;--intaglio-paper:#ebe8d3;--intaglio-plate:#e6e3cc}
.intaglio[data-theme="dark"]{--intaglio-ink:#cfdccb}
</style>`;

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const lit = inkAt(S, START, { size: 1280, negative });
const t2 = performance.now();

// The arch: a fine rule round the sky, which springs from the far shore; the land below runs the full width.
const { cx, cy, rx, ry } = ARCH;
const archD = `M${cx - rx} ${cy}A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`;
const body = [
  `<clipPath id="fuji-arch"><path d="${archD}V${HEIGHT}H${cx - rx}Z"/></clipPath>`,
  `<g clip-path="url(#fuji-arch)">`,
  `<path class="intaglio-ink" d="${I.ink(S.sky, S.skyTone, { from: 0.08, to: 0.95, width: 0.7 })}"/>`,
  ...S.layers.map((l) => `<path class="intaglio-ink" data-layer="${l.id}" d="${lit[l.id]}"/>`),
  `<path class="intaglio-ink" d="${S.marks}"/>`,
  `</g>`,
  `<path class="intaglio-rule" stroke-width=".7" d="${archD}"/>`,
].join("");

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  ink: `{ size: 512, negative: ${negative} }`,
  quantize: 60,
  start: START,
  min: 7,
  max: 17,
  duration: 27,
  label: "Time of day",
  format: "hour",
  step: 0.25,
});

const html = pageHtml({
  title: "Mount Fuji in Spring",
  theme,
  width: 900,
  body:
    INKS +
    plateHtml({
      body: engravingSvg({
        width: WIDTH,
        height: HEIGHT,
        label: "An engraving of snow-capped Mount Fuji above a lakeside village with a pagoda, reflected in the lake and framed by cherry blossoms",
        body,
      }),
    }),
  script: live,
});
const name = negative ? "fuji-dark.html" : "fuji.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
