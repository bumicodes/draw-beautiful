import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The great monastery of Nalanda, Bihar, about 640, when Xuanzang studied there: a reconstruction, on a misty morning late
// in October. World units are metres: x east, y north, z up from the avenue. The eye is on the upper terrace of the
// southern range (Monasteries 1A and 1B, which face north) and looks up the avenue.
//
// Excavated: an avenue 30 m wide running north and south, the monasteries in a line on its east side with their doors to
// the west, the temples in a line on its west side. A monastery is an oblong of thick brick walls, cells on the outside
// and a verandah round an open court. Temple 3 stands at the south end of the temple row, its stair on the north (hidden
// from here), with small towers at its corners, figures of stucco in rows of niches, and votive stupas crowded about its
// foot. Temples 12, 13 and 14 follow to the north and face east. Distances along the avenue are approximate.
//
// Pilgrims' words: the Life of Xuanzang tells of richly adorned towers, turrets like pointed hilltops, upper rooms above
// the clouds, monks' courts of four stages with coloured eaves, red pillars, carved balustrades and tiled roofs, pools of
// lotus and groves of mango. Yijing counts more than ten great pools.
//
// Guesswork: everything above the broken walls. The spires are drawn after the Mahabodhi temple at Bodh Gaya, some 60 km
// off, itself much restored; their heights, the shape of the tiled galleries and gate towers, and where this pool and
// these trees stood are invented. Temple 3 is drawn with a spire although what stood on it is not known, and the temples
// have phases later than 640, so the row may not have stood complete at that date.

const { range, mix, rnd, tag, block, turned } = K;

export const WIDTH = 760;
export const HEIGHT = 500;
const LATITUDE = 25.14;
const DECLINATION = -12;
const EYE = [2, 0, 18.5];
const YAW = 5.5 * I.deg;
const FOCAL = 690;
const HORIZON = 268;
const VIEW = [-Math.sin(YAW), Math.cos(YAW)];
const WATER = -1.25;
const POOL = [-47, -13, 50, 73];

const stucco = { base: 0.09, tex: "stucco" };
const worn = { base: 0.2, tex: "stucco" };
const brick = { base: 0.36, tex: "brick" };
const brickPale = { base: 0.27, tex: "brick" };
const tile = { base: 0.47, tex: "tile" };
const timber = { base: 0.55 };
const gloom = { base: 0.84 };
const hollow = { base: 0.66 };
const paving = { base: 0.33, tex: "paving" };
const turf = { base: 0.42, tex: "earth" };
const water = { base: 0.5, water: true };
const robes = [0.16, 0.24, 0.32, 0.4].map((b) => ({ base: b, tex: "cloth" }));

const bump = (x, z, a, b) => Math.max(0, 1 - (x / a) ** 2 - (z / b) ** 2);

// A quarter of a tower's plan, facing +x: the wall steps forward twice toward its middle.
const PLAN = [[0.86, -0.86], [0.86, -0.67], [0.93, -0.61], [0.93, -0.38], [1, -0.32], [1, 0.32], [0.93, 0.38], [0.93, 0.61], [0.86, 0.67], [0.86, 0.86]];
const TURN = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const pw = (profile, v) => {
  const n = profile.length - 1;
  const k = Math.min(n - 1e-6, Math.max(0, v * n));
  const i = Math.floor(k);
  return [mix(profile[i][0], profile[i + 1][0], k - i), mix(profile[i][1], profile[i + 1][1], k - i)];
};

/** A moulding round a tower: `profile` is [half width, height] bottom to top, `mat` a material or one for each side's middle. */
const around = (out, c, profile, mat) => TURN.forEach(([dx, dy]) => {
  const at = (u, v) => {
    const k = Math.min(8.999999, u * 9);
    const i = Math.floor(k);
    const a = mix(PLAN[i][0], PLAN[i + 1][0], k - i);
    const b = mix(PLAN[i][1], PLAN[i + 1][1], k - i);
    const [r, z] = pw(profile, v);
    return [c[0] + (a * dx - b * dy) * r, c[1] + (a * dy + b * dx) * r, z];
  };
  // Metres along this side, from its middle, as the relief is told them.
  const mid = -dy * c[0] + dx * c[1];
  const m = typeof mat === "function" ? mat(mid) : mat;
  out.push(Object.assign(tag(I.patch({ at, nu: 9, nv: profile.length - 1 }), m, [9, profile.length - 1]), { exact: true }));
});

/** A row of niches between pilasters, each with its Buddha of stucco, carved into a wall from z up to z + h. */
const niches = (z, h, w, base = 0.12, figure = true) => (mid) => ({
  base, tex: "stucco", depth: 0.11, reach: 1,
  relief: (s, zz) => {
    const q = s - mid;
    const x = q - w * Math.round(q / w);
    const t = (zz - z) / h;
    if (t < 0.1 || t > 0.93) return 0.16;
    if (Math.abs(x) > 0.4 * w) return 0.15 + (t > 0.78 || t < 0.2 ? 0.03 : 0);
    const arch = Math.abs(x) / (0.28 * w);
    const open = t < 0.5 ? arch < 1 : arch ** 2 + ((t - 0.5) / 0.28) ** 2 < 1;
    if (!open) return 0.1;
    if (!figure) return 0;
    return 0.1 * Math.sqrt(Math.max(bump(x, t - 0.2, 0.2 * w, 0.09), bump(x, t - 0.38, 0.1 * w, 0.17), bump(x, t - 0.6, 0.055 * w, 0.08)));
  },
});

/** The ribbed stone cushion (amalaka) that crowns a spire. */
const amalaka = (out, [x, y, z], r, h, mat, ribs = 14, mesh = [56, 8]) => out.push(tag(I.patch({ at: (u, v) => {
  const a = u * I.TAU;
  const b = (v - 0.5) * Math.PI;
  const q = r * (0.55 + 0.45 * Math.cos(b)) * (0.9 + 0.1 * Math.abs(Math.cos((a * ribs) / 2)));
  return [x + q * Math.cos(a), y + q * Math.sin(a), z + h * 0.5 * (1 + Math.sin(b))];
}, nu: mesh[0], nv: mesh[1] }), mat, mesh));

