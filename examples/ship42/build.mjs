import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, PHOTO, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = -35;
const TITLE = "Ship 42";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Film grain (continuous tone with grain on top) by default; --dither prints every cell as ink or paper.
const GRAIN = process.argv.includes("--dither") ? "dither" : "film";
const bits = inkAt(S, START, { size: 2048, negative, grain: GRAIN });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ size: 1024, negative: ${negative}, grain: "${GRAIN}" }`,
  start: START,
  min: -80,
  max: 80,
  duration: 36,
  label: "Bearing of the light",
  format: "degrees",
  step: 5,
});

// --overlay lays the reference photo over the plate at half strength, where the camera puts photo px.
const OVERLAY = process.argv.includes("--overlay");
const photo = OVERLAY
  ? `<image href="data:image/png;base64,${readFileSync(join(HERE, "reference.png")).toString("base64")}" x="0" y="0" width="${WIDTH}" height="${((PHOTO.h * WIDTH) / PHOTO.w).toFixed(2)}" opacity="0.5"/>`
  : "";
const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) }) + photo;
const html = pageHtml({
  title: TITLE,
  theme,
  width: 920,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the nose of the Starship upper stage Ship 42 close up under an overcast sky: black hexagonal heat-shield tiles, a strip of bare stainless steel, the forward flap folded along the hull; the light swings round the nose", body }),
  }),
  script: process.argv.includes("--still") || OVERLAY ? "" : live,
});
const name = OVERLAY ? "ship42-overlay.html" : negative ? "ship42-dark.html" : "ship42.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
