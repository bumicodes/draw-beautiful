import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 7.3;
const TITLE = "The Abbey Window";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const bits = inkAt(S, START, { size: 1400, negative });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ size: 640, negative: ${negative} }`,
  start: START,
  min: 5.4,
  max: 9.6,
  duration: 40,
  label: "Time of day",
  format: "hour",
  step: 0.15,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) });
const html = pageHtml({
  title: TITLE,
  theme,
  width: 720,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the ruined west front of an abbey, one tall pointed window open to the sky, standing in fog over a grassy meadow; as the sun comes round, the pointed patch of light the window throws walks across the grass", body }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = negative ? "abbey-dark.html" : "abbey.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
