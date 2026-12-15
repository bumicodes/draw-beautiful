import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The Rajarajesvaram, now called the Brihadeeswara, at Thanjavur as Rajaraja I finished it in 1010, seen from the roof of
// the cloister's south side on a winter day. World units are metres: x east, y north, z up from the court, the origin under
// the middle of the tower.
//
// What follows the standing building: a granite tower on a moulded base some 30 m square, a sheer wall of two storeys
// with gods in niches, thirteen diminishing tiers lined with little square, oblong and horseshoe-fronted shrines, a straight
// pyramid, pairs of bulls at the corners of the neck, an eight-sided dome and a gilt finial; the tall vestibule
// with its side stair and the pillared hall to the east; inscriptions cut over the base; and the cloister round a court of
// 241 by 122 m. Sources disagree on the height: 59.8, 63.4 and 65.8 m are all in print, as are counts of thirteen to sixteen
// storeys. It is drawn 62 m high. How the height is shared out, how many shrines stand on each tier, the mouldings'
// profiles and the hall's length were read from photographs, not from a survey. The little towers over the cloister
// and the trees are guesses, and so are the people. Left out as later work: the bull's pavilion, the shrines of
// Subrahmanya and the Goddess, the pillared porch added before the hall, today's lawns and the fort.

const { range, mix, rnd, tag, block, turned } = K;

export const WIDTH = 640;
export const HEIGHT = 820;
const LATITUDE = 10.78;
const DECLINATION = -19;
const EYE = [62, -62, 8.4];
const BEARING = -43.5;
const FOCAL = 880;
const HORIZON = 622;

const stone = { base: 0.2, tex: "stone" };
const pale = { base: 0.12, tex: "stone" };
const worn = { base: 0.3, tex: "stone" };
const deep = { base: 0.5, tex: "stone" };
const hollow = { base: 0.8 };
const plaster = { base: 0.1, tex: "stucco" };
const paving = { base: 0.22, tex: "paving" };
// The small figures stand in niches and gaps and cast no shadow of their own: there are hundreds, and nobody could see it.
const figures = [{ ...pale }, { base: 0.08, tex: "stucco" }];
const flesh = { ...figures[1] };

const bump = (x, z, a, b) => Math.max(0, 1 - (x / a) ** 2 - (z / b) ** 2);
const cell = (s, w) => s - w * Math.round(s / w);
// Rows of cut letters on the base, and the frieze of rearing lions that closes each storey.
const inscribed = { base: 0.2, tex: "stone", depth: 0.05, relief: (s, z) => {
  const row = z / 0.3;
  const t = row - Math.floor(row);
  return t < 0.18 || t > 0.86 ? 0.05 : 0.05 - 0.034 * I.smoothstep(0.5, 0.62, M.noise(s * 9, Math.floor(row) * 7 + t * 2.4, 12));
} };
const lions = (z0, h) => ({ base: 0.24, depth: 0.16, relief: (s, z) => {
  const x = cell(s, 0.95);
  const t = (z - z0) / h;
  return 0.2 * Math.sqrt(Math.max(bump(x, t - 0.42, 0.26, 0.28), bump(x - 0.24, t - 0.68, 0.14, 0.3), bump(x + 0.2, t - 0.16, 0.07, 0.3), bump(x - 0.16, t - 0.16, 0.07, 0.3)));
} });

// Overlapping scales on the little roofs, leaf scrolls on the dome, and slim pilasters and attendants on the walls behind.
const scaled = { base: 0.12, tex: "stone", depth: 0.05, relief: (s, z) => {
  const row = Math.floor(z / 0.2);
  return 0.05 * (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - (cell(s + (row & 1) * 0.12, 0.24) / 0.13) ** 2 - ((z / 0.2 - row - 0.35) / 0.8) ** 2)));
} };
const leafy = { base: 0.15, tex: "stone", depth: 0.09, relief: (s, z) => 0.1 * I.clamp01(0.5 + 0.9 * Math.sin(s * 7.5 + 1.6 * Math.sin(z * 5)) * Math.sin(z * 6.2 + 1.2 * Math.cos(s * 4.4))) };
const ranks = { base: 0.26, tex: "stone", depth: 0.09, relief: (s, z) => (Math.abs(cell(s, 0.62)) < 0.1 ? 0.1 : 0.02 + 0.05 * M.noise(s * 5, z * 4, 9)) };
/**
 * A god of the wall's niches, `h` metres tall, facing +x: one knee eased, a sash across the hips, four arms and a tall crown.
 * A door guardian's are the same limbs with a club.
 */
