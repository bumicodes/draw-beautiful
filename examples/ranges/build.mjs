import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { levelsPng, engravingSvg, grainSvg, pageHtml, plateHtml } from "../../kit/plate.mjs";
import { kitPath, liveScript } from "../../scripts/live.mjs";
import { HEIGHT, OPTICS, WIDTH, inkAt, scene } from "./scene.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--dark") ? "dark" : "light";
const negative = theme === "dark";
const AT = process.argv.find((a) => a.startsWith("--at="))?.split("=")[1];
const START = AT ? Number(AT) : 0.3;
const TITLE = "Ranges into Distance";

const t0 = performance.now();
const S = scene();
const t1 = performance.now();
// Optics can be tried from the command line: --soft=2.5 --bloom=0.3 --grain=0.55 (0 turns one off).
const optics = { ...OPTICS };
for (const key of Object.keys(optics)) {
  const flag = process.argv.find((a) => a.startsWith(`--${key}=`));
  if (flag) optics[key] = Number(flag.split("=")[1]);
}
const bits = inkAt(S, START, { size: 1400, negative, optics });
const t2 = performance.now();

const live = liveScript({
  kit: kitPath(HERE),
  scene: join(HERE, "scene.mjs"),
  grain: true,
  ink: `{ size: 640, negative: ${negative}, optics: ${JSON.stringify(optics)} }`,
  start: START,
  min: 0,
  max: 1,
  duration: 28,
  label: "Evening",
  format: "percent",
  step: 0.03,
});

const body = grainSvg({ width: WIDTH, height: HEIGHT, href: levelsPng(bits, S.W, S.H) });
const html = pageHtml({
  title: TITLE,
  theme,
  body: plateHtml({
    body: engravingSvg({ width: WIDTH, height: HEIGHT, frame: { title: TITLE }, label: "A mezzotint of the Alps, range behind range with fog in the valleys between them, the snowy summits catching the last of the evening sun", body }),
  }),
  script: AT || process.argv.includes("--still") ? "" : live,
});
const name = AT ? `ranges-at-${AT}.html` : negative ? "ranges-dark.html" : "ranges.html";
writeFileSync(join(HERE, name), html);
console.log(`${name}: ${(html.length / 1024).toFixed(0)} KB, scene ${(t1 - t0).toFixed(0)} ms, ink ${(t2 - t1).toFixed(0)} ms`);
