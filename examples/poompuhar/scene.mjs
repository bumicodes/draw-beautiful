import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The harbour of Poompuhar (Kaveripattinam) at the mouth of the Kaveri, in the early centuries CE, at sunrise in February.
// World units are metres: x east, out to sea, y north, z up from the water. The old town is under the sand and the sea, so
// nearly all of this is imagined, from these things:
// - The Sangam poem Pattinappalai: sacks heaped in the warehouse yards and stamped with the Chola tiger, pepper come by
//   cart, flags on the ships' masts, tall houses with stairs and verandas whose lights the fishermen see, screwpine on the
//   river's sandbanks.
// - The diggings at Kilaiyur: a platform of large bricks with timber posts on an old channel. It was for boats, if it was a
//   wharf at all (some read it as the inlet of a reservoir), so the big ships ride at anchor and lighters work to them.
// - The two-masted ships on Satavahana coins of about 130 CE: ends drawn up high, sails furled on short yards, a steering
//   oar at the quarter. No picture of a Tamil ship of that time is known.
// - The beacon in Perumpanarruppadai (another port's): tall, its top unthatched, a fire by night, a ladder hard to climb.
// House fronts, the ships' rig and the line of the shore cannot be known.

const { range, mix, rnd, tag, block, limb, turned } = K;

export const WIDTH = 760;
export const HEIGHT = 500;
const LATITUDE = 11.14;
const DECLINATION = -13;
const EYE = [0, 5.5, 10.5];
const AIM = -5 * I.deg;
const FOCAL = 700;
const HORIZON = 205;
const DECK = 2;

const brick = { base: 0.34, tex: "brick" };
const lime = { base: 0.13, tex: "stucco" };
const earthen = { base: 0.28, tex: "earth" };
const timber = { base: 0.5, tex: "wood" };
const hullWood = { base: 0.46, tex: "plank" };
const pale = { base: 0.1 };
const stamp = { base: 0.7 };
const black = { base: 0.86 };
const thatch = { base: 0.36, tex: "thatch" };
const tiles = { base: 0.4, tex: "tile" };
const gloom = { base: 0.8 };
const rope = { base: 0.6 };
const sail = { base: 0.08, tex: "cloth", thin: 0.75 };
const sacking = { base: 0.22, tex: "cloth" };
const water = { base: 0.5, water: true };
const sand = { base: 0.17, tex: "earth" };
const foam = { base: 0 };

const line = (out, a, b, r = 0.035, mat = rope) => limb(out, a, b, r, r, mat, [4, 1]);

/**
 * A two-masted ship after the Satavahana coins, `L` long, its bow toward `yaw`. `set` is how far the sails are drawn down,
 * 0 furled to 1; a flag flies at each masthead.
 */