const god = (out, x, y, z, h, seed, club = false) => {
  const T = K.placed([x, y, z], 0, h);
  const g = rnd(seed, 1) > 0.5 ? 1 : -1;
  const m = pale;
  const n = flesh;
  const limb = (a, b, ra, rb, mesh = [8, 5]) => K.limb(out, T(a), T(b), ra * h, rb * h, n, mesh);
  K.loft(out, T, [[0, 0, 0, 0.1, 0.17], [0, 0, 0.03, 0.1, 0.17], [0, 0, 0.05, 0.07, 0.13], [0, 0, 0.06, 0, 0]], m, { mesh: [12, 4] });
  limb([0, -g * 0.055, 0.06], [0, -g * 0.05, 0.25], 0.024, 0.034);
  limb([0, -g * 0.05, 0.25], [0, -g * 0.045, 0.45], 0.034, 0.05);
  limb([0.02, g * 0.12, 0.06], [0.06, g * 0.1, 0.25], 0.024, 0.034);
  limb([0.06, g * 0.1, 0.25], [0, g * 0.045, 0.45], 0.034, 0.052);
  K.loft(out, T, [[0, 0, 0.4, 0.05, 0.1], [0, 0, 0.45, 0.066, 0.105], [0, 0, 0.5, 0.05, 0.075], [0, 0, 0.54, 0.046, 0.062], [0, 0, 0.62, 0.062, 0.098], [0, 0, 0.67, 0.05, 0.1], [0, 0, 0.71, 0.028, 0.032]], n, { mesh: [14, 14] });
  for (const k of [-1, 1]) K.loft(out, T, [[0.04, k * 0.09, 0.45, 0.02, 0.02], [0.035, k * 0.13, 0.34, 0.012, 0.028], [0.03, k * 0.15, 0.22, 0.004, 0.012]], m, { mesh: [6, 6] });
  K.ball(out, T([0.012, 0, 0.765]), 0.048 * h, n, [12, 9]);
  turned(out, T([0, 0, 0.79]), [[0, 0.052 * h, 1], [0.03 * h, 0.056 * h], [0.1 * h, 0.04 * h], [0.17 * h, 0.028 * h], [0.21 * h, 0, 1]], m, [12, 9]);
  for (const k of [-1, 1]) {
    limb([0, k * 0.1, 0.665], [-0.01, k * 0.18, 0.6], 0.024, 0.02, [6, 4]);
    limb([-0.01, k * 0.18, 0.6], [0.03, k * 0.2, 0.74], 0.019, 0.015, [6, 4]);
    limb([0.02, k * 0.095, 0.655], [0.04, k * 0.145, 0.53], 0.024, 0.02, [6, 4]);
    limb([0.04, k * 0.145, 0.53], k === g ? [0.09, k * 0.1, 0.61] : [0.05, k * 0.085, 0.46], 0.019, 0.015, [6, 4]);
  }
  if (club) limb([0.07, g * 0.2, 0.02], [0.06, g * 0.19, 0.5], 0.04, 0.018);
};

/** A moulding carried round a right-angled plan (counter-clockwise points): `profile` is [distance out, height], bottom to top. */
const mould = (out, plan, profile, mat) => {
  const N = plan.length;
  const n = profile.length - 1;
  const edge = range(N).map((i) => I.unit([plan[(i + 1) % N][1] - plan[i][1], plan[i][0] - plan[(i + 1) % N][0], 0]));
  const miter = range(N).map((i) => {
    const a = edge[(i + N - 1) % N];
    const b = edge[i];
    const k = 1 + a[0] * b[0] + a[1] * b[1];
    return [(a[0] + b[0]) / k, (a[1] + b[1]) / k];
  });
  const at = (u, v) => {
    const a = Math.min(N - 1e-6, Math.max(0, u * N));
    const i = Math.floor(a);
    const j = (i + 1) % N;
    const k = Math.min(n - 1e-6, Math.max(0, v * n));
    const q = Math.floor(k);
    const d = mix(profile[q][0], profile[q + 1][0], k - q);
    const P = [plan[i][0] + miter[i][0] * d, plan[i][1] + miter[i][1] * d];
    const Q = [plan[j][0] + miter[j][0] * d, plan[j][1] + miter[j][1] * d];
    return [mix(P[0], Q[0], a - i), mix(P[1], Q[1], a - i), mix(profile[q][1], profile[q + 1][1], k - q)];
  };
  out.push(Object.assign(tag(I.patch({ at, nu: N, nv: n }), mat, [N, n]), { exact: true }));
};
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const oct = (r, c = [0, 0]) => range(8).map((k) => {
  const a = ((k + 0.5) / 8) * I.TAU;
  return [c[0] + (r * Math.cos(a)) / Math.cos(Math.PI / 8), c[1] + (r * Math.sin(a)) / Math.cos(Math.PI / 8)];
});
/** The rolled stone cornice: a soffit, a hanging quarter round and the fillet over it, sprung from `z`. */
const roll = (z, over, h) => [[0, z], [over * 0.9, z - h * 0.1], [over, z], ...range(6).map((i) => [over * Math.cos(((i + 1) / 6) * Math.PI * 0.42), z + h * 0.82 * Math.sin(((i + 1) / 6) * Math.PI * 0.42)]), [over * 0.24, z + h], [-0.2, z + h + 0.01]];

/** Solids built facing +x, set against the face that looks along `yaw`. */
const SOUTH = -Math.PI / 2;
const onto = (out, yaw, build, pos = [0, 0, 0]) => {
  const one = [];
  build(one);
  out.push(...K.moved(one, pos, yaw));
};

const gable = (out, x, y, z, r, mats = [pale, hollow]) => {
  for (const [k, dx, mat] of [[1, 0, mats[0]], [0.6, 0.03, mats[1]]]) out.push(tag(I.face({ points: range(13).map((i) => {
    const t = mix(-0.2, 1.2, i / 12) * Math.PI;
    return [x + dx, y + r * k * Math.cos(t), z + r * k * (Math.sin(t) + 0.35 * Math.pow(Math.max(0, Math.sin(t)), 8))];
  }), outward: [1, 0, 0], along: [0, 1, 0] }), mat));
};

const pilaster = (out, x, y, z0, z1, w, mat = pale) => {
  const h = z1 - z0;
  const b = (f, g, a, c) => block(out, x - 0.1, x + w * f, y - w * g, y + w * g, z0 + h * a, z0 + h * c, mat);
  b(0.85, 0.62, 0, 0.09);
  b(0.6, 0.42, 0.09, 0.7);
  b(0.72, 0.55, 0.7, 0.74);
  b(0.6, 0.4, 0.74, 0.8);
  b(0.95, 0.72, 0.8, 0.87);
  b(0.6, 0.36, 0.87, 0.91);
  b(1.0, 1.05, 0.91, 1);
};

