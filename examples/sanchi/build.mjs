import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { keyTones, kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, WIDTH, printed, scene, toneAt } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const flag = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split("=")[1];
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const START = 15.75;
const MIN = 8;
const MAX = 17.5;
const AT = Number(flag("at") ?? START);
const TITLE = "The Great Stupa at Sanchi";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const bits = printed(S, toneAt(S, AT, { size: 4096 }), { negative });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ...keyTones({ start: START, min: MIN, max: MAX, negative }),
  start: START,
  min: MIN,
  max: MAX,
  duration: 36,
  label: "Time of day",
  format: "hour",
  step: 0.25,
  drag: 1,
});

const html = pageHtml({
  title: TITLE,
  theme,
  width: 980,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the Great Stupa at Sanchi at the end of the first century BCE: the carved southern gateway, with lions for capitals and three scrolled beams, stands against the plain plastered dome inside its stone railing, Ashoka's lion pillar beside it, and monks and worshippers come across the hilltop in the afternoon sun", body: grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) }) }),
  }),
  script: flag("at") ? "" : live,
});
const name = `sanchi${negative ? "-dark" : ""}${flag("at") ? `-at-${AT}` : ""}.html`;
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, ${S.solids.length} surfaces, ${S.tris.length} triangles, scene ${(t1 - t0).toFixed(0)} ms, light ${(t2 - t1).toFixed(0)} ms`);
