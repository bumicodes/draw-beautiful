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
const START = 15.25;
const MIN = 6.5;
const MAX = 17.5;
const AT = Number(flag("at") ?? START);
const TITLE = "The Great Temple at Thanjavur";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
const bits = printed(S, toneAt(S, AT, { size: 4096 }), { negative });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ...keyTones({ start: START, min: MIN, max: MAX, size: 2048, negative }),
  start: START,
  min: MIN,
  max: MAX,
  duration: 36,
  label: "Time of day",
  format: "hour",
  step: 0.25,
  drag: -1,
});

const html = pageHtml({
  title: TITLE,
  theme,
  width: 820,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the Brihadeeswara temple at Thanjavur as it was finished in 1010: a granite pyramid of thirteen tiers over a two-storeyed wall, crowned by an eight-sided dome and a gilt finial, its halls running off to the right and pilgrims and an elephant small in the paved court below", body: grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.G.w, S.G.h) }) }),
  }),
  script: flag("at") ? "" : live,
});
const name = `brihadeeswara${negative ? "-dark" : ""}${flag("at") ? `-at-${AT}` : ""}.html`;
writeFileSync(join(flag("out") ?? HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, ${S.solids.length} surfaces, ${S.tris.length} triangles, ${S.top.toFixed(1)} m high, scene ${(t1 - t0).toFixed(0)} ms, light ${(t2 - t1).toFixed(0)} ms`);