/** One little shrine of a tier, its front at `x`: "kuta" square and domed, "sala" oblong under a barrel, "panjara" narrow with a horseshoe front. */
const shrine = (out, x, y, half, z, h, kind, seed, figure) => {
  const body = 0.46 * h;
  const back = 1.2;
  block(out, x - back, x, y - half * 0.8, y + half * 0.8, z, z + body, stone);
  block(out, x - back, x + 0.09, y - half * 0.88, y + half * 0.88, z, z + 0.06 * h, pale);
  for (const g of [-1, 1]) block(out, x - 0.1, x + 0.09, y + g * half * 0.78, y + g * half * 0.54, z, z + body, pale);
  block(out, x, x + 0.02, y - half * 0.42, y + half * 0.42, z + 0.07 * h, z + body * 0.9, hollow);
  if (figure) K.statue(out, x + 0.1, y, z + 0.06 * h, body * 0.92, seed, { mats: figures });
  const zc = z + body;
  mould(out, rect(x - back, x, y - half * 0.82, y + half * 0.82), roll(zc, 0.3, 0.13 * h), pale);
  const zn = zc + 0.13 * h;
  block(out, x - back, x - 0.08, y - half * 0.66, y + half * 0.66, zn, zn + 0.07 * h, worn);
  const zr = zn + 0.06 * h;
  const r = h * 0.35;
  if (kind === "kuta") {
    const q = Math.min(half, 0.72);
    const P = [[0.8, 0], [1.02, 0.03], [1.06, 0.2], [0.96, 0.42], [0.68, 0.66], [0.3, 0.8], [0.24, 0.86], [0.3, 0.94], [0.02, 1.25]];
    out.push(tag(I.patch({ at: (u, v) => {
      const k = Math.min(7.9999, v * 8);
      const i = Math.floor(k);
      const a = u * I.TAU;
      const e = i < 5 ? 5 : 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const d = (mix(P[i][0], P[i + 1][0], k - i) * q) / Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), 1 / e);
      return [x - q * 0.8 + d * c, y + d * s, zr + r * mix(P[i][1], P[i + 1][1], k - i)];
    }, nu: 16, nv: 8 }), scaled, [16, 8]));
    gable(out, x + q * 0.29, y, zr + r * 0.3, r * 0.3);
  } else if (kind === "sala") {
    out.push(tag(I.patch({ at: (u, v) => {
      const a = mix(-0.12, 1, v) * Math.PI * 0.5;
      const g = (u - 0.5) * 2;
      return [x - 0.62 + 0.74 * Math.cos(a), y + g * half * mix(0.82, 1, Math.max(0, v)), zr + r * 0.12 + r * 0.82 * Math.sin(a) + 0.1 * r * g * g * v];
    }, nu: 4, nv: 8 }), scaled, [5, 8]));
    for (const g of [-1, 1]) out.push(tag(I.face({ points: range(9).map((i) => {
      const a = (i / 8) * Math.PI;
      return [x - 0.62 + 0.8 * Math.cos(a), y + g * half * 0.93, zr + r * 0.1 + r * 0.95 * Math.sin(a)];
    }), outward: [0, g, 0], along: [1, 0, 0] }), pale));
    for (const g of half > 1 ? [-0.6, 0, 0.6] : [-0.45, 0.45]) turned(out, [x - 0.6, y + g * half, zr + r * 0.92], [[0, 0.05 * h, 1], [0.05 * h, 0.065 * h], [0.15 * h, 0, 1]], pale, [6, 4]);
    for (const g of half > 1.15 ? [-0.6, 0, 0.6] : [0]) gable(out, x + 0.14, y + g * half, zr + r * 0.36, r * (g ? 0.22 : 0.36));
  } else {
    block(out, x - back, x - 0.1, y - half * 0.6, y + half * 0.6, zr, zr + r * 0.5, stone);
    gable(out, x + 0.08, y, zr + r * 0.32, Math.max(half * 0.82, r * 0.42));
  }
};

// The tower's plan: five bays stand forward on each side, the middle one farthest.
const H = 13.1;
const BAYS = [[-(H + 0.6), -10.3, 0.6], [-8, -4.8, 0.6], [-2.9, 2.9, 1.05], [4.8, 8, 0.6], [10.3, H + 0.6, 0.6]];
const PLAN = (() => {
  const side = [];
  BAYS.forEach(([a, b, p], i) => {
    if (i) side.push([H, a]);
    side.push([H + p, a]);
    if (i < 4) side.push([H + p, b], [H, b]);
  });
  return range(4).flatMap((q) => side.map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][q]));
})();

const FOOT = 1.3;
const FLOOR = 5.0;
const ONE = 10.1;
const TWO = 11.7;
const THREE = 16.3;
const PYRAMID = 17.7;
// The base's courses: a plain course of letters, the great half-round, a recess, and the frieze of lions under the floor.
const baseOf = (out, plan) => {
  mould(out, plan, [[1.0, FOOT], [1.0, FOOT + 0.3], [0.8, FOOT + 0.36]], worn);
  mould(out, plan, [[0.78, FOOT + 0.36], [0.78, FOOT + 1.2], [0.6, FOOT + 1.24]], inscribed);
  mould(out, plan, range(10).map((i) => [0.42 + 0.5 * Math.sin((i / 9) * Math.PI), FOOT + 1.24 + (0.95 * i) / 9]), inscribed);
  mould(out, plan, [[0.36, FOOT + 2.19], [0.36, FOOT + 2.5], [0.66, FOOT + 2.5], [0.66, FOOT + 2.64], [0.45, FOOT + 2.66]], stone);
  mould(out, plan, [[0.42, FOOT + 2.66], [0.42, FOOT + 3.28]], lions(FOOT + 2.66, 0.62));
  mould(out, plan, [[0.42, FOOT + 3.28], [0.8, FOOT + 3.3], [0.8, FOOT + 3.5], [0.5, FOOT + 3.7], [-0.4, FOOT + 3.71]], pale);
};
const storey = (out, plan, z0, z1, top) => {
  mould(out, plan, [[0.24, z0], [0.24, z0 + 0.3], [0, z0 + 0.36], [0, z1]], stone);
  mould(out, plan, [[0.3, z1 - 0.3], [0.3, z1]], lions(z1 - 0.3, 0.3));
  mould(out, plan, roll(z1, 1.05, 0.85), pale);
  mould(out, plan, [[0.22, z1 + 0.84], [0.22, top - 0.14], [0.5, top - 0.12], [0.5, top], [-1.5, top + 0.01]], lions(z1 + 0.86, top - z1 - 1.0));
};