/** A little stupa of dome, box and umbrellas. */
const stupa = (out, [x, y, z], r, mat, fine = false) => {
  const s = (p) => p.map(([a, b, c]) => [a * r, b * r, c]);
  turned(out, [x, y, z], s([[0, 1.12, 1], [0.16, 1.12, 1], [0.18, 1, 1], [0.55, 1, 1], [0.6, 1.08, 1], [0.7, 1.08, 1], [0.72, 0.94, 1], [1.05, 0.95], [1.4, 0.74], [1.62, 0.36], [1.68, 0, 1]]), mat, fine ? [26, 14] : [14, 10]);
  block(out, x - 0.26 * r, x + 0.26 * r, y - 0.26 * r, y + 0.26 * r, z + 1.62 * r, z + 1.92 * r, mat);
  turned(out, [x, y, z + 1.92 * r], s([[0, 0.12, 1], [0.08, 0.4, 1], [0.16, 0.12, 1], [0.28, 0.32, 1], [0.36, 0.1, 1], [0.48, 0.24, 1], [0.56, 0.07, 1], [0.68, 0.15, 1], [0.95, 0, 1]]), mat, fine ? [16, 9] : [9, 9]);
};

/** A pointed arch on a face turned to `d`, drawn up to a tip, with a dark hollow. */
const arch = (out, c, d, off, z, rad, mat, stretch = 1) => {
  const pts = range(17).map((i) => {
    const a = mix(-0.16, 1.16, i / 16) * Math.PI;
    const tip = 0.35 * Math.pow(Math.max(0, Math.sin(a)), 9);
    const b = rad * Math.cos(a);
    return [c[0] + d[0] * off - d[1] * b, c[1] + d[1] * off + d[0] * b, z + rad * stretch * (Math.sin(a) + tip)];
  });
  out.push(tag(I.face({ points: pts, outward: [...d, 0], along: [-d[1], d[0], 0] }), mat));
};

/**
 * A straight-sided spire after Bodh Gaya: a body `half` wide rising `H` in `tiers`, each a row of niches under a cornice with
 * ribbed cushions at its corners, then a neck, a great cushion and a stupa for a finial. `near` sets figures in the middle.
 */
const spire = (out, c, z0, half, H, tiers, { near = false, body = 0.2, top = 0.34, seed = 1 } = {}) => {
  const zb = z0 + H * body;
  const rows = Math.max(1, Math.round((H * body) / 3.4));
  around(out, c, [[half * 1.1, z0], [half * 1.1, z0 + 0.35], [half * 1.03, z0 + 0.6], [half * 1.03, z0 + 0.75]], worn);
  for (const k of range(rows)) {
    const a = mix(z0 + 0.7, zb, k / rows);
    const h = (zb - z0 - 0.7) / rows;
    around(out, c, [[half, a], [half, a + h * 0.88]], niches(a, h * 0.88, half * 0.36));
    around(out, c, [[half, a + h * 0.88], [half * 1.07, a + h * 0.9], [half * 1.08, a + h * 0.95], [half, a + h]], stucco);
  }
  const zt = z0 + H * 0.86;
  const R = (t) => half * mix(0.97, top, Math.pow(t, 1.04));
  // Storeys shrink as they rise.
  const cut = range(tiers + 1).map((k) => zb + (zt - zb) * (1 - Math.pow(1 - k / tiers, 1.18)) );
  for (const k of range(tiers)) {
    const a = cut[k];
    const h = cut[k + 1] - a;
    const r = R(k / tiers);
    const q = R((k + 1) / tiers);
    const m = mix(r, q, 0.6);
    around(out, c, [[r * 0.97, a], [m * 0.97, a + h * 0.6]], niches(a, h * 0.6, r * 0.333, 0.12 + 0.03 * (k % 2), near));
    around(out, c, [[m * 0.97, a + h * 0.6], [m * 1.05, a + h * 0.63], [m * 1.06, a + h * 0.71], [m * 0.96, a + h * 0.75]], stucco);
    around(out, c, [[m * 0.95, a + h * 0.75], [m * 0.95, a + h * 0.82]], hollow);
    around(out, c, [[m * 1.0, a + h * 0.82], [m * 1.02, a + h * 0.9], [q * 0.97, a + h]], worn);
    for (const g of [-1, 1]) for (const e of [-1, 1]) amalaka(out, [c[0] + g * m * 0.8, c[1] + e * m * 0.8, a + h * 0.74], m * 0.17, h * 0.24, stucco, 8, near ? [24, 6] : [12, 5]);
    if (k < tiers - 1) for (const d of TURN) {
      arch(out, c, d, r * 1.04, a + h * 0.36, r * 0.2, stucco, 1.2);
      arch(out, c, d, r * 1.045, a + h * 0.34, r * 0.135, hollow, 1.2);
      if (near) K.statue(out, c[0] + d[0] * r * 1.07, c[1] + d[1] * r * 1.07, a + h * 0.14, h * 0.4, seed + k * 5 + d[0], { yaw: Math.atan2(d[1], d[0]), mats: [stucco, stucco] });
    }
  }
  const r = R(1);
  turned(out, [...c, zt - 0.05], [[0, r * 0.95, 1], [H * 0.012, r * 0.95, 1], [H * 0.013, r * 0.72, 1], [H * 0.03, r * 0.72, 1]], worn, [24, 3]);
  amalaka(out, [...c, zt + H * 0.026], r * 1.22, H * 0.042, stucco, 20, [60, 9]);
  stupa(out, [...c, zt + H * 0.064], r * 0.68, stucco, true);
  turned(out, [...c, zt + H * 0.064 + r * 1.92], [[0, r * 0.07, 1], [r * 0.2, r * 0.13], [r * 0.36, r * 0.05], [r * 0.62, 0, 1]], K.gold, [10, 8]);
};

/** A temple's plinth: rows of niches between bold mouldings, as Temple 3 and Temple 12 still show, and its parapet. */
const plinth = (out, c, z, half, h, rows, w) => {
  around(out, c, [[half + 0.9, z], [half + 0.9, z + 0.4], [half + 0.5, z + 0.5], [half + 0.5, z + 0.8], [half + 0.75, z + 0.9], [half + 0.4, z + 1.15]], brickPale);
  const z1 = z + 1.1;
  for (const k of range(rows)) {
    const a = mix(z1, z + h, k / rows);
    const d = (z + h - z1) / rows;
    around(out, c, [[half, a], [half, a + d * 0.82]], niches(a, d * 0.82, w * (1 - 0.12 * k), 0.16));
    around(out, c, [[half, a + d * 0.82], [half + 0.4, a + d * 0.85], [half + 0.45, a + d * 0.92], [half, a + d]], stucco);
  }
  around(out, c, [[half + 0.05, z + h], [half + 0.05, z + h + 0.8], [half - 0.35, z + h + 0.8], [half - 0.35, z + h]], worn);
  block(out, c[0] - half * 0.92, c[0] + half * 0.92, c[1] - half * 0.92, c[1] + half * 0.92, z + h - 0.3, z + h + 0.02, paving);
};

