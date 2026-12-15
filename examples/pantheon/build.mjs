import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
// --hour h renders another solar time, for checking the light.
const hourAt = process.argv.indexOf("--hour");
const START = hourAt > 0 ? Number(process.argv[hourAt + 1]) : 10;
const TITLE = "The Oculus of the Pantheon";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Film grain (continuous tone with grain on top) by default; --dither prints every cell as ink or paper.
const GRAIN = process.argv.includes("--dither") ? "dither" : "film";
const bits = inkAt(S, START, { size: 1600, negative, grain: GRAIN });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ size: 640, samples: 20, negative: ${negative}, grain: "${GRAIN}" }`,
  start: START,
  min: 7.5,
  max: 16.5,
  duration: 44,
  label: "Time of day",
  format: "hour",
  step: 0.25,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) });
const html = pageHtml({
  title: TITLE,
  theme,
  width: 720,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the rotunda of the Pantheon seen from the floor: the coffered dome rises into the dark round the bright oculus, and a beam of sunlight falls through the haze onto the coffers and walls, its disc crossing the dome as the sun moves through the day", body }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = negative ? "pantheon-dark.html" : "pantheon.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
