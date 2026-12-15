import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as I from "../../kit/intaglio.mjs";
import { engravingSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkStatic, inkTide, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 0.5;

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const still = inkStatic(S, { negative });
const wet = inkTide(S, START, { negative });
const t2 = performance.now();

const cls = Object.fromEntries(S.layers.map((l) => [l.id, l.cls]));
const order = ["sky", "disc", "birds", "sun", "sea", "wave", "wave-fine", "wet", "swash", "foam", "sand", "sand-x", ...S.layers.map((l) => l.id).filter((id) => !/^(wet|swash|sand|sand-x)$/.test(id)), "marks"];
still.sun = I.ink({ lines: [[Array.from({ length: 121 }, (_, i) => ({ x: S.sun[0] + 10 * Math.cos((i / 120) * 2 * Math.PI), y: S.sun[1] + 10 * Math.sin((i / 120) * 2 * Math.PI), sp: 3 }))]] }, () => (negative ? 0.5 : 0.7), { from: 0, to: 1, width: 0.7 });
const body = order
  .map((id) => {
    const d = still[id] ?? wet[id];
    const c = /^(sky|disc|sun|sea|wave|wave-fine|foam)$/.test(id) ? "intaglio-ink-2" : cls[id] ?? "intaglio-ink";
    return `<path class="${c}"${id in wet ? ` data-layer="${id}"` : ""} d="${d}"/>`;
  })
  .join("");

// Sepia for the sand and shells, teal for the water.
const inks = `<style>.intaglio{--intaglio-ink:#3b2b1d;--intaglio-ink-2:#13716d}.intaglio[data-theme="dark"]{--intaglio-ink:#e9d8b6;--intaglio-ink-2:#6fcabf}</style>`;

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  sceneArgs: "{ ss: 2, live: true }",
  frame: `D.inkTide(S, v, { negative: ${negative} })`,
  start: START,
  min: 0,
  max: 1,
  duration: 10,
  mode: "around",
  label: "Wave",
  format: "percent",
  step: 0.02,
});

const html = pageHtml({
  title: "The Tideline",
  theme,
  width: 880,
  body:
    inks +
    plateHtml({
      body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: "The tideline" }, label: "An engraved beach: shells on rippled sand, and wave after wave rolling in from a teal sea, breaking and running up the wet sand under a low sun", body }),
    }),
  script: live,
});
const name = negative ? "beach-dark.html" : "beach.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