/** A broad stair up a plinth's east side, between stepped cheeks. */
const stair = (out, x, y, half, h) => {
  const n = Math.round(h / 0.3);
  const run = 0.42;
  for (const k of range(n)) block(out, x - 1, x + (n - k) * run, y - half, y + half, (k * h) / n, ((k + 1) * h) / n, worn);
  for (const g of [-1, 1]) for (const k of range(5)) block(out, x - 1, x + ((5 - k) * n * run) / 5 + 0.5, y + g * half, y + g * (half + 0.9), 0, ((k + 1) * h) / 5 + 0.5, stucco);
};

/** A four-sided tiled roof from the eaves up to a ridge or point. */
const hip = (out, x0, x1, y0, y1, z, rise, over) => {
  const a = [x0 - over, x1 + over, y0 - over, y1 + over];
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const s = Math.min(x1 - x0, y1 - y0) / 2 - 0.2;
  const b = [Math.min(cx, x0 + s), Math.max(cx, x1 - s), Math.min(cy, y0 + s), Math.max(cy, y1 - s)];
  const q = (p, outward, along) => out.push(tag(I.face({ points: p, outward, along }), tile));
  q([[a[0], a[2], z], [a[1], a[2], z], [b[1], b[2], z + rise], [b[0], b[2], z + rise]], [0, -1, 1], [1, 0, 0]);
  q([[a[0], a[3], z], [a[1], a[3], z], [b[1], b[3], z + rise], [b[0], b[3], z + rise]], [0, 1, 1], [1, 0, 0]);
  q([[a[0], a[2], z], [a[0], a[3], z], [b[0], b[3], z + rise], [b[0], b[2], z + rise]], [-1, 0, 1], [0, 1, 0]);
  q([[a[1], a[2], z], [a[1], a[3], z], [b[1], b[3], z + rise], [b[1], b[2], z + rise]], [1, 0, 1], [0, 1, 0]);
  block(out, a[0], a[1], a[2], a[3], z - 0.14, z, stucco);
};

/** Tiled pent eaves round a storey, with the beam ends under them. */
const pent = (out, x0, x1, y0, y1, z, over, drop) => {
  for (const [a, b, d] of [[[x0, y0], [x1, y0], [0, -1]], [[x0, y1], [x1, y1], [0, 1]], [[x0, y0], [x0, y1], [-1, 0]], [[x1, y0], [x1, y1], [1, 0]]]) {
    const t = d[0] ? [0, over] : [over, 0];
    const p = [[a[0] - t[0] + d[0] * over, a[1] - t[1] + d[1] * over, z - drop], [b[0] + t[0] + d[0] * over, b[1] + t[1] + d[1] * over, z - drop], [b[0], b[1], z], [a[0], a[1], z]];
    out.push(tag(I.face({ points: p, outward: [...d, 1], along: [-d[1], d[0], 0] }), tile));
    out.push(tag(I.face({ points: p.map(([x, y, h]) => [x, y, h - 0.12]), outward: [-d[0], -d[1], -1], along: [-d[1], d[0], 0] }), timber));
    out.push(tag(I.face({ points: [p[0], p[1], [p[1][0], p[1][1], p[1][2] - 0.12], [p[0][0], p[0][1], p[0][2] - 0.12]], outward: [...d, 0], along: [-d[1], d[0], 0] }), stucco));
  }
};

const STAGE = 3.3;
/**
 * A monastery, its door to the west: two stages of brick with small windows, two of pillared gallery behind carved
 * balustrades, every stage with its own tiled eave, a tiled roof round the open court, turrets at the corners and a tower
 * over the gate. `fine` adds what shows only close to.
 */