/** A bay of the wall with a god in its niche between pilasters, facing +x with the wall at `x`. */
const nicheBay = (out, x, a, b, z0, z1, seed, window = false) => {
  const m = (a + b) / 2;
  const w = b - a;
  const h = z1 - z0;
  const q = Math.min(0.72, w * 0.22);
  for (const y of [a + 0.3, b - 0.3]) pilaster(out, x, y, z0 + 0.36, z1 - 0.3, 0.4);
  if (w > 4) for (const y of [m - 1.35, m + 1.35]) pilaster(out, x, y, z0 + 0.36, z1 - 0.3, 0.36);
  block(out, x, x + 0.03, m - q, m + q, z0 + 0.45, z0 + h * 0.68, hollow);
  for (const g of [-1, 1]) {
    block(out, x, x + 0.26, m + g * q, m + g * (q + 0.2), z0 + 0.36, z0 + h * 0.7, pale);
    if (w > 2.9) K.statue(out, x + 0.14, m + g * (q + 0.5), z0 + 0.9, h * 0.3, seed * 3 + g, { mats: figures });
  }
  block(out, x, x + 0.4, m - q - 0.34, m + q + 0.34, z0 + h * 0.68, z0 + h * 0.73, pale);
  block(out, x, x + 0.42, m - q - 0.2, m + q + 0.2, z0 + 0.3, z0 + 0.5, pale);
  gable(out, x + 0.2, m, z0 + h * 0.77, h * 0.09, [pale, deep]);
  if (window) {
    for (const k of range(4)) block(out, x + 0.03, x + 0.12, m - q, m + q, z0 + 0.5 + k * h * 0.165, z0 + 0.62 + k * h * 0.165, pale);
    for (const k of range(3)) block(out, x + 0.03, x + 0.11, m + mix(-q, q, (k + 0.5) / 3) - 0.07, m + mix(-q, q, (k + 0.5) / 3) + 0.07, z0 + 0.5, z0 + h * 0.68, pale);
  } else god(out, x + 0.24, m, z0 + 0.5, h * 0.58, seed);
};
/** The recess between bays: one slim pilaster growing from a pot, with a horseshoe over it. */
const recess = (out, x, a, b, z0, z1) => {
  const m = (a + b) / 2;
  turned(out, [x + 0.12, m, z0 + 0.36], [[0, 0.16, 1], [0.12, 0.3], [0.4, 0.42], [0.62, 0.2], [0.72, 0.3], [0.8, 0.14, 1]], pale, [12, 7]);
  pilaster(out, x, m, z0 + 1.1, mix(z0, z1, 0.8), 0.3);
  gable(out, x + 0.14, m, mix(z0, z1, 0.85), 0.3);
};
const wallFace = (out, seed, keep = () => true) => {
  for (const [z0, z1, s] of [[FLOOR, ONE, 0], [TWO, THREE, 40]]) BAYS.forEach(([a, b, p], i) => {
    if (!keep((a + b) / 2)) return;
    nicheBay(out, H + p, a, b, z0, z1, seed + s + i, i === 2);
    if (i < 4) recess(out, H, b, BAYS[i + 1][0], z0, z1);
  });
};

/** A bull lying down, its head along +x. */
const bull = (out, T) => {
  K.loft(out, T, [[0, 0.55, -1.2, 0.02, 0.05], [0, 0.6, -1.0, 0.4, 0.45], [0, 0.62, -0.2, 0.5, 0.52], [0, 0.72, 0.45, 0.46, 0.55], [0, 0.95, 0.85, 0.3, 0.42], [0, 1.1, 1.0, 0.05, 0.1]], pale, { axis: "x", mesh: [12, 10] });
  K.ball(out, T([0.25, 0, 1.28]), 0.3, pale, [8, 6]);
  K.loft(out, T, [[0, 1.1, 0.6, 0.2, 0.3], [0, 1.42, 0.95, 0.24, 0.27], [0, 1.4, 1.3, 0.2, 0.2], [0, 1.28, 1.55, 0.13, 0.13], [0, 1.26, 1.62, 0, 0]], pale, { axis: "x", mesh: [9, 8] });
  for (const g of [-1, 1]) {
    K.limb(out, T([0.95, g * 0.17, 1.62]), T([1.0, g * 0.3, 1.95]), 0.06, 0.02, pale, [5, 2]);
    K.limb(out, T([0.5, g * 0.48, 0.2]), T([1.15, g * 0.45, 0.14]), 0.17, 0.12, pale, [6, 4]);
  }
};

