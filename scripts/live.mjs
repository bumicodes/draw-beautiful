import { readFileSync } from "node:fs";
import { join } from "node:path";
import { wrap } from "./inline.mjs";

export const kitPath = (here) => join(here, "../../kit/intaglio.mjs");

/**
 * For a grain scene too slow to light every frame: `setup` and `frame` for `liveScript`. The worker lights the plate once per
 * `step`, keeps each as a key and prints the values between as a mix of two keys. It fills in the rest between frames, nearest
 * `start` first. The scene must export `toneAt(S, v, { size })` and `printed(S, tone, { negative })`. The grain never moves.
 */
export const keyTones = ({ start, min, max, step = 0.25, size = 3072, negative = false }) => ({
  setup: `
const STEP = ${step}, keys = new Map();
const key = (k) => {
  if (!keys.has(k)) keys.set(k, Uint8Array.from(D.toneAt(S, k * STEP, { size: ${size} }), (x) => Math.round(255 * Math.min(1, Math.max(0, x)))));
  return keys.get(k);
};
const tone = new Float32Array(S.G.w * S.G.h);
const mixed = (v) => {
  const k = Math.floor(v / STEP), f = v / STEP - k;
  const a = key(k), b = f ? key(k + 1) : a;
  for (let i = 0; i < tone.length; i++) tone[i] = (a[i] + (b[i] - a[i]) * f) / 255;
  return D.printed(S, tone, { negative: ${negative} });
};
const rest = [];
for (let k = Math.floor(${min} / STEP); k <= Math.ceil(${max} / STEP); k++) rest.push(k);
rest.sort((a, b) => Math.abs(a - ${start} / STEP) - Math.abs(b - ${start} / STEP));
const relight = () => { const k = rest.find((k) => !keys.has(k)); if (k !== undefined) { key(k); setTimeout(relight, 60); } };
setTimeout(relight, 0);`,
  frame: "mixed(v)",
});

const FORMATS = {
  hour: `(v) => { const m = Math.round(v * 12) * 5; return Math.floor(m / 60) % 24 + ":" + String(m % 60).padStart(2, "0"); }`,
  degrees: `(v) => Math.round(v) + "°"`,
  percent: `(v, min, max) => Math.round((100 * (v - min)) / (max - min)) + "%"`,
};

/**
 * The live part of a plate driven by one value: a script for `pageHtml`. It puts a control bar under the sheet (play
 * or pause, a slider, the value, the speed) and draws in a worker, so the page never freezes.
 *
 * The plate:
 *   kit, scene     paths of intaglio.mjs and the scene module, seen by the worker as `I` and `D`.
 *   grain          true for a mezzotint: mezzotint.mjs is inlined as `M`, and a frame is ink levels, not paths.
 *   sceneArgs      the argument of `D.scene(...)`, as JS.
 *   ink            the third argument of `D.inkAt(S, v, ...)`, as JS.
 *   frame          JS for one frame, when it isn't `D.inkAt(S, v, ink)`. It sees `S` and `v` and may be async.
 *                  Lines: { [data-layer]: d }. Grain: levels for the layer "grain", or { [data-layer]: levels }.
 *   setup          JS run once after the scene is built (caches, helpers for `frame`).
 *   quantize       snap to this many steps and keep every frame drawn, for scenes rebuilt per frame. Lines only.
 * The motion:
 *   start, min, max
 *   duration       seconds from min to max at 1x.
 *   mode           "sweep" (there and back, slowing at the ends), "loop" (cuts from max to min) or "around" (max is
 *                  min again: an angle, a day). Playing always carries on from the value on show.
 *   autoplay       false to wait for the play button. Reduced motion always waits.
 * The controls:
 *   label          what the value is, for the scrubber's name ("Time of day").
 *   format         "hour", "degrees", "percent" or a JS function (v, min, max) => text.
 *   step           an arrow key's step.
 *   drag           1 if dragging the plate right raises the value, -1 if it lowers it (a sun that moves leftward).
 */