const monastery = (out, x0, y0, wide, deep, seed, { fine = false } = {}) => {
  const x1 = x0 + wide;
  const y1 = y0 + deep;
  const cell = 7.5;
  const ym = (y0 + y1) / 2;
  block(out, x0 - 0.7, x1 + 0.7, y0 - 0.7, y1 + 0.7, 0, 0.5, brickPale);
  block(out, x0 - 0.4, x1 + 0.4, y0 - 0.4, y1 + 0.4, 0.5, 1.0, brick);
  const walls = [[[x0, y1], [x0, y0], [-1, 0]], [[x0, y0], [x1, y0], [0, -1]], [[x1, y1], [x0, y1], [0, 1]]];
  const z0 = 1;
  const z2 = z0 + 2 * STAGE;
  const z4 = z0 + 4 * STAGE;
  const set = 1.5;
  // Four wings round the court; the upper two stages stand back behind a gallery.
  const wings = (s, a, b, mat) => {
    block(out, x0 + s, x0 + cell, y0 + s, y1 - s, a, b, mat);
    block(out, x1 - cell, x1 - s, y0 + s, y1 - s, a, b, mat);
    block(out, x0 + s, x1 - s, y0 + s, y0 + cell, a, b, mat);
    block(out, x0 + s, x1 - s, y1 - cell, y1 - s, a, b, mat);
  };
  wings(0, z0, z2, brick);
  wings(set, z2, z4, worn);
  block(out, x0 + cell, x1 - cell, y0 + cell, y1 - cell, 0, 0.6, paving);
  pent(out, x0, x1, y0, y1, z0 + STAGE, 0.9, 0.45);
  for (const [a, b, d] of walls) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.round(L / 3);
    const at = (f, o, z) => [mix(a[0], b[0], f) + d[0] * o, mix(a[1], b[1], f) + d[1] * o, z];
    const quad = (f, w, z, h, o, mat) => {
      const e = w / L / 2;
      const p = fine ? [at(f - e, o, z), at(f + e, o, z), at(f + e, o, z + h * 0.62), at(f + e * 0.5, o, z + h * 0.84), at(f, o, z + h), at(f - e * 0.5, o, z + h * 0.84), at(f - e, o, z + h * 0.62)] : [at(f - e, o, z), at(f + e, o, z), at(f + e, o, z + h), at(f - e, o, z + h)];
      out.push(tag(I.face({ points: p, outward: [...d, 0], along: [-d[1], d[0], 0] }), mat));
    };
    const front = d[0] < 0;
    for (const s of range(2)) for (const k of range(n)) {
      const f = (k + 0.5) / n;
      if (front && Math.abs(f - 0.5) * L < 6.5) continue;
      const z = z0 + s * STAGE + 1.1;
      quad(f, 1.15, z - 0.12, 1.65, 0.03, stucco);
      quad(f, 0.8, z, 1.35, 0.05, gloom);
    }
    // The pillared galleries: posts, rail and the dark doors of the cells behind.
    const m = Math.round(L / 2.4);
    for (const s of [2, 3]) {
      const z = z0 + s * STAGE;
      for (const k of range(m + 1)) {
        const [px, py] = at(k / m, -0.2, 0);
        turned(out, [px, py, z], [[0, 0.19, 1], [0.3, 0.19, 1], [0.34, 0.12, 1], [STAGE * 0.8, 0.11, 1], [STAGE * 0.84, 0.2, 1], [STAGE * 0.95, 0.24, 1]], timber, fine ? [10, 5] : [6, 5]);
      }
      for (const k of range(m)) quad((k + 0.5) / m, 0.95, z + 0.05, 2.1, 0.03 - set, gloom);
      const rail = (lo, hi, mat) => {
        const p = at(0, -0.28, lo);
        const q = at(1, -0.16, hi);
        block(out, p[0], q[0], p[1], q[1], lo, hi, mat);
      };
      rail(z + 0.12, z + 0.9, { ...stucco, depth: 0.08, relief: (u, v) => (Math.abs(((u / 0.5) % 1 + 1) % 1 - 0.5) < 0.2 && v > z + 0.28 && v < z + 0.72 ? 0 : 0.08) });
      rail(z + STAGE - 0.3, z + STAGE - 0.02, stucco);
      rail(z - 0.1, z + 0.12, stucco);
    }
  }
  pent(out, x0 - 0.1, x1 + 0.1, y0 - 0.1, y1 + 0.1, z2 + 0.02, 0.9, 0.45);
  pent(out, x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 + 0.05, z2 + STAGE, 0.9, 0.4);
  // The main roof: one tiled slope out, one in to the court, mitred at the corners.
  const O = 1.1;
  const r0 = [x0 - O, x1 + O, y0 - O, y1 + O];
  const mid = cell / 2;
  const r1 = [x0 + mid, x1 - mid, y0 + mid, y1 - mid];
  const r2 = [x0 + cell + 1.6, x1 - cell - 1.6, y0 + cell + 1.6, y1 - cell - 1.6];
  const zr = z4 + 2.5;
  const ring = (a, za, b, zb, s) => {
    for (const [i, j, d] of [[0, 2, [0, -1]], [0, 3, [0, 1]]]) out.push(tag(I.face({ points: [[a[0], a[j], za], [a[1], a[j], za], [b[1], b[j], zb], [b[0], b[j], zb]], outward: [d[0] * s, d[1] * s, 2], along: [1, 0, 0] }), tile));
    for (const [j, d] of [[0, -1], [1, 1]]) out.push(tag(I.face({ points: [[a[j], a[2], za], [a[j], a[3], za], [b[j], b[3], zb], [b[j], b[2], zb]], outward: [d * s, 0, 2], along: [0, 1, 0] }), tile));
  };
  ring(r0, z4 - 0.25, r1, zr, 1);
  ring(r2, z4 - 0.25, r1, zr, -1);
  for (const [a, b, d] of walls) {
    const t = [-d[1], d[0]];
    const p = [a[0] + d[0] * O, a[1] + d[1] * O];
    const q = [b[0] + d[0] * O, b[1] + d[1] * O];
    const e = [Math.sign(b[0] - a[0]) * O, Math.sign(b[1] - a[1]) * O];
    const pts = [[p[0] - e[0], p[1] - e[1]], [q[0] + e[0], q[1] + e[1]]];
    out.push(tag(I.face({ points: [[...pts[0], z4 - 0.25], [...pts[1], z4 - 0.25], [...pts[1], z4 - 0.45], [...pts[0], z4 - 0.45]], outward: [...d, 0], along: [...t, 0] }), stucco));
    const w = [[a[0] + e[0] * 1.4 - d[0] * set, a[1] + e[1] * 1.4 - d[1] * set], [b[0] - e[0] * 1.4 - d[0] * set, b[1] - e[1] * 1.4 - d[1] * set]];
    out.push(tag(I.face({ points: [[...pts[0], z4 - 0.45], [...pts[1], z4 - 0.45], [...w[1], z4], [...w[0], z4]], outward: [0, 0, -1], along: [...t, 0] }), gloom));
  }
  // Ridge tiles, and a turret over each corner: an open room under two roofs and a pot.
  for (const y of [r1[2], r1[3]]) block(out, r1[0], r1[1], y - 0.16, y + 0.16, zr - 0.05, zr + 0.22, stucco);
  for (const x of [r1[0], r1[1]]) block(out, x - 0.16, x + 0.16, r1[2], r1[3], zr - 0.05, zr + 0.22, stucco);
  for (const [tx, ty] of [[x0 + 3.4, y0 + 3.4], [x0 + 3.4, y1 - 3.4], [x1 - 3.4, y0 + 3.4], [x1 - 3.4, y1 - 3.4]]) {
    const w = 2.5;
    block(out, tx - w, tx + w, ty - w, ty + w, z4 - 0.4, z4 + 2.2, worn);
    block(out, tx - w + 0.5, tx + w - 0.5, ty - w + 0.5, ty + w - 0.5, z4 + 2.2, z4 + 4.5, gloom);
    for (const i of range(4)) for (const [a, b] of [[i / 3, 0], [i / 3, 1], [0, i / 3], [1, i / 3]]) {
      const px = mix(tx - w + 0.2, tx + w - 0.2, a);
      const py = mix(ty - w + 0.2, ty + w - 0.2, b);
      block(out, px - 0.13, px + 0.13, py - 0.13, py + 0.13, z4 + 2.2, z4 + 4.5, stucco);
    }
    hip(out, tx - w, tx + w, ty - w, ty + w, z4 + 4.6, 1.1, 0.7);
    block(out, tx - 1.5, tx + 1.5, ty - 1.5, ty + 1.5, z4 + 5, z4 + 6.3, worn);
    hip(out, tx - 1.5, tx + 1.5, ty - 1.5, ty + 1.5, z4 + 6.3, 2.5, 0.55);
    turned(out, [tx, ty, z4 + 8.4], [[0, 0.2, 1], [0.2, 0.34], [0.5, 0.3], [0.65, 0.1], [0.8, 0.18], [1.5, 0, 1]], K.gold, [10, 8]);
  }
  // The gate: a porch standing forward of the wall, a tall corbelled arch, steps, and a shrine tower over it.
  const px = x0 - 3.6;
  block(out, px, x0, ym - 5.4, ym + 5.4, 0, z2 + 0.4, brickPale);
  for (const g of [-1, 1]) for (const e of [5.1, 2.9]) block(out, px - 0.35, px, ym + g * e - 0.35, ym + g * e + 0.35, 0.4, z2 + 0.2, stucco);
  for (const [z, o] of [[z0 - 0.1, 0.5], [z0 + STAGE + 1.2, 0.35], [z2, 0.6], [z2 + 0.35, 0.8]]) block(out, px - o, x0, ym - 5.4 - o, ym + 5.4 + o, z, z + 0.26, stucco);
  const door = (w, h, o, mat) => out.push(tag(I.face({ points: [[px - o, ym - w, 0.6], [px - o, ym + w, 0.6], [px - o, ym + w, h * 0.66], [px - o, ym + w * 0.55, h * 0.86], [px - o, ym, h], [px - o, ym - w * 0.55, h * 0.86], [px - o, ym - w, h * 0.66]], outward: [-1, 0, 0], along: [0, 1, 0] }), mat));
  door(2.2, 5.0, 0.05, stucco);
  door(1.6, 4.5, 0.09, gloom);
  for (const g of [-1, 1]) K.statue(out, px - 0.35, ym + g * 4, 1.4, 2.2, seed + g, { yaw: Math.PI, mats: [stucco, stucco] });
  for (const k of range(4)) block(out, px - 0.5 - (4 - k) * 0.4, px, ym - 2.8, ym + 2.8, k * 0.2, (k + 1) * 0.2, worn);
  spire(out, [x0 + 0.4, ym], z2 + 0.6, 3.5, 17 + 3 * rnd(seed, 1), 5, { near: fine, body: 0.22, seed });
};