const TIERS = 13;
const tower = (out) => {
  mould(out, rect(-17.2, 17.2, -17.2, 17.2), [[0.25, 0], [0.25, 0.3], [0, 0.34], [0, 0.95], [0.22, 0.98], [0.22, 1.2], [0, FOOT], [-4, FOOT + 0.01]], worn);
  baseOf(out, PLAN);
  storey(out, PLAN, FLOOR, ONE, TWO);
  storey(out, PLAN, TWO, THREE, PYRAMID);
  onto(out, SOUTH, (o) => wallFace(o, 100));
  onto(out, 0, (o) => wallFace(o, 200, (y) => Math.abs(y) > 9));

  const sum = range(TIERS).reduce((a, i) => a + 0.965 ** i, 0);
  const first = 33.4 / sum;
  let z = PYRAMID;
  for (const i of range(TIERS)) {
    const h = first * 0.965 ** i;
    const t = i / TIERS;
    const w = mix(13.0, 4.3, t);
    const next = mix(13.0, 4.3, (i + 1) / TIERS);
    mould(out, rect(-w + 0.5, w - 0.5, -w + 0.5, w - 0.5), [[0, z], [0, z + 0.46 * h]], ranks);
    mould(out, rect(-w + 0.5, w - 0.5, -w + 0.5, w - 0.5), roll(z + 0.46 * h, 0.42, 0.14 * h), pale);
    mould(out, rect(-next + 0.6, next - 0.6, -next + 0.6, next - 0.6), [[0, z + 0.58 * h], [0, z + 0.9 * h]], ranks);
    mould(out, rect(-next + 0.6, next - 0.6, -next + 0.6, next - 0.6), [[0, z + 0.9 * h], [0.3, z + 0.92 * h], [0.3, z + h], [-1, z + h + 0.01]], stone);
    // As many shrines as the side has room for: domed at the corners, then horseshoe and oblong by turns to the middle.
    const half = 0.82;
    const n = 2 * Math.round((w - 1.2) / 2.05) + 1;
    const mid = (n - 1) / 2;
    const free = w - 2 * half - 0.12;
    const spot = range(n).map((k) => (k === 0 ? -(w - half) : k === n - 1 ? w - half : ((k - mid) / Math.max(1, mid - 0.45)) * free));
    const face = (o, seed, corner) => spot.forEach((y, k) => {
      const end = k === 0 || k === n - 1;
      if (end && k !== corner(n)) return;
      const kind = end ? "kuta" : k === mid ? "sala" : (k + mid) % 2 ? "panjara" : "sala";
      const wide = k === mid ? 1.25 : kind === "panjara" ? 0.52 : kind === "kuta" ? half : 0.84;
      shrine(o, w + (k === mid ? 0.4 : kind === "panjara" ? -0.12 : 0.1), y, wide, z, h, kind, seed + i * 20 + k, true);
      // Attendants stand in the gaps, and dwarfs sit on the cornice over them.
      if (k < n - 1) {
        const g = (y + spot[k + 1]) / 2;
        K.statue(o, w - 0.3, g, z + 0.04 * h, 0.4 * h, seed + i * 31 + k, { mats: figures });
        K.statue(o, w - 0.25, g, z + 0.6 * h, 0.27 * h, seed + i * 37 + k, { mats: figures });
      }
    });
    onto(out, SOUTH, (o) => {
      face(o, 400, () => 0);
      shrine(o, w + 0.1, w - half, half, z, h, "kuta", 900 + i, true);
    });
    onto(out, 0, (o) => {
      face(o, 700, (m) => m - 1);
      shrine(o, w + 0.1, half - w, half, z, h, "kuta", 940 + i, true);
    });
    for (const [x, y] of [[-w + half, w - half]]) block(out, x - half, x + half, y - half, y + half, z, z + h * 0.9, stone);
    // The great horseshoe on the middle of the lowest tiers, a god seated in it.
    if (i === 1) for (const yaw of [SOUTH, 0]) onto(out, yaw, (o) => {
      block(o, w, w + 0.75, -1.5, 1.5, z, z + 0.3 * h, stone);
      for (const g of [-1.3, -0.45, 0.45, 1.3]) pilaster(o, w + 0.75, g, z, z + 0.3 * h, 0.2);
      mould(o, rect(w - 0.5, w + 0.75, -1.5, 1.5), roll(z + 0.3 * h, 0.25, 0.1 * h), pale);
      gable(o, w + 0.9, 0, z + 0.82 * h, 1.4, [leafy, hollow]);
      K.statue(o, w + 1.1, 0, z + 0.4 * h, 1.7, 61, { mats: figures });
      for (const g of [-1, 1]) K.statue(o, w + 1.05, g * 0.5, z + 0.4 * h, 1.0, 62 + g, { mats: figures });
    });
    z += h;
  }

  // The square slab, the bulls in pairs at its corners, the eight-sided neck, the dome and its finial.
  mould(out, rect(-3.9, 3.9, -3.9, 3.9), [[0, z - 0.1], [0.25, z], [0.25, z + 0.35], [0, z + 0.45], [-2, z + 0.46]], pale);
  const d = z + 0.45;
  for (const [a, b] of [[1, -1], [1, 1], [-1, -1], [-1, 1]]) {
    bull(out, K.placed([a * 2.75, b * 3.35, d], a > 0 ? 0 : Math.PI, 0.86));
    bull(out, K.placed([a * 3.35, b * 2.35, d], b > 0 ? Math.PI / 2 : -Math.PI / 2, 0.8));
  }
  mould(out, oct(2.35), [[0.3, d], [0.3, d + 0.3], [0, d + 0.35], [0, d + 2.2]], worn);
  for (const k of range(8)) onto(out, (k / 8) * I.TAU, (o) => {
    for (const g of [-1, 1]) pilaster(o, 2.35, g * 0.82, d + 0.35, d + 2.2, 0.22);
    if (k % 2 === 0) {
      block(o, 2.35, 2.4, -0.5, 0.5, d + 0.4, d + 1.75, hollow);
      K.statue(o, 2.6, 0, d + 0.35, 1.5, 70 + k, { mats: figures });
    }
  });
  const s = d + 2.15;
  const dome = [[2.5, 0], [3.65, -0.12], [3.85, 0.05], [3.6, 0.3], [3.72, 0.7], [3.86, 1.35], [3.72, 2.1], [3.3, 2.85], [2.6, 3.5], [1.75, 3.95], [1.25, 4.1]];
  mould(out, oct(1), dome.map(([r, q]) => [r - 1, s + q]), leafy);
  mould(out, oct(1), [[0.2, s + 4.08], [0.55, s + 4.12], [0.4, s + 4.4], [-0.3, s + 4.6], [-0.4, s + 4.62]], pale);
  for (const k of range(8)) onto(out, (k / 8) * I.TAU, (o) => {
    const r = k % 2 ? 0.75 : 1.2;
    block(o, 3, 3.94, -r * 0.8, r * 0.8, s + 0.3, s + 0.6 + r, stone);
    gable(o, 3.95, 0, s + (k % 2 ? 0.85 : 1.15), r, [pale, hollow]);
    K.statue(o, 4.0, 0, s + (k % 2 ? 0.45 : 0.5), k % 2 ? 0.8 : 1.25, 80 + k, { mats: figures });
  });
  turned(out, [0, 0, s + 4.5], [[0, 0.75, 1], [0.15, 0.95], [0.4, 0.5], [0.6, 0.45], [1.1, 1.0], [1.6, 0.82], [1.95, 0.34], [2.1, 0.5], [2.3, 0.3], [2.6, 0.36], [3.8, 0, 1]], K.gold, [24, 22]);
  return s + 8.3;
};