const ship = (out, lamps, x, y, yaw, L, seed, { set = 1, crew = 7 } = {}) => {
  const s = L / 22;
  const T = K.placed([x, y, 0], yaw, s);
  const beam = (u) => 3.1 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.6)), 0.72) + 0.12;
  const sheer = (u) => 2.5 + (u > 0 ? 3.3 : 3.9) * Math.pow(Math.abs(u), 2.7);
  const keel = (u) => -1.2 + 3.4 * Math.pow(Math.abs(u), 5);
  const X = (u, z) => 11 * u * (1 + 0.1 * (z / 5) * Math.abs(u));
  const skin = (u, v, grow = 0) => {
    const a = (v - 0.5) * Math.PI;
    const z = sheer(u) - (sheer(u) - keel(u)) * Math.pow(Math.max(0, Math.cos(a)), 0.62);
    const yy = (beam(u) + grow) * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.62);
    return [X(u, z), yy, z];
  };
  out.push(tag(I.patch({ at: (p, v) => T(skin(p * 2 - 1, v)), side: -1, nu: 40, nv: 20 }), hullWood, [56, 26]));
  // Wales: the pale and dark bands under the rail, and the rail itself.
  for (const [d0, d1, mat] of [[0.0, 0.2, pale], [0.2, 0.52, black], [0.52, 0.68, pale]]) for (const g of [-1, 1]) {
    out.push(tag(I.patch({ at: (p, v) => {
      const u = (p * 2 - 1) * 0.985;
      const z = sheer(u) - mix(d1, d0, v);
      return T([X(u, z), g * (beam(u) + 0.09 - 0.04 * d1), z]);
    }, side: -g, nu: 40, nv: 1 }), mat, [56, 1]));
  }
  for (const g of [-1, 1]) range(20).forEach((k) => {
    const at = (i) => { const u = (i / 10 - 1) * 0.98; return T([X(u, sheer(u)), g * beam(u), sheer(u) + 0.08]); };
    limb(out, at(k), at(k + 1), 0.14 * s, 0.14 * s, timber, [6, 2]);
  });
  const deck = (u) => Math.min(sheer(u) - 0.75, 2.2 + 1.4 * Math.abs(u) ** 3);
  out.push(tag(I.patch({ at: (p, v) => { const u = (p * 2 - 1) * 0.94; return T([X(u, 2), (v * 2 - 1) * beam(u) * 0.96, deck(u)]); }, nu: 20, nv: 2 }), timber, [30, 3]));
  // Stem and stern posts, carried up in a curve.
  for (const [g, up] of [[1, 5.9], [-1, 6.5]]) {
    limb(out, T([g * 10.6, 0, up - 1.1]), T([g * 12.0, 0, up + 0.5]), 0.32 * s, 0.26 * s, timber, [6, 2]);
    limb(out, T([g * 12.0, 0, up + 0.4]), T([g * 12.3, 0, up + 1.7]), 0.26 * s, 0.14 * s, timber, [6, 4]);
    limb(out, T([g * 11.2, 0, 1.2]), T([g * 11.5, 0, up - 0.3]), 0.24 * s, 0.28 * s, timber, [6, 2]);
  }
  // A thatched shelter amidships aft, jars and bales on the deck.
  out.push(tag(I.patch({ at: (u, v) => { const a = v * Math.PI; return T([mix(-7.4, -3.6, u), 1.85 * Math.cos(a), 2.5 + 2.2 * Math.pow(Math.sin(a), 0.8)]); }, side: 1, nu: 6, nv: 12 }), thatch, [8, 14]));
  for (const e of [-7.38, -3.62]) out.push(tag(I.face({ points: range(13).map((i) => { const a = (i / 12) * Math.PI; return T([e, 1.75 * Math.cos(a), 2.5 + 2.05 * Math.pow(Math.sin(a), 0.8)]); }), outward: I.mul(I.sub(T([1, 0, 0]), T([0, 0, 0])), Math.sign(e + 5.5)), along: [0, 1, 0] }), gloom));
  for (const k of range(6)) turned(out, T([4.6 + (k % 3) * 0.75, -0.9 + Math.floor(k / 3) * 1.1, 2.3]), [[0, 0.1 * s, 1], [0.3 * s, 0.3 * s], [0.75 * s, 0.3 * s], [1.0 * s, 0.12 * s], [1.15 * s, 0.17 * s, 1]], K.clay, [10, 7]);

  // Two masts, raked a little apart, each with one square sail on a short yard.
  for (const [k, [mx, h]] of [[3.9, 12.6], [-2.5, 13.8]].entries()) {
    const rake = k ? -0.7 : 0.5;
    const foot = [mx, 0, 2];
    const head = [mx + rake, 0, 2 + h];
    limb(out, T(foot), T(head), 0.2 * s, 0.12 * s, timber, [8, 2]);
    const W = 2.9;
    const top = 0.9 + h;
    const low = mix(top - 0.9, 5.4, set);
    const yard = (z) => [mix(foot[0], head[0], (z - 2) / h) + 0.28, 0, z];
    const brace = 0.28;
    const c = Math.cos(brace);
    const n = Math.sin(brace);
    limb(out, T(I.add(yard(top), [-n * W, -c * W, 0])), T(I.add(yard(top), [n * W, c * W, 0])), 0.1 * s, 0.1 * s, timber, [6, 2]);
    if (set > 0.3) {
      out.push(tag(I.patch({ at: (u, v) => {
        const z = mix(low, top, v);
        const o = yard(z);
        const q = (u - 0.5) * 2;
        const belly = 1.2 * set * Math.sin(Math.PI * v * 0.9 + 0.12) * (1 - q * q);
        return T([o[0] + belly + n * q * W, c * q * W * (1.12 - 0.12 * v), z]);
      }, nu: 12, nv: 12 }), sail, [16, 16]));
      for (const g of [-1, 1]) line(out, T(I.add(yard(low), [g * n * W, g * c * W * 1.1, 0])), T([mx - 2.6, g * 2.6, 2.8]), 0.035 * s);
    } else {
      // Furled: the sail bundled along the yard, pinched where it is lashed.
      const roll = (j) => { const q = (j / 18) * 2 - 1; return T(I.add(yard(top - 0.3 - 0.1 * Math.sin(Math.PI * (j / 18))), [n * q * W * 0.94, c * q * W * 0.94, 0])); };
      for (const i of range(18)) limb(out, roll(i), roll(i + 1), (i % 3 ? 0.27 : 0.17) * s, ((i + 1) % 3 ? 0.27 : 0.17) * s, sail, [9, 2]);
    }
    for (const g of [-1, 1]) for (const d of [-0.9, 0.9]) line(out, T([head[0], 0, head[2] - 1.2]), T([mx + d, g * 2.95, 2.7]), 0.035 * s);
    // The flag at the masthead.
    const top2 = T([head[0], 0, head[2]]);
    limb(out, top2, I.add(top2, [0, 0, 1.3 * s]), 0.05 * s, 0.03 * s, timber, [5, 1]);
    out.push(tag(I.patch({ at: (u, v) => [top2[0] - u * 1.9 * s, top2[1] + 0.5 * u * s + 0.14 * s * Math.sin(u * 7 + seed + k), top2[2] + s * (1.25 - 0.65 * v * (1 - 0.35 * u) - 0.2 * u * u)], nu: 10, nv: 3, mask: (u, v) => u < 0.75 + 0.5 * Math.abs(v - 0.5) }), K.CLOTHS[3], [14, 4]));
  }
  line(out, T([4.3, 0, 13.6]), T([11.9, 0, 6.2]), 0.04 * s);
  line(out, T([-3.1, 0, 14.8]), T([-11.9, 0, 6.9]), 0.04 * s);
  // The anchor cable.
  if (set <= 0.3) line(out, T([10.6, 0.5, 4.4]), T([15.5, 0.9, -0.2]), 0.06 * s);
  // Steering oars at the quarters.
  for (const g of [-1, 1]) {
    limb(out, T([-7.2, g * 2.5, 4.9]), T([-10.2, g * 3.5, -0.2]), 0.12 * s, 0.1 * s, timber, [6, 2]);
    out.push(tag(I.patch({ at: (u, v) => T([-10.0 - 0.9 * v + (u - 0.5) * 0.85, g * (3.43 + 0.28 * v), 0.1 - 1.5 * v]), nu: 2, nv: 2 }), timber, [2, 2]));
  }
  for (const k of range(crew)) {
    const p = T([mix(-2.5, 8, rnd(seed, 20 + k)), (rnd(seed, 40 + k) - 0.5) * 3.6, 2.35]);
    K.person(out, p[0], p[1], rnd(seed, 60 + k) * 6.28, seed * 9 + k, { z: p[2], near: false });
  }
  const l = T([-9.6, 0, 7.4]);
  limb(out, T([-9.6, 0, 4.4]), l, 0.06 * s, 0.05 * s, timber, [6, 2]);
  turned(out, l, [[0, 0.12, 1], [0.1, 0.2], [0.35, 0.16], [0.5, 0, 1]], K.flame, [8, 5]);
  lamps.push([l[0], l[1], l[2] + 0.2, 7]);
};

