import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, printed, scene, toneAt } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 9.25;
const MIN = 7.25;
const MAX = 16.75;
const TITLE = "Hampi in Its Glory";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const bits = printed(S, toneAt(S, START, { size: 4096 }), { negative });
const t2 = performance.now();

// Lighting the whole street takes the best part of a second, so the worker lights it once per quarter hour, keeps each
// as a key and prints the hours between as a mix of their two keys. It lights the rest of the day between frames,
// nearest the opening hour first, so after half a minute every hour answers at once. The grain never moves.
const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  setup: `
const STEP = 0.25, keys = new Map();
const key = (k) => {
  if (!keys.has(k)) keys.set(k, Uint8Array.from(D.toneAt(S, k * STEP, { size: 3072 }), (x) => Math.round(255 * Math.min(1, x))));
  return keys.get(k);
};
const tone = new Float32Array(S.G.w * S.G.h);
const mixed = (v) => {
  const k = Math.floor(v / STEP), f = v / STEP - k;
  const a = key(k), b = f ? key(k + 1) : a;
  for (let i = 0; i < tone.length; i++) tone[i] = (a[i] + (b[i] - a[i]) * f) / 255;
  return D.printed(S, tone, { negative: ${negative} });
};
const day = [];
for (let k = Math.floor(${MIN} / STEP); k <= Math.ceil(${MAX} / STEP); k++) day.push(k);
day.sort((a, b) => Math.abs(a - ${START} / STEP) - Math.abs(b - ${START} / STEP));
const relight = () => { const k = day.find((k) => !keys.has(k)); if (k !== undefined) { key(k); setTimeout(relight, 60); } };
setTimeout(relight, 0);`,
  frame: "mixed(v)",
  start: START,
  min: MIN,
  max: MAX,
  duration: 38,
  label: "Time of day",
  format: "hour",
  step: 0.25,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) });
const html = pageHtml({
  title: TITLE,
  theme,
  width: 980,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the Virupaksha temple's great tower seen up the bazaar of Hampi about 1520: arcaded houses on both sides, a temple car hauled on ropes, an elephant, stalls and a crowd; the light moves with the sun", body }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = negative ? "hampi-dark.html" : "hampi.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, ${S.solids.length} surfaces, ${S.tris.length} triangles, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
