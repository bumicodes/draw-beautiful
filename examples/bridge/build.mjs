import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, OPTICS, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 17.6;
const TITLE = "The Golden Gate in Fog";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Film grain (continuous tone with grain on top) by default; --dither prints every cell as ink or paper.
const GRAIN = process.argv.includes("--dither") ? "dither" : "film";
// Optics can be tried from the command line: --haze=4 --bloom=0.5 --soft=0 (0 turns one off).
const optics = { ...OPTICS };
for (const key of Object.keys(optics)) {
  const flag = process.argv.find((a) => a.startsWith(`--${key}=`));
  if (flag) optics[key] = Number(flag.split("=")[1]);
}
const plates = inkAt(S, START, { size: 1400, negative, grain: GRAIN, optics });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  frame: `(({ key, paint }) => ({ grain: key, paint }))(D.inkAt(S, v, { size: 640, negative: ${negative}, grain: "${GRAIN}", optics: ${JSON.stringify(optics)} }))`,
  start: START,
  min: 5.2,
  max: 18.9,
  duration: 28,
  label: "Time of day",
  format: "hour",
  step: 0.25,
});

// Two plates: the key in the theme's ink and the bridge in International Orange. On paper the orange goes down first
// and the key prints its shading over it; the dark plate inks the light, so there the orange goes on top.
const key = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(plates.key, S.G.w, S.G.h) });
const paint = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(plates.paint, S.G.w, S.G.h), id: "bridge-paint", ink: "bridge-paint", layer: "paint" });
const ORANGE = negative ? "#e0704c" : "#c0402c";
const body = `<style>.bridge-paint{fill:${ORANGE}}</style>${negative ? key + paint : paint + key}`;
const html = pageHtml({
  title: TITLE,
  theme,
  width: 920,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A two-colour mezzotint of the Golden Gate Bridge seen from the Marin headlands, its deck running into a bank of sea fog while the orange towers stand clear above it; the light moves with the sun from morning to evening", body }),
  }),
  script: process.argv.includes("--still") ? "" : live,
});
const name = negative ? "bridge-dark.html" : "bridge.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