/** A plank boat with a man at the pole, and a lamp. `size` 1 is 7 m long; `cargo` heaps sacks amidships; `z` beaches it. */
const boat = (out, lamps, x, y, yaw, seed, { lit = true, size = 1, cargo = 0, z = 0, crew = true } = {}) => {
  const T = K.placed([x, y, z], yaw, 1);
  const k = size;
  out.push(tag(I.patch({ at: (p, v) => {
    const u = p * 2 - 1;
    const a = (v - 0.5) * Math.PI;
    const b = k * (0.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), 0.8) + 0.03);
    const top = k * (0.5 + 0.75 * Math.abs(u) ** 2.6);
    return T([3.4 * k * u, b * Math.sin(a), top - (top + 0.25) * Math.cos(a)]);
  }, side: -1, nu: 20, nv: 12 }), { base: 0.6, tex: "wood" }, [26, 14]));
  for (const t of [-0.4, 0.35]) limb(out, T([3.4 * k * t, -0.72 * k, 0.5 * k]), T([3.4 * k * t, 0.72 * k, 0.5 * k]), 0.06, 0.06, timber, [5, 1]);
  for (const j of range(cargo)) {
    const c = T([(j % 4) * 0.62 * k - 0.8 * k, ((j % 2) - 0.5) * 0.6 * k, 0.12 + 0.42 * Math.floor(j / 4)]);
    K.loft(out, K.placed(c, yaw + j), [[0, 0, 0, 0.28, 0.24], [0, 0, 0.14, 0.4, 0.33], [0, 0, 0.38, 0.38, 0.31], [0, 0, 0.56, 0.13, 0.12], [0, 0, 0.66, 0.11, 0.1]], sacking, { mesh: [10, 7] });
  }
  if (crew) {
    const p = T([-2 * k, 0, 0.2]);
    K.person(out, p[0], p[1], yaw, seed, { z: p[2], pull: true });
    limb(out, T([-2 * k + 0.6, 0.3, 2.6]), T([-2 * k - 1.6, 0.7, -0.4]), 0.035, 0.035, timber, [5, 1]);
    if (rnd(seed, 2) > 0.4 || cargo) { const q = T([2.1 * k, 0, 0.3]); K.person(out, q[0], q[1], yaw + 2.6, seed + 1, { z: q[2], carry: "" }); }
  }
  if (!lit) return;
  const l = T([3.0 * k, 0, 1.15 * k]);
  limb(out, T([3.0 * k, 0, 0.5 * k]), l, 0.03, 0.03, timber, [5, 1]);
  turned(out, l, [[0, 0.08, 1], [0.1, 0.15], [0.32, 0.1], [0.45, 0, 1]], K.flame, [8, 5]);
  lamps.push([l[0], l[1], l[2] + 0.2, 3]);
};

/** A kattumaram: logs lashed side by side, turned up a little at the bow. */
const raft = (out, x, y, yaw, seed, { z = 0.12, crew = true } = {}) => {
  const T = K.placed([x, y, z], yaw);
  for (const k of range(4)) {
    const l = 2.5 - 0.5 * Math.abs(k - 1.5);
    limb(out, T([-l, (k - 1.5) * 0.27, 0]), T([l * 0.55, (k - 1.5) * 0.25, 0]), 0.14, 0.14, K.bark, [8, 2]);
    limb(out, T([l * 0.55, (k - 1.5) * 0.25, 0]), T([l + 0.4, (k - 1.5) * 0.12, 0.35]), 0.14, 0.07, K.bark, [8, 4]);
  }
  if (!crew) return;
  const p = T([-0.8, 0, 0.12]);
  K.person(out, p[0], p[1], yaw, seed, { z: p[2], pull: true });
  limb(out, T([0.2, 0.2, 1.7]), T([-0.5, 0.9, -0.4]), 0.03, 0.05, timber, [5, 1]);
};

/**
 * A merchant's house or store facing the river: walls of brick or lime-washed mud, a deep veranda on posts, an outside stair
 * to an upper floor with a veranda of its own (`floors` 1), and a hipped roof of tile or thatch.
 */
const house = (out, lamps, x0, w, y0, d, floors, seed, { roof = rnd(seed, 5) > 0.45 ? tiles : thatch, near = x0 < 50 } = {}) => {
  const r = (k) => rnd(seed, k);
  const x1 = x0 + w;
  const y1 = y0 + d;
  const wall = r(2) > 0.5 ? brick : lime;
  const porch = 1.9;
  const low = 3.1 + 0.3 * r(1);
  block(out, x0 - 0.3, x1 + 0.3, y0 - porch - 0.3, y1 + 0.2, DECK - 0.2, DECK + 0.45, brick);
  const storey = (z, h, mat) => {
    block(out, x0, x1, y0, y1, z, z + h, mat);
    const n = Math.max(2, Math.round(w / 3.2));
    for (const k of range(n)) {
      const c = mix(x0, x1, (k + 0.5) / n);
      const door = k === Math.floor(n / 2);
      block(out, c - (door ? 0.6 : 0.4), c + (door ? 0.6 : 0.4), y0 - 0.04, y0, z + (door ? 0 : 1), z + 2.1, gloom);
      if (!door) for (const q of range(3)) block(out, c - 0.27 + q * 0.24, c - 0.21 + q * 0.24, y0 - 0.07, y0 - 0.04, z + 1, z + 2.1, timber);
      for (const g of [-1, 1]) block(out, c + g * (door ? 0.7 : 0.48) - 0.08, c + g * (door ? 0.7 : 0.48) + 0.08, y0 - 0.1, y0, z + (door ? 0 : 0.9), z + 2.2, timber);
    }
    block(out, x0 - 0.05, x0, y0 + d * 0.4, y0 + d * 0.4 + 0.9, z + 1, z + 2, gloom);
    const posts = Math.max(3, Math.round(w / 2.1));
    for (const k of range(posts + 1)) limb(out, [mix(x0 + 0.1, x1 - 0.1, k / posts), y0 - porch, z], [mix(x0 + 0.1, x1 - 0.1, k / posts), y0 - porch, z + h * 0.86], 0.1, 0.085, timber, [8, 2]);
    block(out, x0 - 0.1, x1 + 0.1, y0 - porch - 0.1, y0 - porch + 0.1, z + h * 0.84, z + h * 0.92, timber);
  };
  // A slope of roof between two edges, sagging a little as thatch and old rafters do.
  const slope = (a, b, c2, e, outward) => {
    const n = I.cross(I.sub(b, a), I.sub(e, a));
    out.push(tag(I.patch({ at: (u, v) => {
      const p = range(3).map((i) => mix(mix(a[i], b[i], u), mix(e[i], c2[i], u), v));
      p[2] -= 0.22 * Math.sin(Math.PI * v);
      return p;
    }, side: I.dot(n, outward) > 0 ? 1 : -1, nu: 10, nv: 8 }), roof, [14, 8]));
  };
  let z = DECK + 0.45;
  storey(z, low, wall);
  z += low;
  if (floors) {
    // The lower veranda's own lean-to roof, then the upper floor and its railed gallery over it.
    block(out, x0 - 0.15, x1 + 0.15, y0 - porch - 0.25, y1, z - 0.16, z + 0.06, timber);
    for (const k of range(Math.round(w / 0.8) + 1)) block(out, x0 + k * 0.8 - 0.06, x0 + k * 0.8 + 0.06, y0 - porch - 0.45, y0, z - 0.3, z - 0.16, timber);
    for (const t of [0.45, 0.9]) limb(out, [x0, y0 - porch, z + t], [x1, y0 - porch, z + t], 0.045, 0.045, timber, [6, 1]);
    for (const k of range(Math.round(w / 0.45))) limb(out, [x0 + k * 0.45, y0 - porch, z], [x0 + k * 0.45, y0 - porch, z + 0.9], 0.03, 0.03, timber, [5, 1]);
    storey(z, 2.7, r(7) > 0.5 ? lime : { ...timber, base: 0.42 });
    // The stair up its near end.
    for (const k of range(12)) block(out, x0 - 1.3, x0 - 0.1, y0 - 1.6 + (11 - k) * 0.42, y0 - 1.2 + (11 - k) * 0.42, DECK + (k * low) / 12, DECK + 0.45 + ((k + 1) * low) / 12 - 0.08, k < 11 ? brick : timber);
    if (r(31) > 0.3) K.person(out, mix(x0 + 1, x1 - 1, r(32)), y0 - 1.1, -1.57, seed * 7, { z: z + 0.06, near, carry: "" });
    z += 2.7;
  }
  const l = [mix(x0, x1, 0.3 + 0.4 * r(20)), y0 - porch + 0.35, z - 0.85];
  limb(out, l, I.add(l, [0, 0, 0.8]), 0.015, 0.015, rope, [4, 1]);
  turned(out, l, [[0, 0.09, 1], [0.1, 0.15], [0.28, 0.1], [0.42, 0, 1]], K.flame, [8, 5]);
  lamps.push([l[0], l[1], l[2] + 0.2, 7]);
  // The hipped roof, its eaves low over the veranda.
  const e = 0.75;
  const a = [x0 - e, y0 - porch - e, z - 0.45];
  const b = [x1 + e, y0 - porch - e, z - 0.45];
  const c = [x1 + e, y1 + e, z - 0.45];
  const f = [x0 - e, y1 + e, z - 0.45];
  const run = (d + porch + 2 * e) / 2;
  const hip = Math.min(run * 0.8, (w + 2 * e) * 0.42);
  const top = z - 0.45 + run * 0.78;
  const ym = (a[1] + c[1]) / 2;
  const g0 = [x0 - e + hip, ym, top];
  const g1 = [x1 + e - hip, ym, top];
  slope(a, b, g1, g0, [0, -1, 1]);
  slope(f, c, g1, g0, [0, 1, 1]);
  slope(a, f, g0, g0, [-1, 0, 1]);
  slope(b, c, g1, g1, [1, 0, 1]);
  limb(out, I.add(g0, [-0.2, 0, 0.02]), I.add(g1, [0.2, 0, 0.02]), 0.17, 0.17, roof, [8, 3]);
  if (roof === tiles) for (const p of [g0, g1]) turned(out, p, [[0, 0.12, 1], [0.15, 0.2], [0.35, 0.08], [0.6, 0, 1]], K.clay, [8, 5]);
};