export const liveScript = ({
  kit,
  scene,
  grain = false,
  sceneArgs = grain ? "" : "{ ss: 2 }",
  ink = "{}",
  frame = `D.inkAt(S, v, ${ink})`,
  setup = "",
  quantize = 0,
  start,
  min,
  max,
  duration = 24,
  mode = "sweep",
  autoplay = true,
  label = "Time",
  format = "percent",
  step = (max - min) / 40,
  drag = 1,
}) => {
  if (!["sweep", "loop", "around"].includes(mode)) throw new Error(`liveScript: mode "${mode}" is not sweep, loop or around`);
  if (![start, min, max, duration, step].every(Number.isFinite) || !(max > min) || !(duration > 0)) throw new Error("liveScript: start, min, max, duration and step must be numbers, with max > min");
  if (grain && quantize) throw new Error("liveScript: quantize keeps line frames only; cache tones in `setup` for a grain plate");
  const worker = `
${wrap(kit, "I")}
${grain ? wrap(join(kit, "../mezzotint.mjs"), "M") : ""}
${/^import \* as K from/m.test(readFileSync(scene, "utf8")) ? wrap(join(kit, "../scenery.mjs"), "K") : ""}
${wrap(scene, "D")}
const S = D.scene(${sceneArgs});
${setup}
const draw = async (v) => (${frame});
${
  grain
    ? `const W = S.G?.w ?? S.W ?? S.w, H = S.G?.h ?? S.H ?? S.h;
const canvas = new OffscreenCanvas(W, H);
const ctx = canvas.getContext("2d");
const answer = async (v) => {
  const out = await draw(v);
  const images = {};
  for (const [layer, levels] of Object.entries(ArrayBuffer.isView(out) ? { grain: out } : out)) {
    ctx.putImageData(new ImageData(M.rgba(levels), W, H), 0, 0);
    images[layer] = await canvas.convertToBlob({ type: "image/png" });
  }
  return { v, images };
};`
    : quantize
      ? `const MIN = ${min}, SPAN = ${max - min}, Q = ${quantize}, cache = new Map();
const keep = async (k) => { if (!cache.has(k)) cache.set(k, await draw(MIN + (k / Q) * SPAN)); return cache.get(k); };
let near = Math.round(((${start} - MIN) / SPAN) * Q);
// Between requests, draw the missing frames nearest the last one asked for, so the plate soon plays from memory.
const prefetch = async () => {
  for (let d = 0; d <= Q; d++) for (const k of [near + d, near - d]) if (k >= 0 && k <= Q && !cache.has(k)) { await keep(k); setTimeout(prefetch, 0); return; }
};
const answer = async (v) => { near = Math.round(((v - MIN) / SPAN) * Q); return { v, paths: await keep(near) }; };
setTimeout(prefetch, 0);`
      : `const answer = async (v) => ({ v, paths: await draw(v) });`
}
onmessage = async ({ data: { v } }) => {
  try { postMessage(await answer(v)); } catch (e) { postMessage({ v, error: String((e && e.stack) || e) }); }
};
postMessage({ ready: true });
`;
  return `
const MIN = ${min}, MAX = ${max}, SPAN = MAX - MIN, MID = (MIN + MAX) / 2, DURATION = ${duration}, MODE = "${mode}", STEP = ${step}, DRAG = ${drag}, EPS = SPAN / 1500;
const format = ${FORMATS[format] ?? format};
const svg = document.querySelector(".intaglio-svg");
const layers = {};
for (const el of svg.querySelectorAll("[data-layer]")) (layers[el.dataset.layer] ??= []).push(el);

// The bar is made here rather than in the page, so a plate whose script never runs shows no dead controls.
const bar = document.createElement("div");
bar.className = "intaglio-controls";
bar.setAttribute("role", "group");
bar.setAttribute("aria-label", "Animation");
bar.innerHTML = '<button type="button" class="intaglio-play"><svg viewBox="0 0 20 20" aria-hidden="true"><path class="is-play" d="M6.5 3.5v13l10-6.5z"/><path class="is-pause" d="M4.8 3.5h3.6v13H4.8zM11.6 3.5h3.6v13h-3.6z"/></svg></button><div class="intaglio-slider"><input type="range" min="0" max="1" step="any"><p role="status"></p></div><output></output><button type="button" class="intaglio-speed"></button>';
(svg.closest(".intaglio-figure") ?? svg).after(bar);
const [playButton, speedButton] = bar.querySelectorAll("button");
const slider = bar.querySelector("input");
const readout = bar.querySelector("output");
const status = bar.querySelector("p");
slider.setAttribute("aria-label", ${JSON.stringify(label)});

const clamp = (v) => Math.min(MAX, Math.max(MIN, v));
const fold = (v) => (MODE === "around" ? MIN + ((((v - MIN) % SPAN) + SPAN) % SPAN) : clamp(v));
const gap = (a, b) => (MODE === "around" ? a - b - SPAN * Math.round((a - b) / SPAN) : a - b);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const SPEEDS = [1, 2, 4, 0.5];

// target is where the controls point, shown eases after it, drawn is what the plate holds.
let target = ${start}, shown = ${start}, drawn = ${start};
let playing = ${autoplay} && !reduced.matches, holding = false, speed = 1, heading = 1;
let ready = false, failed = false, asked = 0, visible = true, raf = 0, last = 0, cost = 0;

const say = (text) => { if (status.textContent !== text) status.textContent = text; };
const paint = () => {
  const f = (target - MIN) / SPAN;
  const text = format(target, MIN, MAX);
  slider.value = f;
  bar.style.setProperty("--at", f);
  slider.setAttribute("aria-valuetext", text);
  readout.textContent = text;
  bar.dataset.playing = playing;
  playButton.setAttribute("aria-label", playing ? "Pause" : "Play");
  speedButton.textContent = (speed === 0.5 ? "½" : speed) + "×";
  speedButton.setAttribute("aria-label", "Speed " + speed + " times");
};

// The readout is as wide as its widest value, so the scale beside it never shifts while it plays.
const fit = () => {
  readout.style.minWidth = "";
  let widest = 0;
  for (let i = 0; i <= 60; i++) {
    readout.textContent = format(MIN + (SPAN * i) / 60, MIN, MAX);
    widest = Math.max(widest, readout.offsetWidth);
  }
  readout.style.minWidth = widest + "px";
  paint();
};
document.fonts?.ready.then(fit);
new ResizeObserver(fit).observe(bar);

const advance = (dt) => {
  const move = (dt * speed) / DURATION;
  if (MODE === "sweep") {
    // Along half a cosine from wherever the value is, so it starts where it was left and slows into each end.
    const at = Math.acos(Math.min(1, Math.max(-1, (2 * (MID - target)) / SPAN))) / Math.PI;
    const next = at + heading * move;
    if (next >= 1) heading = -1;
    else if (next <= 0) heading = 1;
    target = MID - (SPAN / 2) * Math.cos(Math.PI * Math.min(1, Math.max(0, next)));
  } else if (MODE === "loop" && target + move * SPAN > MAX) shown = target = MIN;
  else target = fold(target + move * SPAN);
};

const tick = (now) => {
  raf = 0;
  const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
  last = now;
  const waiting = asked ? Math.max(0, now - asked) : 0;
  // While a slow frame is being drawn the clock waits for it, so the motion slows down instead of skipping ahead.
  if (playing && !holding && ready && waiting < 250) { advance(dt); paint(); }
  const left = gap(target, shown);
  // A value picked by hand on a plate too slow to glide is drawn at once, not after every frame on the way to it.
  const leap = reduced.matches || (!playing && cost > 120);
  shown = leap || Math.abs(left) < EPS ? target : fold(shown + left * (1 - Math.exp(-dt * (playing && !holding ? 8 : 16))));
  if (ready && !asked && Math.abs(gap(shown, drawn)) > (shown === target ? 1e-9 : EPS)) { asked = performance.now(); engraver.postMessage({ v: shown }); }
  if (!failed && !ready && now > 900) say("Preparing the plate…");
  if (!failed && (playing || !ready || asked || shown !== target || Math.abs(gap(shown, drawn)) > 1e-9)) wake();
  else last = 0;
};
const wake = () => { if (!raf && visible) raf = requestAnimationFrame(tick); };

const fail = (error) => {
  console.error("intaglio live:", error);
  if (ready) return say("That moment couldn't be drawn.");
  failed = true;
  playing = false;
  bar.dataset.failed = true;
  say("The animation couldn't start here, so this is a still plate.");
};
const show = async (data) => {
  for (const id in data.paths) for (const el of layers[id] ?? []) el.setAttribute("d", data.paths[id]);
  for (const id in data.images) {
    // Decode before the swap and drop the old image only after the next one, or the plate blinks.
    const url = URL.createObjectURL(data.images[id]);
    const image = new Image();
    image.src = url;
    await image.decode();
    for (const el of layers[id] ?? []) {
      el.setAttribute("href", url);
      if (el.stale) URL.revokeObjectURL(el.stale);
      el.stale = el.fresh;
      el.fresh = url;
    }
  }
};
let engraver;
try {
  engraver = new Worker(URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: "text/javascript" })));
  engraver.onerror = (e) => fail(e.message || "the worker failed to load");
  engraver.onmessage = async ({ data }) => {
    if (data.ready) { ready = true; say(""); }
    else {
      if (data.error) fail(data.error);
      else await show(data).then(() => say(""), fail);
      drawn = data.v;
      cost = performance.now() - asked;
      asked = 0;
    }
    wake();
  };
} catch (e) { fail(e); }

const play = () => { if (failed) return; playing = true; last = 0; paint(); wake(); };
const pause = () => { playing = false; target = shown; paint(); wake(); };
// Choosing a value by hand pauses, so the plate stays where it was put until play is pressed.
const seek = (v) => { if (failed) return; heading = gap(v, target) < 0 ? -1 : 1; playing = false; target = fold(v); paint(); wake(); };
svg.player = { play, pause, seek, get value() { return target; }, get drawn() { return drawn; }, get playing() { return playing; }, get ready() { return ready; } };

playButton.addEventListener("click", () => (playing ? pause() : play()));
speedButton.addEventListener("click", () => { speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; paint(); });
// Taking hold of the thumb where it stands changes nothing, so no input event comes: pressing is what pauses.
slider.addEventListener("pointerdown", (e) => { if (e.button === 0 && playing) pause(); });
slider.addEventListener("input", () => seek(MIN + Number(slider.value) * SPAN));
const keys = (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || (e.key === " " && e.target.tagName === "BUTTON")) return;
  const by = STEP * (e.shiftKey ? 4 : 1);
  if (e.key === " ") playing ? pause() : play();
  else if (e.key === "ArrowRight" || e.key === "ArrowUp") seek(target + by);
  else if (e.key === "ArrowLeft" || e.key === "ArrowDown") seek(target - by);
  else if (e.key === "Home") seek(MIN);
  else if (e.key === "End") seek(MODE === "around" ? MAX - STEP : MAX);
  else return;
  e.preventDefault();
};
svg.addEventListener("keydown", keys);
bar.addEventListener("keydown", keys);

// Dragging the plate scrubs from the value it holds. Passing over it does nothing, and a vertical swipe still scrolls.
let grip = null;
svg.addEventListener("pointerdown", (e) => { if (e.button === 0 && e.isPrimary && !failed) grip = { x: e.clientX, v: 0, on: false }; });
svg.addEventListener("pointermove", (e) => {
  if (!grip || !e.isPrimary) return;
  const dx = e.clientX - grip.x;
  if (!grip.on) {
    if (Math.abs(dx) < 5) return;
    grip = { x: e.clientX, v: shown, on: holding = true };
    svg.setPointerCapture(e.pointerId);
    svg.dataset.dragging = true;
    return;
  }
  seek(grip.v + (DRAG * dx * SPAN) / svg.getBoundingClientRect().width);
});
const release = () => { grip = null; holding = false; delete svg.dataset.dragging; wake(); };
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) svg.addEventListener(type, release);
svg.dataset.live = true;

reduced.addEventListener("change", () => { if (reduced.matches && playing) pause(); });
new IntersectionObserver((entries) => { visible = entries.at(-1).isIntersecting; last = 0; if (visible) wake(); }).observe(svg);
paint();
wake();
`;
};