/** A monk: shaven, an ochre robe to the ankle over the left shoulder, the right arm bare. Standing about 1.65 m, or seated. */
const monk = (out, x, y, z, yaw, seed, { near = false, sit = false } = {}) => {
  const r = (k) => rnd(seed, k);
  const T = K.placed([x, y, z], yaw, 0.95 + 0.11 * r(1));
  const robe = robes[Math.floor(r(2) * 4)];
  const mesh = near ? [22, 18] : [9, 8];
  const fine = near ? [10, 6] : [5, 3];
  const step = sit ? 0 : 0.06 + 0.07 * r(3);
  const low = sit ? 0.62 : 0;
  const lift = ([a, b, c]) => T([a, b, c - low]);
  if (sit) K.loft(out, T, [[0.1, 0, 0, 0.36, 0.44], [0.1, 0, 0.1, 0.36, 0.45], [0.04, 0, 0.22, 0.24, 0.3], [0, 0, 0.36, 0.13, 0.18]], robe, { mesh });
  else {
    for (const s of [-1, 1]) K.limb(out, T([s * step - 0.02, s * 0.08, 0.04]), T([s * step + 0.16, s * 0.08, 0.035]), 0.045, 0.035, K.skin, fine);
    K.loft(out, T, [[0, 0, 0.07, 0.13 + step, 0.19], [0, 0, 0.3, 0.15 + step * 0.5, 0.19], [0, 0, 0.75, 0.15, 0.195], [0, 0, 0.98, 0.12, 0.16]], robe, { mesh });
  }
  K.loft(out, lift, [[0, 0, 0.9, 0.125, 0.165], [0, 0, 1.12, 0.125, 0.165], [0.01, 0, 1.3, 0.135, 0.2], [0.01, 0.01, 1.4, 0.085, 0.13], [0.01, 0, 1.46, 0.055, 0.06]], robe, { mesh });
  K.limb(out, lift([0, 0, 1.42]), lift([0.015, 0, 1.52]), 0.05, 0.05, K.skin, fine);
  K.loft(out, lift, [[0.02, 0, 1.48, 0.05, 0.05], [0.025, 0, 1.54, 0.09, 0.075], [0.01, 0, 1.62, 0.1, 0.083], [0, 0, 1.69, 0.065, 0.055], [0, 0, 1.71, 0, 0]], K.skin, { mesh: near ? [16, 12] : [7, 6] });
  // Left arm in the folds of the robe, right arm bare.
  const L = lift([0.07, 0.24, 1.08]);
  K.limb(out, lift([0, 0.17, 1.35]), L, 0.07, 0.075, robe, fine);
  K.limb(out, L, lift([0.17, 0.1, 1.02]), 0.065, 0.05, robe, fine);
  if (!sit) K.loft(out, lift, [[0.05, 0.25, 0.62, 0.03, 0.05], [0.07, 0.25, 0.85, 0.055, 0.06], [0.07, 0.24, 1.08, 0.07, 0.075]], robe, { mesh: near ? [10, 8] : [6, 4] });
  const el = lift([-0.02, -0.25, 1.1]);
  K.limb(out, lift([0.01, -0.19, 1.36]), el, 0.048, 0.04, K.skin, fine);
  K.limb(out, el, lift(r(4) > 0.5 ? [0.18, -0.08, 1.12] : [0.08, -0.23, 0.87]), 0.037, 0.028, K.skin, fine);
};