/** The Chola stamp: a seated tiger, on the face of a bale at `o`, `along` x when `g` is "y" or y when it is "x". */
const seal = (out, o, R, g) => {
  const P = (a, b, k) => (g === "y" ? [o[0] + a * R, o[1] - k, o[2] + b * R] : [o[0] - k, o[1] - a * R, o[2] + b * R]);
  const n = g === "y" ? [0, -1, 0] : [-1, 0, 0];
  const along = g === "y" ? [1, 0, 0] : [0, 1, 0];
  const shape = (pts, k, mat) => out.push(tag(I.face({ points: pts.map(([a, b]) => P(a, b, k)), outward: n, along }), mat));
  const disc = (a, b, ra, rb, k, mat) => shape(range(16).map((i) => [a + ra * Math.cos((i / 16) * I.TAU), b + rb * Math.sin((i / 16) * I.TAU)]), k, mat);
  disc(-0.08, -0.2, 0.26, 0.42, 0.024, stamp);
  disc(0.16, 0.36, 0.22, 0.2, 0.024, stamp);
  shape([[0.02, 0.5], [0.06, 0.7], [0.16, 0.54]], 0.024, stamp);
  shape([[0.12, 0.1], [0.28, -0.05], [0.26, -0.62], [0.12, -0.62]], 0.024, stamp);
  shape([[-0.4, -0.62], [0.2, -0.62], [0.1, -0.45], [-0.3, -0.4]], 0.024, stamp);
  shape([[-0.32, -0.5], [-0.55, -0.2], [-0.5, 0.2], [-0.4, 0.2], [-0.42, -0.15], [-0.22, -0.4]], 0.024, stamp);
};