// The vestibule stands as high as the tower's wall and a storey more, with a stair up to its south door; the pillared hall
// beyond it keeps the line of the first storey.
const HALL = [22, 50, 12.2];
const halls = (out) => {
  const V = [13, 21.5, 10.2];
  const v = rect(V[0], V[1], -V[2], V[2]);
  baseOf(out, v);
  storey(out, v, FLOOR, ONE, TWO);
  storey(out, v, TWO, THREE, PYRAMID);
  onto(out, SOUTH, (o) => {
    // Local y is east. The door, its two guardians, and above it a window with a god at each side.
    const y = 17.6;
    block(o, V[2], V[2] + 0.05, y - 1.15, y + 1.15, FLOOR, FLOOR + 3.5, hollow);
    for (const g of [-1, 1]) {
      block(o, V[2], V[2] + 0.45, y + g * 1.15, y + g * 1.5, FLOOR, FLOOR + 3.6, pale);
      god(o, V[2] + 0.7, y + g * 2.2, FLOOR + 0.1, 3.7, 33 + g, true);
      pilaster(o, V[2], y + g * 2.95, FLOOR + 0.3, ONE, 0.42);
      pilaster(o, V[2], y + g * 2.9, TWO + 0.3, THREE, 0.4);
      god(o, V[2] + 0.25, y + g * 1.85, TWO + 0.6, 2.9, 36 + g);
    }
    block(o, V[2], V[2] + 0.6, y - 1.7, y + 1.7, FLOOR + 3.5, FLOOR + 3.9, pale);
    gable(o, V[2] + 0.3, y, FLOOR + 4.3, 0.55, [pale, deep]);
    block(o, V[2], V[2] + 0.04, y - 0.8, y + 0.8, TWO + 0.6, TWO + 3.1, hollow);
    block(o, V[2], V[2] + 0.35, y - 1.15, y + 1.15, TWO + 3.1, TWO + 3.4, pale);
  });
  onto(out, 0, (o) => {
    for (const y of [-7.6, 7.6, -3.6, 3.6]) nicheBay(o, V[1], y - 1.5, y + 1.5, TWO, THREE, Math.round(60 + y), false);
    nicheBay(o, V[1], -1.3, 1.3, TWO, THREE, 3, true);
  });
  // The third storey of the vestibule: plain walls, and a flat roof.
  const w = rect(11, 20.2, -8.6, 8.6);
  mould(out, w, [[0.3, PYRAMID], [0.3, PYRAMID + 0.4], [0, PYRAMID + 0.45], [0, PYRAMID + 4.1]], stone);
  mould(out, w, roll(PYRAMID + 4.1, 0.7, 0.6), pale);
  mould(out, w, [[0, PYRAMID + 4.7], [0, PYRAMID + 5.5], [0.2, PYRAMID + 5.52], [0.2, PYRAMID + 5.75], [-5, PYRAMID + 5.77]], stone);
  onto(out, 0, (o) => {
    for (const k of range(8)) pilaster(o, 20.2, mix(-8.1, 8.1, k / 7), PYRAMID + 0.45, PYRAMID + 4.1, 0.34);
    block(o, 20.2, 20.25, -0.75, 0.75, PYRAMID + 0.5, PYRAMID + 3, hollow);
  });
  onto(out, SOUTH, (o) => { for (const k of range(5)) pilaster(o, 8.6, mix(11.6, 19.7, k / 4), PYRAMID + 0.45, PYRAMID + 4.1, 0.34); });

  // The stair up to the side door, between parapets that curl over at the foot.
  const steps = 18;
  const rise = (FLOOR - 0.02) / steps;
  for (const k of range(steps)) block(out, 16, 19.2, -10.4, -19.6 + k * 0.46, k * rise, (k + 1) * rise, worn);
  for (const x of [15.4, 19.2]) {
    const line = (t) => [-11.2 - 8.8 * t, FLOOR + 0.75 - (FLOOR - 0.15) * t];
    for (const f of I.prism({ outline: [[x, line(0)[0], 0], [x, line(0)[0], line(0)[1]], [x, line(1)[0], line(1)[1]], [x, line(1)[0], 0]], extrude: [0.6, 0, 0] })) out.push(tag(f, stone));
    // An elephant in high relief on the stair's outer wall, walking down it, its trunk curling out at the foot.
    if (x > 19) {
      const T = ([f, q, w]) => [x + 0.6 + q, -13.1 - f, w];
      const part = (rings, mesh) => K.loft(out, T, rings, pale, { axis: "x", mesh });
      part([[0, 1.95, -1.55, 0.03, 0.05], [0, 1.95, -1.3, 0.3, 0.7], [0, 2.05, -0.2, 0.42, 1.0], [0, 2.0, 0.8, 0.36, 0.85], [0, 2.0, 1.4, 0.2, 0.55]], [16, 16]);
      part([[0, 2.2, 0.9, 0.3, 0.55], [0, 2.3, 1.5, 0.36, 0.62], [0, 2.05, 2.1, 0.26, 0.45], [0, 1.8, 2.4, 0.05, 0.12]], [14, 12]);
      const trunk = [[2.05, 0.1, 1.95], [2.5, 0.12, 1.45], [3.0, 0.12, 0.98], [3.6, 0.12, 0.72], [4.2, 0.12, 0.75], [4.45, 0.12, 1.05], [4.15, 0.12, 1.22]];
      trunk.slice(1).forEach((p, i) => K.limb(out, T(trunk[i]), T(p), 0.3 - 0.035 * i, 0.27 - 0.035 * i, pale, [10, 5]));
      for (const f of [-1.15, -0.45, 0.65, 1.3]) K.limb(out, T([f, 0.08, 1.6]), T([f + (f > 0 ? 0.12 : -0.05), 0.08, 0.2]), 0.36, 0.26, pale, [10, 5]);
      out.push(tag(I.patch({ at: (u, v) => { const c = u * I.TAU; return T([1.0 + 0.46 * v * Math.cos(c), 0.44 + 0.06 * v, 2.2 + 0.62 * v * Math.sin(c)]); }, nu: 16, nv: 3 }), { ...stone, thin: 0.01 }, [16, 3]));
    }
    turned(out, [x - 0.04, line(1)[0] - 0.1, 0.62], [[0, 0, 1], [0.001, 0.62, 1], [0.68, 0.62, 1], [0.681, 0, 1]], pale, [18, 3]);
  }

  const [x0, x1, hw] = HALL;
  const bays = range(5).map((k) => [x0 + 1.2 + k * 5.6, x0 + 4.4 + k * 5.6, 0.5]);
  const south = [[x0, -hw], ...bays.flatMap(([a, b, p]) => [[a, -hw], [a, -hw - p], [b, -hw - p], [b, -hw]]), [x1, -hw]];
  const plan = [...south, [x1, hw], [x0, hw]];
  mould(out, rect(x0, x1 + 3, -hw - 3.2, hw + 3.2), [[0.25, 0], [0.25, 0.3], [0, 0.34], [0, 0.95], [0.22, 0.98], [0.22, 1.2], [0, FOOT], [-4, FOOT + 0.01]], worn);
  baseOf(out, plan);
  storey(out, plan, FLOOR, ONE, TWO);
  onto(out, SOUTH, (o) => bays.forEach(([a, b, p], i) => {
    nicheBay(o, hw + p, a, b, FLOOR, ONE, 300 + i, i % 2 === 1);
    if (i < 4) recess(o, hw, b, bays[i + 1][0], FLOOR, ONE);
  }));
  // Its roof of long slabs stepping up to the middle.
  block(out, x0, x1, -hw + 1.2, hw - 1.2, TWO, TWO + 0.5, worn);
  block(out, x0, x1, -5.4, 5.4, TWO, TWO + 1.2, worn);
};

