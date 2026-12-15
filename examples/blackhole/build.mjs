import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const at = process.argv.indexOf("--time");
const START = at > 0 ? Number(process.argv[at + 1]) : 40;
const TITLE = "The Black Hole";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const bits = inkAt(S, START, { negative });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ negative: ${negative} }`,
  start: START,
  min: 0,
  max: 480,
  duration: 120,
  mode: "loop",
  label: "Time",
  format: `(v) => Math.round(v) + " M"`,
  step: 8,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.w, S.h) });
const html = pageHtml({
  title: TITLE,
  theme,
  width: 880,
  body: plateHtml({
    body: engravingSvg({
      width: WIDTH,
      height: HEIGHT,
      frame: { title: TITLE },
      label: "A mezzotint of a black hole: a black shadow ringed by thin light, its accretion disk crossing in front and bent by gravity over the top and under, brighter on the side that turns toward us, in a field of lensed stars",
      body,
    }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = at > 0 ? `blackhole-${START}${negative ? "-dark" : ""}.html` : negative ? "blackhole-dark.html" : "blackhole.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