/** Goods on the bank: sealed bales, sacks, amphorae from the west lying in straw, round storage jars, timber. */
const goods = (out, x, y, kind, seed) => {
  const r = (k) => rnd(seed, k);
  const z = DECK;
  if (kind === 0) {
    for (const [i, j, k] of [[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 0], [0.5, 0.4, 1], [1.5, 0.4, 1], [1, 0.5, 2]]) {
      const a = [x + i * 1.15, y + j * 0.95, z + k * 0.78];
      // Cloth packed tight and corded: a box gone soft, bellied at the sides and rounded at the edges.
      const soft = [[0, 0], [0.86, 0], [0.98, 0.12], [1.02, 0.4], [0.97, 0.66], [0.84, 0.76], [0.4, 0.79], [0, 0.79]];
      out.push(tag(I.patch({ at: (u, v) => {
        const m = Math.min(6.9999, Math.max(0, v * 7));
        const n = Math.floor(m);
        const th = u * I.TAU;
        const q = mix(soft[n][0], soft[n + 1][0], m - n) / Math.pow(Math.pow(Math.abs(Math.cos(th)), 7) + Math.pow(Math.abs(Math.sin(th)), 7), 1 / 7);
        return [a[0] + 0.53 + 0.53 * q * Math.cos(th), a[1] + 0.43 + 0.43 * q * Math.sin(th), a[2] + mix(soft[n][1], soft[n + 1][1], m - n)];
      }, nu: 28, nv: 7 }), { ...sacking, base: 0.06 + 0.12 * rnd(seed + i * 7 + k, j) }, [28, 14]));
      for (const t of [0.14, 0.92]) block(out, a[0] + t - 0.025, a[0] + t + 0.025, a[1] - 0.015, a[1] + 0.875, a[2], a[2] + 0.755, rope);
      seal(out, [a[0] + 0.53, a[1], a[2] + 0.35], 0.34, "y");
      seal(out, [a[0], a[1] + 0.43, a[2] + 0.35], 0.34, "x");
    }
  } else if (kind === 1) {
    // Wine jars of the Mediterranean: two upright handles, a pointed foot. They cannot stand, so they lean or lie.
    const jar = (p, lean, turn) => {
      const axis = I.unit([Math.sin(lean) * Math.cos(turn), Math.sin(lean) * Math.sin(turn), Math.cos(lean)]);
      const side = I.unit(I.cross(axis, [Math.sin(turn), -Math.cos(turn), 0.2]));
      const mat = { base: 0.28 + 0.12 * rnd(seed, Math.round(p[0] * 10)) };
      out.push(tag(I.lathe({ base: p, axis, profile: [[0, 0.03, 1], [0.14, 0.06], [0.3, 0.13], [0.62, 0.17], [0.84, 0.16], [0.92, 0.075], [1.16, 0.065], [1.2, 0.09, 1]] }), mat, [14, 12]));
      for (const g of [-1, 1]) {
        const at = (h, o) => I.add(p, I.add(I.mul(axis, h), I.mul(side, g * o)));
        limb(out, at(0.86, 0.14), at(1.1, 0.19), 0.02, 0.02, mat, [5, 1]);
        limb(out, at(1.1, 0.19), at(1.14, 0.06), 0.02, 0.02, mat, [5, 1]);
      }
    };
    block(out, x - 0.2, x + 2.6, y + 0.72, y + 0.8, z, z + 0.75, timber);
    for (const i of range(5)) jar([x + i * 0.48, y + 0.1 + 0.06 * r(i), z + 0.02], 0.5, 1.57 + 0.3 * (r(i + 9) - 0.5));
    for (const i of range(3)) jar([x + 0.3 + i * 0.5, y - 0.95, z + 0.17], 1.52, 1.3 + 0.4 * r(i + 20));
    for (const i of range(3)) turned(out, [x + 3.3 + (i % 2) * 0.7, y - 0.3 + i * 0.45, z], [[0, 0.14, 1], [0.12, 0.3], [0.34, 0.37], [0.55, 0.28], [0.64, 0.17], [0.72, 0.22, 1]], K.clay, [16, 10]);
  } else if (kind === 2) {
    for (const k of range(11)) K.loft(out, K.placed([x + (k % 4) * 0.8 + 0.4 * Math.floor(k / 4), y + 0.6 * (k % 2), z + Math.floor(k / 4) * 0.48], r(k) * 3), [[0, 0, 0, 0.28, 0.22], [0, 0, 0.12, 0.42, 0.34], [0, 0, 0.4, 0.4, 0.32], [0, 0, 0.6, 0.14, 0.12], [0, 0, 0.72, 0.12, 0.1]], sacking, { mesh: [10, 7] });
  } else {
    for (const k of range(7)) limb(out, [x - 2, y + (k % 4) * 0.5 + 0.25 * Math.floor(k / 4), z + 0.24 + Math.floor(k / 4) * 0.42], [x + 2.6, y + (k % 4) * 0.5 + 0.25 * Math.floor(k / 4), z + 0.24 + Math.floor(k / 4) * 0.42], 0.24, 0.2, K.bark, [10, 3]);
  }
};

/** A humped bullock, and the two-wheeled cart a pair of them draw. */
const bullock = (out, x, y, yaw, coat) => {
  const T = K.placed([x, y, DECK], yaw);
  K.loft(out, T, [[0, 1.02, -1.0, 0.04, 0.05], [0, 1.05, -0.85, 0.27, 0.34], [0, 1.0, -0.2, 0.33, 0.38], [0, 1.08, 0.5, 0.28, 0.38], [0, 1.2, 0.85, 0.15, 0.26], [0, 1.38, 1.1, 0.12, 0.17]], coat, { axis: "x", mesh: [14, 14] });
  K.ball(out, T([0.42, 0, 1.5]), 0.2, coat, [8, 6]);
  K.loft(out, T, [[0, 1.5, 1.02, 0.1, 0.12], [0, 1.46, 1.25, 0.12, 0.14], [0, 1.28, 1.52, 0.07, 0.08], [0, 1.22, 1.58, 0, 0]], coat, { axis: "x", mesh: [9, 7] });
  for (const g of [-1, 1]) {
    limb(out, T([1.1, g * 0.09, 1.6]), T([1.02, g * 0.26, 1.95]), 0.035, 0.012, K.ivory, [5, 2]);
    for (const lx of [-0.75, 0.6]) limb(out, T([lx, g * 0.2, 0.8]), T([lx + 0.08 * g, g * 0.2, 0.04]), 0.1, 0.055, coat, [7, 3]);
  }
  limb(out, T([-1.0, 0, 1.15]), T([-1.12, 0.05, 0.45]), 0.03, 0.03, coat, [4, 2]);
};
const cart = (out, x, y, yaw) => {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const at = (a, b) => [x + a * c - b * s, y + a * s + b * c];
  for (const g of [-1, 1]) {
    bullock(out, ...at(3.6, g * 0.5), yaw, g > 0 ? pale : { base: 0.3 });
    const w = at(0, g * 0.95);
    out.push(tag(I.lathe({ base: [w[0] + s * 0.06, w[1] - c * 0.06, DECK + 0.78], axis: [-s, c, 0], profile: [[0, 0, 1], [0, 0.78, 1], [0.12, 0.78, 1], [0.12, 0, 1]] }), timber, [24, 6]));
  }
  const T = K.placed([x, y, DECK], yaw);
  limb(out, T([-1.2, 0, 1.0]), T([4.3, 0, 1.35]), 0.07, 0.06, timber, [6, 2]);
  limb(out, T([4.0, -0.9, 1.45]), T([4.0, 0.9, 1.45]), 0.06, 0.06, timber, [6, 2]);
  K.loft(out, T, [[0, 0, 0.98, 1.35, 0.8], [0, 0, 1.15, 1.4, 0.82]], timber, { mesh: [4, 2] });
  for (const k of range(6)) K.loft(out, T, [[-0.8 + (k % 3) * 0.75, (k > 2 ? 0.32 : -0.32), 1.12, 0.3, 0.25], [-0.8 + (k % 3) * 0.75, (k > 2 ? 0.32 : -0.32), 1.45, 0.36, 0.3], [-0.8 + (k % 3) * 0.75, (k > 2 ? 0.32 : -0.32), 1.75, 0.1, 0.1]], sacking, { mesh: [9, 6] });
  K.person(out, ...at(1.6, 0), yaw, 77, { z: DECK + 0.55, carry: "" });
};