// The cloister round the court: a base, a row of pillars before a dark aisle, a heavy eave and a low parapet.
const COURT = [-60, 181, -61, 61];
const cloister = (out) => {
  const run = (from, length, yaw, bay) => onto(out, yaw, (o) => {
    block(o, -7, 0, 0, length, 0, 1.0, worn);
    block(o, -7, -6, 0, length, 1, 5.2, deep);
    block(o, -7, 0.2, 0, length, 4.9, 5.4, stone);
    K.kapota(o, 0.1, 0, length, 5.0, 0.6, 1.0, stone);
    block(o, -7, 0.1, 0, length, 5.6, 6.5, plaster);
    for (const k of range(Math.round(length / bay) + 1)) {
      const y = k * bay;
      if (y > length) break;
      block(o, -0.62, -0.08, y - 0.27, y + 0.27, 1, 4.4, stone);
      block(o, -0.6, 0, y - 0.8, y + 0.8, 4.5, 4.9, stone);
      block(o, -3.5, -3, y - 0.25, y + 0.25, 1, 4.9, deep);
    }
  }, from);
  run([COURT[0], COURT[2], 0], COURT[3] - COURT[2], 0, 3.2);
  run([70, COURT[3], 0], 130, SOUTH, 3.2);
  // A small shrine opens off it at the corner and the middle of the west side, each under its own little tower.
  for (const [x, y, s] of [[COURT[0] - 4, 0, 1.25], [COURT[0] - 4, COURT[3] + 3, 1.1], [COURT[0] - 4, -40, 1], [-26, COURT[3] + 4, 1.1], [6, COURT[3] + 4, 1]]) {
    let z = 6.4;
    for (const [r, h] of [[2.9, 1.7], [2.2, 1.4]]) {
      mould(out, rect(x - r * s, x + r * s, y - r * s, y + r * s), [[0, z], [0, z + h * 0.6 * s]], stone);
      mould(out, rect(x - r * s, x + r * s, y - r * s, y + r * s), roll(z + h * 0.6 * s, 0.4, 0.3 * s), pale);
      for (const a of [-1, 0, 1]) for (const b of [-1, 1]) for (const [p, q] of [[a, b], [b, a]]) turned(out, [x + p * r * 0.82 * s, y + q * r * 0.82 * s, z + h * 0.85 * s], [[0, 0.4 * s, 1], [0.2 * s, 0.48 * s], [0.6 * s, 0.2 * s], [0.9 * s, 0, 1]], pale, [8, 5]);
      z += h * s;
    }
    turned(out, [x, y, z - 0.1], [[0, 1.3 * s, 1], [0.5 * s, 1.3 * s, 1], [0.52 * s, 1.85 * s], [1.2 * s, 1.9 * s], [2.1 * s, 1.2 * s], [2.6 * s, 0.4 * s], [2.75 * s, 0.45 * s], [3.5 * s, 0, 1]], pale, [16, 12]);
  }
};