/** The same monk close to, the robe over both shoulders as it is worn out of doors: one closed cloth from neck to hem. `point` lifts an arm. */
const elder = (out, x, y, z, yaw, seed, { point = false } = {}) => {
  const T = K.placed([x, y, z], yaw, 0.98 + 0.05 * rnd(seed, 1));
  const robe = robes[seed % 4];
  const skin = { base: 0.45 };
  const body = [[0, 0.1, 0.18, 0.225], [0, 0.16, 0.175, 0.22], [0, 0.5, 0.155, 0.2], [0, 0.84, 0.16, 0.195], [0, 1.02, 0.128, 0.155], [0.01, 1.16, 0.135, 0.18], [0.012, 1.3, 0.135, 0.215], [0.015, 1.385, 0.105, 0.175], [0.02, 1.435, 0.068, 0.085], [0.025, 1.46, 0.06, 0.066]];
  const along = (v) => {
    const k = Math.min(body.length - 1.000001, Math.max(0, v * (body.length - 1)));
    const i = Math.floor(k);
    const b = (j) => body[Math.max(0, Math.min(body.length - 1, j))];
    return range(4).map((c) => K.catmull(b(i - 1)[c], b(i)[c], b(i + 1)[c], b(i + 2)[c], k - i));
  };
  // Folds hang from the waist and deepen toward the hem; above it they sweep over the back to the left shoulder.
  out.push(tag(I.patch({ at: (u, v) => {
    const a = u * I.TAU;
    const [cx, h, ra, rb] = along(v);
    const low = I.smoothstep(1.02, 0.15, h);
    const high = I.smoothstep(1.0, 1.12, h) * I.smoothstep(1.45, 1.36, h);
    const hang = Math.sin(a * 9 + 1.6 * Math.sin(a * 2 + seed) + h * 1.5) * 0.6 + Math.sin(a * 4 - h * 3 + seed) * 0.5;
    const sweep = Math.sin((h * 1.0 + 0.62 * Math.sin(a)) * -34 + seed);
    const q = (0.004 + 0.018 * low) * hang * (1 - high) + 0.007 * high * sweep;
    return T([cx + (ra + q) * Math.cos(a), (rb + q) * Math.sin(a), h + (h < 0.14 ? 0.015 * Math.sin(a * 3 + seed) : 0)]);
  }, nu: 90, nv: 60 }), robe, [120, 80]));
  // The roll of cloth round the neck.
  out.push(tag(I.patch({ at: (u, v) => {
    const a = u * I.TAU;
    const b = v * I.TAU;
    return T([0.02 + (0.074 + 0.018 * Math.cos(b)) * Math.cos(a), (0.086 + 0.018 * Math.cos(b)) * Math.sin(a), 1.44 - 0.02 * Math.cos(a) + 0.02 * Math.sin(b)]);
  }, nu: 40, nv: 10 }), robe, [40, 10]));
  // Head: shaven, ears, a neck set forward.
  K.limb(out, T([0.015, 0, 1.4]), T([0.03, 0, 1.53]), 0.052, 0.048, skin, [16, 6]);
  K.loft(out, T, [[0.05, 0, 1.475, 0.03, 0.03], [0.05, 0, 1.51, 0.075, 0.06], [0.035, 0, 1.57, 0.093, 0.073], [0.025, 0, 1.635, 0.098, 0.077], [0.02, 0, 1.69, 0.072, 0.06], [0.02, 0, 1.715, 0, 0]], skin, { mesh: [26, 22] });
  for (const g of [-1, 1]) K.loft(out, T, [[0.02, g * 0.077, 1.545, 0.006, 0.006], [0.015, g * 0.083, 1.565, 0.014, 0.01], [0.008, g * 0.088, 1.6, 0.02, 0.011], [0.01, g * 0.082, 1.625, 0.005, 0.005]], skin, { mesh: [10, 8] });
  // Arms in wide sleeves of the same cloth, open at the wrist.
  const sleeve = (pts, radii) => {
    const n = pts.length - 1;
    const on = (v) => {
      const k = Math.min(n - 1e-6, v * n);
      const i = Math.floor(k);
      const at = (j) => Math.max(0, Math.min(n, j));
      return [range(3).map((c) => K.catmull(pts[at(i - 1)][c], pts[i][c], pts[i + 1][c], pts[at(i + 2)][c], k - i)), mix(radii[i], radii[i + 1], k - i)];
    };
    out.push(tag(I.patch({ at: (u, v) => {
      const [c, r] = on(v);
      const ax = I.unit(I.sub(on(Math.min(1, v + 0.02))[0], on(Math.max(0, v - 0.02))[0]));
      const p = I.unit(I.cross(ax, [0.3, 0.9, 0.2]));
      const w = u * I.TAU;
      const q = r * (1 + 0.1 * v * Math.sin(w * 5 + v * 5 + seed));
      return T(I.add(c, I.add(I.mul(p, q * Math.cos(w)), I.mul(I.cross(ax, p), q * Math.sin(w)))));
    }, nu: 36, nv: 18 }), robe, [40, 22]));
  };
  const hand = (a, b) => K.limb(out, T(a), T(b), 0.032, 0.018, skin, [12, 6]);
  sleeve([[0.01, 0.15, 1.36], [0, 0.23, 1.26], [-0.01, 0.262, 1.08], [0.1, 0.235, 0.97], [0.2, 0.15, 0.96]], [0.05, 0.068, 0.064, 0.075, 0.07]);
  hand([0.18, 0.16, 0.965], [0.27, 0.08, 0.96]);
  if (point) {
    sleeve([[0.01, -0.15, 1.36], [0.08, -0.215, 1.31], [0.24, -0.21, 1.3], [0.38, -0.18, 1.36]], [0.05, 0.066, 0.07, 0.085]);
    K.limb(out, T([0.32, -0.19, 1.35]), T([0.5, -0.16, 1.43]), 0.034, 0.026, skin, [12, 6]);
    hand([0.5, -0.16, 1.43], [0.64, -0.14, 1.485]);
  } else {
    sleeve([[0.01, -0.15, 1.36], [0, -0.23, 1.26], [-0.01, -0.262, 1.08], [0.1, -0.235, 0.97], [0.2, -0.15, 0.96]], [0.05, 0.068, 0.064, 0.075, 0.07]);
    hand([0.18, -0.16, 0.965], [0.27, -0.06, 0.975]);
  }
  // Heels and bare feet under the hem.
  for (const g of [-1, 1]) {
    K.limb(out, T([-0.1, g * 0.095, 0.045]), T([0.15, g * 0.11, 0.035]), 0.046, 0.036, skin, [14, 6]);
    K.limb(out, T([-0.085, g * 0.095, 0.05]), T([-0.05, g * 0.09, 0.2]), 0.036, 0.04, skin, [12, 5]);
  }
};


const M1 = [19, 62];
const TEMPLES = [
  { c: [-36, 98] },
  { c: [-43, 206] },
  { c: [-36, 302] },
  { c: [-34, 384] },
];