// Low swell from the sea over the river's own ripple.
const ripple = (x, y) => {
  const d = Math.max(0, x);
  const k = 1 / (1 + d / 260);
  const a = M.fbm(x * 0.55, y * 0.9, { octaves: 3, seed: 91 }) - 0.5;
  const b = M.fbm(x * 0.5 + 40, y * 0.7, { octaves: 2, seed: 92 }) - 0.5;
  return [k * (0.05 * a + 0.012 * Math.sin(x * 0.42 + 2 * M.noise(x / 14, y / 14, 93))), 0.026 * k * b];
};

export const scene = ({ res = 2 } = {}) => {
  const view = [Math.cos(AIM), Math.sin(AIM)];
  const D = 100;
  const cam = I.perspective({ eye: EYE, target: [EYE[0] + view[0] * D, EYE[1] + view[1] * D, EYE[2]], scale: FOCAL / D, offset: [WIDTH * 0.5, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0042, height: 7, haze: 0.0009, start: 34 });
  const solids = [];
  const lamps = [];

  // The bank. A platform of big bricks between driven posts for the boats, then a sandy beach that curves away to the
  // north where the river meets the sea.
  const [QUAY, END] = [10, 49];
  const edge = (x) => 2 + 2.2 * Math.sin(x / 19) + 1.4 * Math.sin(x / 8.3 + 1) + 150 * Math.pow(I.smoothstep(150, 330, x), 2);
  const isBank = (x) => I.smoothstep(END - 0.5, END + 5, x);
  const along = (v) => 10 * Math.pow(36, v);
  solids.push(tag(I.patch({ at: (u, v) => {
    const x = along(v);
    const w = isBank(x);
    const lift = 2 * I.smoothstep(0.12, 0.95, u) * (1 + 0.14 * (M.fbm(x / 7, u * 2.4, { octaves: 2, seed: 64 }) - 0.5));
    return [x, mix(0.9 + u * 14, edge(x) - 2.5 + u * 16.5, w), mix(DECK, -0.35 + 1.17 * lift, w)];
  }, side: -1, nu: 12, nv: 60 }), sand, [30, 160]));
  solids.push(tag(I.patch({ at: (u, v) => {
    const x = along(v);
    return [x, mix(mix(14.9, edge(x) + 14, isBank(x)), 260, u * u), DECK];
  }, side: -1, nu: 8, nv: 60 }), earthen, [12, 60]));
  block(solids, QUAY, END, 0, 0.9, -3, DECK + 0.02, brick);
  block(solids, END - 0.9, END, 0, 9, -3, DECK + 0.02, brick);
  for (const k of range(13)) {
    const x = QUAY + 1.5 + k * 3.1;
    limb(solids, [x, -0.3, -3], [x, -0.3, DECK + (k % 3 === 0 ? 1.1 : 0.2)], 0.19, 0.17, timber, [9, 3]);
  }
  for (const z of [0.7, 1.7]) block(solids, QUAY, END, -0.14, 0, z, z + 0.22, timber);
  for (const k of range(6)) block(solids, 36, 40, -0.4 - k * 0.4, 0, DECK - 0.34 * (k + 1) - 0.3, DECK - 0.34 * (k + 1), brick);

  // The warehouse yard behind the platform: a guarded store, open ground in front of it heaped with sealed goods.
  house(solids, lamps, 19, 11, 16.2, 8, 1, 14, { roof: tiles });
  house(solids, lamps, 33.5, 12.5, 18, 9, 0, 23, { roof: tiles });
  let seed = 41;
  for (let x = 50; x < 205; ) {
    const w = 5.2 + 4.6 * rnd(seed, 1);
    const rich = rnd(seed, 3) > 0.62 && x < 120;
    house(solids, lamps, x, w, Math.max(edge(x), edge(x + w)) + 17 + 4 * rnd(seed, 2), rich ? 7.5 : 5, rich ? 1 : 0, seed, { roof: rich ? tiles : thatch });
    x += w + 2.6 + 5 * rnd(seed, 4);
    seed++;
  }
  for (const k of range(15)) house(solids, lamps, 40 + k * 11 + 5 * rnd(k, 8), 6.5 + 3 * rnd(k, 7), 38 + 14 * rnd(k, 9), 7, rnd(k, 10) > 0.55 ? 1 : 0, 200 + k);

  // The beacon: a plain tower of brick, lashed ladder up its side, the fire burning on its open top.
  const bx = 146;
  const by = edge(146) + 11;
  solids.push(tag(I.patch({ at: (u, v) => { const a = u * I.TAU; const r = 2.5 - 0.95 * v; const q = r / Math.pow(Math.pow(Math.abs(Math.cos(a)), 8) + Math.pow(Math.abs(Math.sin(a)), 8), 1 / 8); return [bx + q * Math.cos(a), by + q * Math.sin(a), DECK - 0.3 + 12.3 * v]; }, side: 1, nu: 32, nv: 6 }), brick, [32, 8]));
  block(solids, bx - 1.9, bx + 1.9, by - 1.9, by + 1.9, DECK + 12, DECK + 12.35, timber);
  for (const g of [-0.3, 0.3]) limb(solids, [bx - 3.6, by + g, DECK], [bx - 1.75, by + g, DECK + 13.1], 0.06, 0.06, timber, [5, 1]);
  for (const k of range(22)) limb(solids, [bx - 3.6 + (k + 1) * 0.081, by - 0.3, DECK + 0.57 * (k + 1)], [bx - 3.6 + (k + 1) * 0.081, by + 0.3, DECK + 0.57 * (k + 1)], 0.035, 0.035, timber, [4, 1]);
  K.turned(solids, [bx, by, DECK + 12.35], [[0, 0.7, 1], [0.45, 1.0, 1]], K.clay, [14, 3]);
  K.turned(solids, [bx, by, DECK + 12.7], [[0, 0.75, 1], [0.6, 1.0], [1.4, 0.55], [2.5, 0, 1]], K.flame, [14, 8]);
  lamps.push([bx - 1, by - 1, DECK + 14, 34]);

  // Ships at anchor in the stream, and others standing in over the bar with the morning.
  ship(solids, lamps, 72, -24, 2.12, 23, 1, { set: 0 });
  ship(solids, lamps, 128, -27, 2.4, 21, 2, { set: 0 });
  ship(solids, lamps, 150, -72, 2.0, 23, 3, { set: 0 });
  ship(solids, lamps, 236, -52, Math.PI - 0.1, 22, 4, { set: 1, crew: 3 });
  ship(solids, lamps, 520, -98, Math.PI - 0.15, 23, 6, { set: 1, crew: 0 });
  ship(solids, lamps, 640, -20, Math.PI - 0.1, 22, 7, { set: 1, crew: 0 });
  // Lighters between ship and shore, boats tied at the posts, log rafts, and hulls drawn up on the sand.
  boat(solids, lamps, 30, -2.2, 0.05, 31, { size: 1.15, cargo: 8 });
  boat(solids, lamps, 43.5, -2.4, 3.2, 43, { size: 1.1, cargo: 5, lit: false });
  boat(solids, lamps, 59, -14.5, 2.3, 33, { size: 1.2, cargo: 9 });
  boat(solids, lamps, 47, -13, 2.4, 35, { size: 1.05, cargo: 7 });
  boat(solids, lamps, 108, -15, 2.5, 37, { size: 1.2, cargo: 8 });
  boat(solids, lamps, 98, -44, 0.4, 39);
  boat(solids, lamps, 178, -42, 0.1, 41);
  raft(solids, 33, -10.5, 0.45, 51);
  raft(solids, 84, -34, -0.4, 53);
  raft(solids, 120, -50, 0.2, 55);
  for (const [x, yaw, size, q] of [[56, 1.2, 1.1, 61], [63.5, 1.35, 1, 62], [80, 1.3, 1.15, 63], [94, 1.2, 1, 64], [112, 1.35, 1.1, 65], [131, 1.2, 1, 66]]) boat(solids, lamps, x, edge(x) + 4.4, yaw, q, { size, z: 0.78, lit: false, crew: false });
  for (const [x, q] of [[70, 1], [72, 2], [103, 3]]) raft(solids, x, edge(x) + 5, 1.3 + 0.1 * q, 80 + q, { z: 1.1, crew: false });
  for (const [a, b] of [[[26.2, -2.3, 0.9], [24, -0.3, DECK + 0.9]], [[47, -2.4, 0.9], [48.7, -0.3, DECK + 0.9]]]) line(solids, a, b, 0.035);

  // The bank at work.
  for (const [x, y, kind] of [[22.4, 4.2, 1], [27.4, 8.6, 0], [32.5, 4.6, 2], [36.5, 12, 0], [40, 4.4, 3], [42, 12.2, 2], [45, 6.4, 0], [31, 12.6, 2]]) goods(solids, x, y, kind, Math.round(x * 3));
  cart(solids, 35.2, 8.3, 0.16);
  const put = (x, y, yaw, sd, o = {}) => K.person(solids, x, y, yaw, sd, { z: DECK, carry: "goods", laden: 0.3, ...o });
  for (const k of range(9)) put(31.5 + k * 0.32 + 0.4 * rnd(k, 3), 1.5 + k * 0.95, k % 3 ? 1.2 : -1.9, [8, 13, 22, 30, 41, 47, 52, 66, 71][k] + 500, { laden: k % 3 ? 0.75 : 0 });
  for (const k of range(34)) {
    const x = 19 + 29 * rnd(k, 701);
    const y = 1.6 + 11.5 * rnd(k, 702);
    if ((x > 32 && x < 42 && y > 6.4 && y < 10.4) || (x < 27.5 && y < 6)) continue;
    put(x, y, rnd(k, 703) < 0.5 ? 0.6 * rnd(k, 704) : Math.PI + 0.6 * rnd(k, 705), 5000 + k * 3);
  }
  for (const k of range(60)) {
    const x = 51 + 110 * Math.pow(rnd(k, 711), 1.2);
    const u = 5.5 + 9 * rnd(k, 712);
    put(x, edge(x) + u, rnd(k, 713) * 6.28, 5400 + k * 3, { near: x < 60, z: Math.min(DECK, -0.35 + 2.34 * I.smoothstep(0.12, 0.95, (u + 2.5) / 16.5)) });
  }
  // A few torches, on the platform only.
  for (const [x, y] of [[22, 0.5], [31, 0.5], [40.5, 0.5], [48.5, 0.5], [26, 11.5], [44, 11]]) {
    limb(solids, [x, y, DECK], [x, y, DECK + 2.3], 0.06, 0.05, timber, [6, 2]);
    turned(solids, [x, y, DECK + 2.3], [[0, 0.1, 1], [0.15, 0.19], [0.4, 0.14], [0.75, 0, 1]], K.flame, [8, 6]);
    lamps.push([x, y, DECK + 2.8, 16]);
  }

  // Coconuts in the gardens behind the town with the trees; palmyras on the dry ground by the beach.
  for (const [x, y, h] of [[30, 33, 16], [47, 31, 15], [62, 35, 17], [84, 33, 15]]) K.palm(solids, x, y, h + 2, Math.round(x * 3 + y + 280));
  for (const [x, y, h] of [[55, 29, 14], [74, 31, 16], [77, 33.5, 13], [118, 30, 15], [138, 32, 17], [141, 35, 14], [160, 33, 15], [172, 38, 16]]) K.palmyra(solids, x, y, h, Math.round(x + y), DECK);
  for (const [x, y, h, w, q] of [[70, 46, 14, 6, 3], [98, 48, 15, 7, 5], [132, 50, 14, 6.5, 7], [24, 38, 14, 6, 11]]) K.tree(solids, x, y, DECK, h, w, q * 23);

  // The bar at the river's mouth: a long bare spit of sand from the south side, screwpine on its back, surf beyond it.
  const spit = (x0, x1, yc, half, top, mat, sd) => solids.push(tag(I.patch({ at: (u, v) => {
    const x = mix(x0, x1, u);
    const q = v * 2 - 1;
    const body = Math.pow(Math.max(0, 1 - q * q), 0.8) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))), 0.4);
    return [x + q * half * 0.2, yc(x) + q * half, -0.4 + top * body * (0.7 + 0.6 * M.fbm(x / 9, q * 3, { octaves: 3, seed: sd }))];
  }, side: 1, nu: 40, nv: 8 }), mat, [90, 20]));
  const bar = (x) => -100 - 0.00035 * (x - 300) ** 2;
  spit(228, 372, bar, 13, 2.3, sand, 61);
  for (const k of range(22)) {
    const x = 252 + 96 * rnd(k, 731);
    K.screwpine(solids, x, bar(x) + 8 * (rnd(k, 732) - 0.5), 1, 2 + 1.3 * rnd(k, 733), 600 + k);
  }
  // The far bank, two hundred and more metres off: mangrove along the mud, palmyras in clumps behind.
  const far = (x) => -232 - (x - 90) * 0.05;
  spit(60, 420, far, 46, 2.2, earthen, 63);
  for (const k of range(34)) {
    const x = 96 + k * 9 + 5 * rnd(k, 741);
    K.tree(solids, x, far(x) + 36 + 5 * rnd(k, 742), 0, 3.6 + 1.8 * rnd(k, 743), 3.6 + 1.2 * rnd(k, 744), 800 + k, { clear: 0.12, far: true });
  }
  let placed = 0;
  for (let k = 0; placed < 26 && k < 400; k++) {
    const x = 92 + 290 * rnd(k, 751);
    if (M.noise(x / 24, 3.3, 77) < 0.5) continue;
    placed++;
    const y = far(x) + 14 * (rnd(k, 752) - 0.5) + 12;
    if (rnd(k, 753) > 0.4) K.palmyra(solids, x, y, 10 + 5 * rnd(k, 754), 900 + k, 1.4);
    else K.palm(solids, x, y, 12 + 5 * rnd(k, 754), 900 + k);
  }
  // Surf: broken white lines along the bar and the beach, with one clear way through for the ships.
  for (const [k, off] of [0, 13, 29].entries()) solids.push(tag(I.patch({ at: (u, v) => {
    const y = mix(-205, 120, u);
    const x = 392 + off - 0.0016 * (y + 60) ** 2 + 5 * Math.sin(y / 17 + k * 2) + 3 * (M.noise(y / 6, k, 78) - 0.5);
    return [x + (v - 0.5) * (5 - k), y, 0.12 + 0.5 * Math.sin(v * Math.PI)];
  }, nu: 60, nv: 3, mask: (u, v) => {
    const y = mix(-205, 120, u);
    return Math.abs(y + 48) > 34 && M.noise(y / 11 + k * 9, 1.5, 79) > 0.36 && M.noise(y / 1.7, v * 3 + k, 80) > 0.22;
  } }), foam, [160, 4]));
  // Gulls over the water.
  [[60, -14, 17, 0.8], [66, -10, 19, 0.75], [56, -27, 15.5, 0.7], [90, -42, 22, 0.9], [96, -47, 20, 0.85]].forEach(([x, y, z, s], k) => {
    for (const g of [-1, 1]) solids.push(tag(I.patch({ at: (u, v) => [x + (v - 0.5) * 0.45 * s * (1 - u * 0.75), y + g * u * s * 1.5, z + s * (0.5 * Math.sin(u * 2.5 + k * 0.3)) + (v - 0.5) * 0.2], nu: 6, nv: 1 }), { base: 0.5, thin: 0.3 }, [8, 1]));
  });

  const casters = solids.filter((s) => s.mat !== K.flame);
  solids.push(tag(I.patch({ at: (u, v) => {
    const d = 12 * Math.pow(700, v);
    const a = mix(-0.75, 0.75, u);
    return [EYE[0] + d * (view[0] * Math.cos(a) + view[1] * Math.sin(a)), EYE[1] + d * (view[1] * Math.cos(a) - view[0] * Math.sin(a)), 0];
  }, nu: 10, nv: 40 }), water, [24, 80]));
  return K.stage({
    solids, casters, cam, focal: FOCAL, res, fog, lamps, reach: 11, ripple, mirror: [0.3, 0.68], streak: 16,
    cloud: (d) => {
      const span = 1 / Math.max(0.045, d[2] + 0.045);
      return I.smoothstep(0.44, 0.76, M.fbm(d[1] * span * 1.0 + 12, span * 1.5 + 7, { octaves: 5, seed: 53 }));
    },
  });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { altitude, light } = K.sunAt(hours, LATITUDE, DECLINATION);
  const day = I.smoothstep(-13, 12, altitude);
  const lamp = I.smoothstep(6, -5, altitude);
  const up = I.smoothstep(-1.2, 3, altitude);
  return K.lit(S, {
    light,
    sun: 1.15 * I.smoothstep(-0.5, 9, altitude),
    ambient: mix(0.13, 0.42, day),
    lamp,
    fog: mix(0.72, 0.05, I.smoothstep(-12, 5, altitude)),
    deep: mix(0.94, 0.66, day),
    glitter: 0.7 * up,
    sky: (d, cloud) => {
      const near = d[0] * light[0] + d[1] * light[1] + d[2] * light[2];
      const flat = Math.hypot(d[0], d[1]) * Math.hypot(light[0], light[1]) + 1e-6;
      const toward = Math.max(0, (d[0] * light[0] + d[1] * light[1]) / flat);
      const high = I.smoothstep(0, 0.4, d[2]);
      const dawn = mix(0.86, 0.96, high) - 0.34 * Math.pow(toward, 14) * (1 - high) * I.smoothstep(-15, -4, altitude);
      const morning = mix(0.34, 0.66, high) - 0.1 * Math.pow(toward, 8);
      let t = mix(dawn, morning, I.smoothstep(-11, 5, altitude));
      // Bars of cloud, dark against the dawn and lit from below near the sun.
      t += cloud * mix(0.05, mix(0.12, -0.14, toward ** 6), day) * (1 - 0.5 * high);
      // The glow round the sun and its disc.
      t -= up * (0.16 * Math.exp(-(1 - near) / 0.0022) + 0.1 * Math.exp(-(1 - near) / 0.03));
      t = Math.max(t, 0.13);
      if (near > Math.cos(0.95 * I.deg) && d[2] > 0.001) t = Math.min(t, 0);
      return Math.max(0, t);
    },
    bloom: { threshold: 0.8, r: 9, strength: 0.2 + 0.2 * lamp },
  }, { size });
};

export const printed = K.printed;
