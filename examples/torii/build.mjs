import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, OPTICS, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 5.55;
const TITLE = "The Torii at Dawn";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Optics can be tried from the command line: --haze=3 --streak=6 --bloom=0.6 (viewBox px; 0 turns one off).
const optics = { ...OPTICS };
for (const key of Object.keys(optics)) {
  const flag = process.argv.find((a) => a.startsWith(`--${key}=`));
  if (flag) optics[key] = Number(flag.split("=")[1]);
}
const OUT = process.argv.find((a) => a.startsWith("--out="))?.split("=")[1];
const bits = inkAt(S, START, { size: 1400, negative, optics });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ size: 640, negative: ${negative}, optics: ${JSON.stringify(optics)} }`,
  start: START,
  min: 4.7,
  max: 6.4,
  duration: 19,
  label: "Time of day",
  format: "hour",
  step: 0.1,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.W, S.H) });
const html = pageHtml({
  title: TITLE,
  theme,
  width: 920,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of a vermilion torii standing in a still bay at dawn, mist on the water, its reflection fading into the haze below it; the sun rises behind misty ridges", body }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = OUT ?? (negative ? "torii-dark.html" : "torii.html");
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
