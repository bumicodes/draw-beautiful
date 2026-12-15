import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 0.35;
const TITLE = "The Whale Shark";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Film grain (continuous tone with grain on top) by default; --dither prints every cell as ink or paper.
const GRAIN = process.argv.includes("--dither") ? "dither" : "film";
const bits = inkAt(S, START, { negative, grain: GRAIN });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ negative: ${negative}, grain: "${GRAIN}" }`,
  start: START,
  min: 0,
  max: 1,
  duration: 28,
  label: "Drift of the light",
  format: "percent",
  step: 0.04,
});

const OVERLAY = process.argv.includes("--overlay");
// --bare drops the engraved frame and title: the picture alone, for sharing.
const BARE = process.argv.includes("--bare");
// --overlay lays the reference photo over the plate at half strength, where the camera puts photo px.
const k = WIDTH / 511;
const photo = OVERLAY
  ? `<image href="data:image/png;base64,${readFileSync(join(HERE, "reference.png")).toString("base64")}" x="0" y="${(HEIGHT * (380 / 720) - 380 * k).toFixed(2)}" width="${WIDTH}" height="${(720 * k).toFixed(2)}" opacity="0.5"/>`
  : "";
const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) }) + photo;
const html = pageHtml({
  title: TITLE,
  theme,
  width: 920,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: BARE ? undefined : { title: TITLE }, label: "A mezzotint of a whale shark seen from above in dark water, its pale spots catching the sunlight that drifts over its back in caustics", body }),
  }),
  script: process.argv.includes("--still") || OVERLAY || BARE ? "" : live,
});
const name = BARE ? "whaleshark-bare.html" : OVERLAY ? "whaleshark-overlay.html" : negative ? "whaleshark-dark.html" : "whaleshark.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
