import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { keyTones, kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, printed, reading, scene, toneAt } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const flag = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 9.25;
const MIN = 7;
const MAX = 17;
const AT = Number(flag("at") ?? START);
// The shadow map of the two scales, live: 5 cm to a cell.
const LIVE = 1280;
const TITLE = "The Great Samrat Yantra";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const tone = toneAt(S, AT, { size: 4096 });
const t2 = performance.now();
// --check reads the dial off the finished tone at a run of hours and compares it with the hour the sun was set to.
if (process.argv.includes("--check")) {
  for (const h of [7.25, 7.75, 8.4, 9.25, 10.2, 10.75, 11.3, 12.7, 13.4, 14.25, 15.2, 15.75, 16.4, 16.75]) {
    const off = (reading(S, toneAt(S, h, { size: 1024, dial: LIVE }), h) - h) * 60;
    if (Number.isNaN(off)) console.log(`${h.toFixed(2)} h: the stair hides that stretch of the scale`);
    else console.log(`${h.toFixed(2)} h: the shadow reads ${(h + off / 60).toFixed(3)} h, off by ${off.toFixed(2)} min, ${((off / 60) * 15 * Math.PI / 180 * 1515).toFixed(1)} cm of arc`);
  }
  process.exit();
}
const bits = printed(S, tone, { negative });

// The gnomon's shadow crosses the paving fast, so the day is lit once every ten minutes and the hours between are a mix of
// two such keys. The scales are the reading, so they are never mixed: dialAt lights them afresh for each frame.
const keys = keyTones({ start: START, min: MIN, max: MAX, step: 1 / 6, size: 1536, negative });
const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  setup: `${keys.setup}
const dialled = (v) => {
  const k = Math.floor(v / STEP + 1e-6), f = Math.max(0, v / STEP - k);
  const a = key(k), b = f > 1e-4 ? key(k + 1) : a;
  for (let i = 0; i < tone.length; i++) tone[i] = (a[i] + (b[i] - a[i]) * f) / 255;
  return D.printed(S, D.dialAt(S, tone, v, { size: ${LIVE} }), { negative: ${negative} });
};`,
  frame: "dialled(v)",
  start: START,
  min: MIN,
  max: MAX,
  duration: 60,
  label: "Solar time, as the dial reads it",
  format: "hour",
  step: 0.25,
  drag: 1,
});

const html = pageHtml({
  title: TITLE,
  theme,
  width: 980,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the great Samrat Yantra at Jaipur, new in 1734: a wall shaped as a right triangle, its sloping edge aimed at the celestial pole and a stair climbing it to a little kiosk, between two curved marble scales; the wall's shadow falls on one scale and its edge marks the hour", body: grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) }) }),
  }),
  script: flag("at") ? "" : live,
});
const name = `jantarmantar${negative ? "-dark" : ""}${flag("at") ? `-at-${AT}` : ""}.html`;
writeFileSync(join(flag("out") ?? HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, ${S.solids.length} surfaces, ${S.tris.length} triangles, scene ${(t1 - t0).toFixed(0)} ms, light ${(t2 - t1).toFixed(0)} ms`);