export const scene = ({ res = 2 } = {}) => {
  const D = 100;
  const cam = I.perspective({ eye: EYE, target: [EYE[0] + VIEW[0] * D, EYE[1] + VIEW[1] * D, EYE[2]], scale: FOCAL / D, offset: [WIDTH / 2, HORIZON], width: WIDTH, height: HEIGHT });
  // The mist as it lies once the sun has thinned it; `toneAt` thickens it toward dawn.
  const fog = M.heightFog({ eye: EYE, density: 0.0046, height: 7.5, haze: 0.0005, start: 48 });
  const solids = [];

  // Temple 3: two stages of terrace, towers at the corners, and the spire.
  const t3 = TEMPLES[0].c;
  plinth(solids, t3, 0, 16.5, 6.6, 2, 1.9);
  plinth(solids, t3, 6.6, 12.2, 4.4, 1, 1.9);
  for (const g of [-1, 1]) for (const e of [-1, 1]) {
    const c = [t3[0] + g * 15.4, t3[1] + e * 15.4];
    plinth(solids, c, 0, 3.0, 6.9, 2, 1.5);
    spire(solids, c, 6.9, 2.7, 13, 5, { near: true, body: 0.25, seed: 40 + g + e * 3 });
  }
  spire(solids, t3, 11, 7.4, 31, 7, { near: true, body: 0.22, seed: 60 });
  // The great temples to the north, facing the avenue.
  for (const [i, half, h, w, R, H, q, Q, n] of [[1, 24, 8.6, 2.4, 10.4, 45, 4, 18, 8], [2, 17, 7, 2.2, 7.6, 33, 3, 13.5, 7], [3, 15, 6, 2.2, 6.6, 29, 2.6, 12, 7]]) {
    const { c } = TEMPLES[i];
    plinth(solids, c, 0, half, h, 2, w);
    stair(solids, c[0] + half, c[1], 4, h);
    for (const g of [-1, 1]) for (const e of [-1, 1]) spire(solids, [c[0] + g * half * 0.79, c[1] + e * half * 0.79], h, q, Q, 5, { body: 0.25 });
    spire(solids, c, h, R, H, n, { body: 0.2 });
  }

  // The monasteries up the east side.
  let y = M1[1];
  for (const k of range(7)) {
    const deep = [54, 50, 48, 52, 50, 48, 50][k];
    monastery(solids, M1[0] + [0, 0.8, 0.3, 1, 0, 0.6, 0.2][k], y, [62, 46, 46, 48, 44, 46, 46][k], deep, 200 + k * 7, { fine: k < 2 });
    y += deep + 4.5;
  }

  // Votive stupas crowded round the foot of Temple 3.
  const placedAt = [];
  for (let k = 0; placedAt.length < 74 && k < 4000; k++) {
    const sx = t3[0] + mix(-27, 25, rnd(k, 301));
    const sy = t3[1] + mix(-23.5, 24, rnd(k, 302));
    const r = 0.55 + 1.15 * Math.pow(rnd(k, 303), 2.2);
    if (Math.max(Math.abs(sx - t3[0]), Math.abs(sy - t3[1])) < 20.4 + r) continue;
    if (placedAt.some(([a, b, q]) => Math.hypot(a - sx, b - sy) < (q + r) * 1.35 + 0.35)) continue;
    placedAt.push([sx, sy, r]);
    const m = rnd(k, 304) > 0.4 ? stucco : brickPale;
    const h = r * (0.5 + 0.7 * rnd(k, 305));
    block(solids, sx - 1.3 * r, sx + 1.3 * r, sy - 1.3 * r, sy + 1.3 * r, 0, h * 0.2, brickPale);
    block(solids, sx - 1.12 * r, sx + 1.12 * r, sy - 1.12 * r, sy + 1.12 * r, h * 0.2, h * 0.86, m);
    block(solids, sx - 1.25 * r, sx + 1.25 * r, sy - 1.25 * r, sy + 1.25 * r, h * 0.86, h, stucco);
    if (r > 0.8) for (const d of TURN) arch(solids, [sx, sy], d, 1.14 * r, h * 0.4, r * 0.32, gloom, 0.9);
    stupa(solids, [sx, sy, h], r, m, true);
  }

  // The lotus pool below: brick steps down to the water.
  const [px0, px1, py0, py1] = POOL;
  const steps = 5;
  for (const k of range(steps)) {
    const z = WATER - 0.1;
    const top = WATER + ((k + 1) * -WATER) / steps - (k === steps - 1 ? -0.14 : 0);
    const w = k === steps - 1 ? 1 : 0.5;
    const i = -0.45 * k;
    block(solids, px0 + i - w, px0 + i, py0 + i - w, py1 - i + w, z, top, brickPale);
    block(solids, px1 - i, px1 - i + w, py0 + i - w, py1 - i + w, z, top, brickPale);
    block(solids, px0 + i, px1 - i, py1 - i, py1 - i + w, z, top, brickPale);
  }
  // A dark wet line where the steps meet the water.
  for (const [x0, x1, v0, v1] of [[px0, px1, py1 - 0.06, py1], [px1 - 0.06, px1, py0 - 6, py1], [px0, px0 + 0.06, py0 - 6, py1]]) block(solids, x0, x1, v0, v1, WATER - 0.1, WATER + 0.17, { base: 0.75 });
  let leaves = 0;
  for (let k = 0; leaves < 230 && k < 9000; k++) {
    const x = mix(px0 + 0.8, px1 - 0.8, rnd(k, 601));
    const v = mix(py0, py1 - 0.7, rnd(k, 602));
    if (M.fbm(x / 8, v / 6, { octaves: 2, seed: 83 }) < 0.6) continue;
    leaves++;
    const r = 0.3 + 0.3 * rnd(k, 603);
    const a0 = rnd(k, 604) * I.TAU;
    const up = rnd(k, 607) > 0.6 ? 0.35 * rnd(k, 605) : 0.02;
    solids.push(tag(I.face({ points: range(13).map((i) => { const a = a0 + mix(0.2, I.TAU - 0.2, i / 12); return [x + r * Math.cos(a), v + r * Math.sin(a), WATER + 0.03 + up]; }).concat([[x, v, WATER + 0.03 + up]]), outward: [0, 0, 1], along: [1, 0, 0] }), { base: 0.52 }));
    if (rnd(k, 606) > 0.72) {
      const c = [x + r * 0.4, v, WATER + 0.35 + up];
      K.limb(solids, [c[0], c[1], WATER], c, 0.02, 0.02, K.bark, [4, 1]);
      for (const [n, tilt, L] of [[8, 1.0, 0.32], [7, 0.5, 0.32]]) for (const j of range(n)) {
        const a = ((j + n * 0.5) / n) * I.TAU;
        solids.push(tag(I.patch({ at: (u, w) => {
          const q = 0.1 * Math.sin(Math.PI * Math.pow(w, 0.75)) * (u - 0.5) * 2;
          const d = 0.03 + L * w * Math.sin(tilt);
          return [c[0] + d * Math.cos(a) - q * Math.sin(a), c[1] + d * Math.sin(a) + q * Math.cos(a), c[2] + L * w * Math.cos(tilt)];
        }, nu: 2, nv: 4 }), { base: 0.02, thin: 0.3 }, [2, 4]));
      }
    }
  }

  // Mango groves west of the temples, about the pool and beyond the monasteries, and a few palmyras.
  const trees = [[-62, 72, 13, 8, 1], [-70, 96, 15, 9, 2], [-66, 122, 14, 8, 3], [-58, 150, 13, 7.5, 4], [-84, 140, 16, 9, 5], [-86, 178, 15, 9, 6], [-90, 222, 16, 9.5, 7], [-76, 256, 14, 8, 8], [-70, 280, 13, 8, 9], [-66, 330, 14, 8, 10], [-72, 356, 14, 8, 11], [-12, 452, 15, 9, 12], [8, 460, 14, 8, 13], [-34, 448, 14, 8.5, 14], [-52, 430, 15, 9, 15], [-104, 110, 16, 9, 16]];
  trees.forEach(([x, v, h, w, q]) => K.tree(solids, x, v, 0, h, w, q * 19 + 5, { clear: 0.24, near: v < 125, far: v > 240 }));
  K.palmyra(solids, -57, 88, 18, 41);
  K.palmyra(solids, -61, 110, 20, 43);
  K.palmyra(solids, -73, 190, 19, 47);
  K.tree(solids, -8.6, 136, 0, 14, 6.4, 91, { clear: 0.4, near: true });

  // The edge of the plain: village groves a kilometre off and more, mere shapes in the haze.
  for (const k of range(44)) {
    const a = mix(-0.66, 0.6, (k + 0.6 * rnd(k, 801)) / 44);
    const d = 620 + 900 * rnd(k, 802);
    K.tree(solids, d * Math.sin(a), d * Math.cos(a), 0, 13 + 7 * rnd(k, 803), 12 + 7 * rnd(k, 804), 400 + k, { clear: 0.12, far: true });
  }

  // Monks: a file going up the avenue two by two, others coming, some walking round Temple 3, a class seated by the tree.
  for (const k of range(17)) for (const g of [0, 1]) monk(solids, 3.4 + g * 1.7 + 0.35 * (rnd(k, 700 + g) - 0.5), 57 + k * 3.1 + 0.7 * rnd(k, 702 + g), 0, Math.PI / 2 + (rnd(k, 704 + g) - 0.5) * 0.24, 900 + k * 2 + g);
  const free = [];
  for (let k = 0; free.length < 62 && k < 3000; k++) {
    const x = mix(-14, 15.5, rnd(k, 711));
    const v = 52 + 230 * Math.pow(rnd(k, 712), 1.5);
    if (Math.abs(x - 4.3) < 2.4 && v < 110) continue;
    if (v > 74 && v < 124 && x < -8.4) continue;
    if (Math.hypot(x + 8.6, v - 132) < 8 || (x > 12.4 && v > 78 && v < 100)) continue;
    if (free.some(([a, b]) => Math.hypot(a - x, b - v) < 1)) continue;
    free.push([x, v]);
    monk(solids, x, v, 0, rnd(k, 713) * 6.28, 1200 + k);
    if (rnd(k, 714) > 0.55) monk(solids, x + 0.8, v + 0.35, 0, rnd(k, 713) * 6.28 + 2.6, 1300 + k);
  }
  for (const k of range(26)) {
    const ring = k % 2 ? 4.4 : 3.2;
    const a = mix(-2.75, -0.1, (k + 0.5) / 26);
    monk(solids, -7.4 + ring * Math.cos(a), 130 + ring * Math.sin(a), 0, a + Math.PI, 1500 + k, { sit: true });
  }
  block(solids, -8.5, -6.5, 130, 131.6, 0, 0.6, worn);
  monk(solids, -7.5, 130.6, 0.6, -Math.PI / 2, 1601, { sit: true });
  for (const k of range(9)) monk(solids, -33 + k * 2.1 + rnd(k, 720), py1 + 2.0 + rnd(k, 721) * 0.9, 0, k % 3 ? Math.PI : 0.2, 1700 + k);

  // The terrace underfoot, at the right: its parapet, and two monks looking out.
  const FLOOR = 14.9;
  const edge = 12.4;
  block(solids, 4.2, 30, edge, edge + 0.5, FLOOR, FLOOR + 0.42, stucco);
  block(solids, 4.05, 30, edge - 0.1, edge + 0.6, FLOOR + 0.42, FLOOR + 0.56, worn);
  block(solids, 4.2, 4.7, 4, edge + 0.5, FLOOR, FLOOR + 0.42, stucco);
  block(solids, 4.05, 4.8, 4, edge + 0.6, FLOOR + 0.42, FLOOR + 0.56, worn);
  block(solids, 4.2, 30, 4, edge + 0.5, FLOOR - 4, FLOOR, paving);
  elder(solids, 5.8, 11.3, FLOOR, Math.PI * 0.86, 30, { point: true });
  elder(solids, 6.6, 11.45, FLOOR, Math.PI * 0.8, 35);

  const casters = solids.filter((s) => !(s.point && s.point(0.5, 0.5)[0][1] > 560));
  // Paved avenue and precinct, trodden earth beyond, out to the horizon; all of it open over the pool.
  const ground = (x0, x1, v0, v1, z, mat, mesh) => solids.push(tag(I.patch({ at: (u, v) => [mix(x0, x1, u), mix(v0, v1, v * v), z], nu: 4, nv: 4 }), mat, mesh));
  const e = 2.9;
  const [a0, a1, b1] = [px0 - e, px1 + e, py1 + e];
  ground(a1, 19, 30, 440, 0, paving, [12, 60]);
  ground(-64, a1, b1, 128, 0, paving, [20, 20]);
  ground(-900, a0, 30, b1, -0.03, turf, [60, 10]);
  ground(-64, a1, 128, 440, -0.02, turf, [20, 50]);
  ground(-1400, -64, b1, 440, -0.03, turf, [60, 60]);
  ground(19, 300, 30, 440, -0.03, turf, [30, 50]);
  ground(-2600, 2600, 440, 5200, -0.04, turf, [80, 80]);
  solids.push(tag(I.face({ points: [[px0 - 3, py0 - 8, WATER], [px1 + 3, py0 - 8, WATER], [px1 + 3, py1 + 3, WATER], [px0 - 3, py1 + 3, WATER]], outward: [0, 0, 1], along: [1, 0, 0] }), water));

  const S = K.stage({
    solids, casters, cam, focal: FOCAL, res, fog, level: WATER, mirror: [0.42, 0.56], streak: 5,
    cloud: (d) => {
      const span = 1 / Math.max(0.06, d[2] + 0.06);
      return I.smoothstep(0.46, 0.8, M.fbm(d[0] * span * 0.9 + 3, d[1] * span * 1.5 + 4, { octaves: 5, seed: 35 }));
    },
    ripple: (x, v) => [0.006 * (M.fbm(x * 0.9, v * 2, { octaves: 3, seed: 91 }) - 0.5) * 2, 0.005 * (M.fbm(x * 1.2, v * 1.4, { octaves: 2, seed: 92 }) - 0.5) * 2],
  });
  // Light even what the haze swallows whole, so that it prints as mist and not as bare paper.
  for (const B of [S.front, S.back]) {
    const all = [];
    for (let i = 0; i < B.albedo.length; i++) if (B.albedo[i] > 0) all.push(i);
    B.list = Int32Array.from(all);
  }
  S.clear = [S.front.through, S.back.through];
  return S;
};

/** How thick the mist lies, as a multiple of what is left of it late in the morning. */
const mist = (hours) => mix(4.8, 1, I.smoothstep(6.4, 10.6, hours));

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { light, altitude } = K.sunAt(hours, LATITUDE, DECLINATION);
  const low = I.smoothstep(22, 1, altitude);
  // Twice the mist is the square of what comes through it.
  const k = mist(hours);
  [S.front.through, S.back.through] = S.clear.map((t) => t.map((x) => Math.pow(x, k)));
  return K.lit(S, {
    light,
    sun: 1.12 * I.smoothstep(-0.8, 7, altitude) * mix(0.68, 1, I.smoothstep(46, 16, altitude)),
    ambient: mix(0.42, 0.4, low),
    lamp: 0,
    fog: mix(0.1, 0.15, low),
    deep: 0.5,
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * light[0] + d[1] * light[1]);
      const high = I.smoothstep(0, 0.36, d[2]);
      return mix(mix(0.1, 0.16, low), mix(0.46, 0.55, low), high) - 0.15 * cloud * I.smoothstep(0.01, 0.14, d[2]) - 0.12 * toward * low;
    },
  }, { size });
};

export const printed = K.printed;