export const scene = ({ res = 2 } = {}) => {
  const a = BEARING * I.deg;
  const look = [Math.sin(a), Math.cos(a)];
  const D = 90;
  const cam = I.perspective({ eye: EYE, target: [EYE[0] + look[0] * D, EYE[1] + look[1] * D, EYE[2]], scale: FOCAL / D, offset: [WIDTH * 0.5, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0032, height: 6, haze: 0.0008, start: 45 });
  const solids = [];
  const top = tower(solids);
  halls(solids);
  cloister(solids);

  // People: pilgrims on the stair and walking round the temple sunwise, others gathered about the court.
  const put = (x, y, yaw, seed, o = {}) => K.person(solids, x, y, yaw, seed, o);
  for (const k of range(9)) {
    const s = 1 + Math.floor(rnd(k, 11) * 16);
    put(16.5 + 2.2 * rnd(k, 12), -19.45 + s * 0.46, rnd(k, 13) > 0.3 ? Math.PI / 2 : -Math.PI / 2, 50 + k, { z: ((s + 1) * 4.98) / 18 });
  }
  const herd = [];
  K.elephant(herd, 0, 0, 0);
  const beast = [17.5, -34];
  const heading = -0.16;
  solids.push(...K.moved(herd, [...beast, 0], heading));
  for (const k of range(10)) put(beast[0] - 4.6 - 1.5 * Math.floor(k / 2) + 0.4 * rnd(k, 21), beast[1] - 0.2 + (k % 2) * 1.5 + 0.12 * k, heading, 130 + k * 3);
  for (const k of range(3)) K.pennant(solids, [beast[0] - 13 - k * 2, beast[1] + 2.2 + k * 0.4, 0], 5, 1, 310 + k);
  const spots = [];
  for (let k = 0; spots.length < 64 && k < 4000; k++) {
    const b = a + mix(-0.36, 0.36, rnd(k, 401));
    const r = mix(36, 112, rnd(k, 402));
    const x = EYE[0] + r * Math.sin(b);
    const y = EYE[1] + r * Math.cos(b);
    if (y > -18.5 && (y > -13 || x > -19)) continue;
    if (M.fbm(x / 8, y / 8, { octaves: 2, seed: 73 }) < 0.48) continue;
    if (Math.hypot(x - beast[0], y - beast[1]) < 4.5 || (x > beast[0] - 19 && x < beast[0] && Math.abs(y - beast[1] - 1.6) < 2.6) || (x > beast[0] && x < beast[0] + 8 && Math.abs(y - beast[1]) < 2.4) || (x > 14 && x < 21 && y > -21.5)) continue;
    if (Math.hypot(x - EYE[0], y - EYE[1]) < 37 || spots.some(([p, q]) => Math.hypot(p - x, q - y) < 0.9)) continue;
    spots.push([x, y]);
    put(x, y, rnd(k, 403) < 0.55 ? Math.PI + (rnd(k, 404) - 0.5) : rnd(k, 405) * 6.28, 1000 + k, { near: y < -30 });
  }
  for (const k of range(12)) put(mix(-58, -22, rnd(k, 501)), mix(-10, 50, rnd(k, 502)), rnd(k, 503) * 6.28, 1500 + k, { near: false });

  // Trees and palms outside the court.
  for (const [x, y, h, w, q] of [[-76, -26, 13, 6, 1], [-82, -8, 16, 7, 2], [-78, 22, 14, 6.5, 3], [-84, 44, 17, 7.5, 4], [-72, 66, 13, 6, 5], [-50, 80, 16, 7, 6], [-20, 84, 14, 6, 8], [4, 78, 15, 6.5, 9], [-90, -44, 15, 7, 10]]) K.tree(solids, x, y, 0, h, w, q * 17, { clear: 0.28 });
  for (const [x, y, h] of [[-74, -16, 16], [-80, 8, 18], [-74, 34, 15], [-64, 74, 17], [-38, 78, 18], [-78, -36, 17], [-4, 76, 16]]) {
    const one = [];
    K.palm(one, 0, 0, h, Math.round(x * 3 + y + 400));
    solids.push(...K.moved(one, [x, y, 0]));
  }

  // The trees' shadows fall outside the court, and their leaves would be two thirds of the map.
  const casters = solids.filter((s) => !figures.includes(s.mat) && s.mat !== K.foliage);
  solids.push(tag(I.patch({ at: (u, v) => [mix(COURT[0], COURT[1], u), mix(COURT[2], COURT[3], v), 0], nu: 10, nv: 10 }), paving, [80, 50]));
  solids.push(tag(I.patch({ at: (u, v) => {
    const r = 30 * Math.pow(120, v);
    const b = a + mix(-0.7, 0.7, u);
    return [EYE[0] + r * Math.sin(b), EYE[1] + r * Math.cos(b), -0.15];
  }, side: -1, nu: 10, nv: 40 }), { base: 0.4, tex: "earth" }, [20, 60]));
  const S = K.stage({
    solids, casters, cam, focal: FOCAL, res, fog,
    cloud: (d) => {
      const span = 1 / Math.max(0.1, d[2] + 0.12);
      return I.smoothstep(0.47, 0.8, M.fbm(d[0] * span * 1.2 + 3, d[1] * span * 1.2 + 9, { octaves: 5, seed: 35 }));
    },
  });
  return Object.assign(S, { top });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { light, altitude } = K.sunAt(hours, LATITUDE, DECLINATION);
  const low = I.smoothstep(20, 1, altitude);
  return K.lit(S, {
    light,
    sun: mix(1.12, 0.95, low) * I.smoothstep(-1, 5, altitude),
    ambient: mix(0.32, 0.25, low),
    lamp: 0,
    fog: mix(0.3, 0.36, low),
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * light[0] + d[1] * light[1]);
      const high = I.smoothstep(0, 0.6, d[2]);
      return mix(mix(0.16, 0.24, low), mix(0.6, 0.72, low), high) - 0.2 * cloud * I.smoothstep(0.02, 0.2, d[2]) - 0.14 * toward * low * (1 - high);
    },
  }, { size });
};

export const printed = K.printed;
