import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";

// Hampi at its height: the bazaar of the Virupaksha temple about 1520, looking west up the street to the great gate.
// World units are metres: x east, y north, z up. The gopuram's east face stands at x = 0, centred on the street; the
// eye is on a balcony 150 m down the bazaar. The tower is about 50 m to its finials: a granite base with the gate
// through it, nine storeys of stucco each smaller than the last, and a barrel-vaulted crown. Domingo Paes, who saw it
// about 1520, gives the rest: "a very beautiful street of very beautiful houses with balconies and arcades", a "very
// lofty tower all covered with rows of men and women", whose images "diminish in size" as it narrows, and "triumphal
// cars which run on wheels" drawn along the street at festivals. Hemakuta hill with its stepped shrines rises on the
// left, the boulder hills across the Tungabhadra on the right. The houses' upper storeys, the cloth and the crowd are
// a reconstruction; the colonnades' lower halves, the tower and the hills still stand.

export const WIDTH = 760;
export const HEIGHT = 540;
export const RES = 2;
export const LATITUDE = 15.34;
export const DECLINATION = -11;

const EYE = [150, 1.2, 5.4];
const FOCAL = 1070;
const HORIZON = 396;
const FOG = 0.05;

const range = (n) => Array.from({ length: n }, (_, i) => i);
const mix = (a, b, t) => a + (b - a) * t;
const rnd = (i, s = 0) => M.hash(i, 31, s);

/** The sun at a solar time in hours: altitude and bearing in degrees, and its direction. */
export const sunAt = (hours) => {
  const phi = LATITUDE * I.deg;
  const dec = DECLINATION * I.deg;
  const ha = (hours - 12) * 15 * I.deg;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const cosA = (Math.sin(dec) - Math.sin(alt) * Math.sin(phi)) / (Math.cos(alt) * Math.cos(phi));
  const az = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const bearing = (ha > 0 ? I.TAU - az : az) / I.deg;
  return { altitude: alt / I.deg, bearing, light: I.sunDirection(bearing, alt / I.deg) };
};

// Materials: `base` is how dark the stuff itself is, `tex` its grit, `thin` cloth and leaves that glow from behind.
const stucco = { base: 0.03, tex: "stucco" };
const stuccoWarm = { base: 0.2, tex: "stucco" };
const niche = { base: 0.6 };
const gold = { base: 0.0, gloss: 0.6 };
const granite = { base: 0.2, tex: "stone" };
const graniteDark = { base: 0.36, tex: "stone" };
const lime = { base: 0.08, tex: "stucco" };
const gloom = { base: 0.74 };
const earth = { base: 0.2, tex: "earth" };
const rockMat = { base: 0.42, tex: "rock" };
const farRock = { base: 0.6, tex: "rock" };
const wood = { base: 0.52, tex: "wood" };
const woodDark = { base: 0.7 };
const skin = { base: 0.62 };
const hide = { base: 0.56, tex: "hide" };
const ivory = { base: 0.0 };
const leaf = { base: 0.66, thin: 0.35 };
const bark = { base: 0.5 };
const clothOf = (base, tex) => ({ base, tex, thin: 0.5 });
const CLOTHS = [0.02, 0.06, 0.12, 0.3, 0.45, 0.58, 0.7].map((b) => clothOf(b, "cloth"));
const striped = { base: 0.1, tex: "stripe", thin: 0.5 };
const grain = { base: 0.08, tex: "grain" };
const spice = { base: 0.5, tex: "grain" };
const clay = { base: 0.48 };

// Building blocks. Every solid carries its material and the mesh it is rasterised with.

const tag = (s, mat, mesh = [1, 1]) => Object.assign(s, { mat, mesh });

/** A block, without the west face nobody sees. */
const block = (out, x0, x1, y0, y1, z0, z1, mat) => {
  if (y1 < y0) [y0, y1] = [y1, y0];
  if (x1 < x0) [x0, x1] = [x1, x0];
  const q = (points, outward, along) => out.push(tag(I.face({ points, outward, along }), mat));
  q([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], [0, 1, 0]);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [1, 0, 0]);
  q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], [1, 0, 0]);
  q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [1, 0, 0]);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], [1, 0, 0]);
};

/** A profile in (distance out, height) swept along a straight run: cornices, eaves, barrel vaults. */
const sweep = (out, from, to, outDir, profile, mat) => {
  const n = profile.length - 1;
  const at = (u, v) => {
    const k = Math.min(n - 1e-6, v * n);
    const i = Math.floor(k);
    const t = k - i;
    const d = mix(profile[i][0], profile[i + 1][0], t);
    const z = mix(profile[i][1], profile[i + 1][1], t);
    return [mix(from[0], to[0], u) + outDir[0] * d, mix(from[1], to[1], u) + outDir[1] * d, from[2] + z];
  };
  // The profile runs bottom to top; its normal must point out.
  const t = I.sub(to, from);
  const side = I.dot(I.cross(t, [0, 0, 1]), [...outDir, 0]) > 0 ? 1 : -1;
  out.push(tag(I.patch({ at, side, nu: 1, nv: n }), mat, [1, n]));
};

/** The rolled cornice (kapota): a quarter round hanging over the wall, with its flat soffit. */
const kapota = (out, x, y0, y1, z, h, over, mat) => {
  const pts = range(7).map((i) => [over * Math.cos((i / 6) * Math.PI * 0.5), h * Math.sin((i / 6) * Math.PI * 0.5)]);
  sweep(out, [x, y0, z], [x, y1, z], [1, 0], pts, mat);
  out.push(tag(I.face({ points: [[x - 0.1, y0, z], [x + over, y0, z], [x + over, y1, z], [x - 0.1, y1, z]], outward: [0, 0, -1], along: [0, 1, 0] }), mat));
  block(out, x - 1, x + over * 0.6, y0, y0 + 0.02, z, z + h * 0.8, mat);
  block(out, x - 1, x + over * 0.6, y1 - 0.02, y1, z, z + h * 0.8, mat);
};

const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** A body from rings [a, b, s, ra, rb] along an axis: s up (axis "z") or forward (axis "x"), smoothed between rings. */
const loft = (out, T, rings, mat, { axis = "z", mesh = [14, 14] } = {}) => {
  const n = rings.length - 1;
  const at = (u, v) => {
    const k = Math.min(n - 1e-6, v * n);
    const i = Math.floor(k);
    const r = range(5).map((c) => catmull(rings[Math.max(0, i - 1)][c], rings[i][c], rings[i + 1][c], rings[Math.min(n, i + 2)][c], k - i));
    const p = r[0] + Math.max(0, r[3]) * Math.cos(u * I.TAU);
    const q = r[1] + Math.max(0, r[4]) * Math.sin(u * I.TAU);
    return T(axis === "z" ? [p, q, r[2]] : [r[2], p, q]);
  };
  out.push(tag(I.patch({ at, nu: mesh[0], nv: mesh[1] }), mat, mesh));
};

const placed = (pos, yaw, s = 1) => {
  const c = Math.cos(yaw) * s;
  const k = Math.sin(yaw) * s;
  return ([x, y, z]) => [pos[0] + x * c - y * k, pos[1] + x * k + y * c, pos[2] + z * s];
};

const limb = (out, a, b, ra, rb, mat, mesh = [8, 5]) => {
  const d = I.sub(b, a);
  const L = Math.hypot(...d);
  out.push(tag(I.lathe({ base: a, axis: I.unit(d), profile: [[-ra * 0.6, 0, 1], [0, ra], [L * 0.5, (ra + rb) / 2], [L, rb], [L + rb * 0.6, 0, 1]] }), mat, mesh));
};

const ball = (out, c, r, mat, mesh = [10, 7]) => out.push(tag(I.sphere({ center: c, radius: r }), mat, mesh));
const turned = (out, base, profile, mat, mesh = [14, 10]) => out.push(tag(I.lathe({ base, profile }), mat, mesh));

// The gopuram

const STOREYS = 9;
const BASE_TOP = 9.6;
const CX = -9.2;

/** A stucco figure against the wall: hips, waist, chest, head and crown, its arms raised or on its hip. */
const statue = (out, x, y, z, h, seed) => {
  const T = placed([x, y, z], 0, h);
  const sway = (rnd(seed, 1) - 0.5) * 0.1;
  const m = rnd(seed, 2) > 0.5 ? stuccoWarm : stucco;
  loft(out, T, [[0, 0, 0, 0.06, 0.11], [0, sway * 0.3, 0.25, 0.06, 0.1], [0, sway, 0.45, 0.09, 0.14], [0, 0, 0.58, 0.06, 0.08], [0, -sway * 0.5, 0.74, 0.09, 0.15], [0, 0, 0.82, 0.04, 0.05]], m, { mesh: [8, 9] });
  loft(out, T, [[0, 0, 0.8, 0.02, 0.03], [0.02, 0, 0.88, 0.07, 0.07], [0, 0, 0.95, 0.05, 0.06], [0, 0, 1.06, 0, 0]], m, { mesh: [7, 6] });
  for (const s of [-1, 1]) {
    const up = rnd(seed, 5 + s) > 0.55;
    const el = T([0.06, s * 0.23, up ? 0.66 : 0.58]);
    limb(out, T([0.02, s * 0.14, 0.75]), el, 0.035 * h, 0.03 * h, m, [5, 3]);
    limb(out, el, T([0.1, s * (up ? 0.22 : 0.1), up ? 0.86 : 0.48]), 0.03 * h, 0.025 * h, m, [5, 3]);
  }
};

/** The horseshoe gable (nasi or kudu), drawn up to a point, with its dark hollow. */
const nasi = (out, x, y, z, rad) => {
  for (const [k, dx, mat] of [[1, 0, stucco], [0.66, 0.03, niche]]) {
    const pts = range(13).map((i) => {
      const t = mix(-0.2, 1.2, i / 12) * Math.PI;
      return [x + dx, y + rad * k * Math.cos(t), z + rad * k * (Math.sin(t) + 0.35 * Math.pow(Math.max(0, Math.sin(t)), 8))];
    });
    out.push(tag(I.face({ points: pts, outward: [1, 0, 0], along: [0, 1, 0] }), mat));
  }
};

/** A miniature shrine of the parapet: square and domed (kuta) at the corners, oblong and barrel-roofed (sala) between. */
const mini = (out, x, y, half, z, h, depth, dome, seed) => {
  block(out, x - 0.5, x + depth, y - half * 0.82, y + half * 0.82, z, z + h * 0.48, stucco);
  out.push(tag(I.face({ points: [[x + depth + 0.02, y - half * 0.32, z], [x + depth + 0.02, y + half * 0.32, z], [x + depth + 0.02, y + half * 0.32, z + h * 0.42], [x + depth + 0.02, y - half * 0.32, z + h * 0.42]], outward: [1, 0, 0], along: [0, 1, 0] }), niche));
  block(out, x - 0.5, x + depth + 0.16, y - half, y + half, z + h * 0.46, z + h * 0.56, stucco);
  if (dome) {
    const r = Math.min(half * 0.9, depth * 1.1);
    turned(out, [x + depth * 0.35, y, z + h * 0.56], [[0, r * 0.8, 1], [h * 0.1, r], [h * 0.26, r * 0.82], [h * 0.4, r * 0.25], [h * 0.44, r * 0.2], [h * 0.5, r * 0.22], [h * 0.62, 0, 1]], stucco, [14, 9]);
  } else {
    out.push(tag(I.patch({ at: (u, v) => {
      const a = v * Math.PI * 0.5;
      return [x + depth * (0.3 + 0.75 * Math.cos(a)), y + (u - 0.5) * 2 * half * (0.98 - 0.34 * Math.pow(v, 2.2)), z + h * 0.56 + h * 0.46 * Math.sin(a)];
    }, nu: 2, nv: 8 }), stucco, [2, 8]));
    for (const s of [-0.48, 0, 0.48]) turned(out, [x + depth * 0.3, y + s * half, z + h * 0.99], [[0, 0.07 * h, 1], [0.08 * h, 0.09 * h], [0.2 * h, 0, 1]], stucco, [6, 4]);
  }
  // The horseshoe dormer (nasi) on its front.
  nasi(out, x + depth * 1.06, y, z + h * 0.7, Math.min(half * 0.5, h * 0.2));
};

const pilaster = (out, x, y, z0, z1, w, mat) => {
  const h = z1 - z0;
  block(out, x - 0.1, x + w * 0.8, y - w * 0.62, y + w * 0.62, z0, z0 + h * 0.1, mat);
  block(out, x - 0.1, x + w * 0.6, y - w * 0.42, y + w * 0.42, z0 + h * 0.1, z0 + h * 0.8, mat);
  block(out, x - 0.1, x + w * 0.8, y - w * 0.6, y + w * 0.6, z0 + h * 0.8, z0 + h * 0.87, mat);
  block(out, x - 0.1, x + w, y - w, y + w, z0 + h * 0.91, z1, mat);
};

const gopuram = () => {
  const out = [];
  const tiers = [];
  let z = BASE_TOP;
  let h = 5.2;
  for (let i = 0; i < STOREYS; i++, z += h, h *= 0.905) tiers.push({ z, h });
  const top = z;
  const taper = (zz) => Math.pow((zz - BASE_TOP) / (top - BASE_TOP), 0.92);
  const hw = (zz) => mix(12.3, 4.9, taper(zz));
  const hd = (zz) => mix(8.5, 3.5, taper(zz));

  // The granite base: moulded plinth, pilastered wall and a deep cornice, either side of the gate.
  const gate = 2.7;
  const gateTop = 7.7;
  const bays = [[-13, -9.6, 0.5], [-9.6, -7.6, 0], [-7.6, -5.2, 0.4], [-5.2, -3.9, 0], [3.9, 5.2, 0], [5.2, 7.6, 0.4], [7.6, 9.6, 0], [9.6, 13, 0.5]];
  for (const [a, b, p] of bays) {
    const x = -0.6 + p;
    block(out, CX, x + 1.1, a, b, 0, 0.75, granite);
    block(out, CX, x + 0.75, a, b, 0.75, 1.15, granite);
    sweep(out, [x, a, 1.15], [x, b, 1.15], [1, 0], range(9).map((i) => [0.55 + 0.4 * Math.sin((i / 8) * Math.PI), (0.6 * i) / 8]), granite);
    block(out, CX, x + 0.5, a, b, 1.15, 2.1, graniteDark);
    block(out, CX, x + 0.75, a, b, 2.1, 2.4, granite);
    block(out, CX, x, a, b, 2.4, 8.3, granite);
    const n = p ? 2 : 1;
    for (const k of range(n + 1)) pilaster(out, x, mix(a + 0.3, b - 0.3, k / n), 2.4, 8.2, 0.34, granite);
    if (p) {
      const m = (a + b) / 2;
      block(out, x, x + 0.1, m - 0.45, m + 0.45, 3.3, 6.2, gloom);
      statue(out, x + 0.25, m, 3.4, 2.3, Math.round(a * 10));
    }
    kapota(out, x, a - 0.15, b + 0.15, 8.2, 0.75, 1.0, granite);
    block(out, CX, x + 0.35, a, b, 8.95, BASE_TOP, granite);
  }
  for (const s of [-1, 1]) {
    block(out, CX - 8, 0.7, s * gate, s * 3.9, 0, 8.6, granite);
    block(out, 0.7, 1.05, s * (gate + 0.1), s * (gate + 0.75), 0, 7.6, granite);
    for (const k of range(6)) block(out, 1.05, 1.18, s * (gate + 0.2), s * (gate + 0.65), 0.6 + k * 1.15, 1.45 + k * 1.15, k % 2 ? graniteDark : granite);
    block(out, CX - 8.3, -1.2, s * (gate - 0.02), s * 12.2, 0, 8.6, gloom);
  }
  block(out, CX - 8, 0.95, -3.9, 3.9, gateTop, 8.6, granite);
  block(out, CX - 8, 0.4, -3.9, 3.9, gateTop - 0.05, gateTop + 0.1, gloom);
  kapota(out, 0.6, -4.2, 4.2, 8.5, 0.7, 1.2, granite);
  block(out, CX, 0.8, -3.9, 3.9, 9.1, BASE_TOP, granite);

  tiers.forEach(({ z, h }, i) => {
    const s = h / 5.2;
    const w = hw(z);
    const x = CX + hd(z);
    const next = i + 1 < STOREYS ? tiers[i + 1] : null;
    const zw = z + 0.6 * h;
    const zc = z + 0.72 * h;
    block(out, CX - hd(z), x, -w, w, z, z + h, stuccoWarm);
    block(out, CX, x + 0.5 * s, -w, w, z, z + 0.07 * h, stucco);
    const parts = [];
    for (const g of [-1, 1]) {
      parts.push({ y: g * 0.87 * w, half: 0.13 * w, p: 0.42 * s, dome: true });
      parts.push({ y: g * 0.45 * w, half: 0.115 * w, p: 0.5 * s });
    }
    parts.push({ y: 0, half: 0.19 * w, p: 1.0 * s, centre: true });
    parts.forEach(({ y, half, p, dome, centre }, k) => {
      block(out, CX, x + p, y - half, y + half, z, zw, stucco);
      kapota(out, x + p, y - half - 0.12 * s, y + half + 0.12 * s, zw, 0.12 * h, 0.55 * s, stucco);
      for (const e of centre ? [-0.92, -0.56, 0.56, 0.92] : [-0.84, 0.84]) pilaster(out, x + p, y + e * half, z + 0.07 * h, zw, 0.17 * s, stucco);
      if (centre) {
        block(out, x + p, x + p + 0.04, y - 0.4 * half, y + 0.4 * half, z + 0.08 * h, z + 0.5 * h, gloom);
        for (const e of [-1, 1]) {
          block(out, x + p, x + p + 0.22 * s, y + e * 0.4 * half, y + e * 0.48 * half, z + 0.07 * h, z + 0.52 * h, stucco);
          statue(out, x + p + 0.2 * s, y + e * 0.74 * half, z + 0.08 * h, 0.44 * h, i * 40 + e + 3);
        }
        block(out, x + p, x + p + 0.26 * s, y - 0.5 * half, y + 0.5 * half, z + 0.5 * h, z + 0.56 * h, stucco);
      } else {
        block(out, x + p, x + p + 0.03, y - 0.6 * half, y + 0.6 * half, z + 0.08 * h, z + 0.53 * h, niche);
        statue(out, x + p + 0.16 * s, y, z + 0.08 * h, 0.43 * h, i * 40 + k * 7 + 9);
      }
      mini(out, x + p - 0.25 * s, y, half * 0.95, zc, h * (centre ? 0.46 : 0.4), 0.55 * s, dome, i * 10 + k);
    });
    // The recesses between: cornice, pilasters and smaller figures.
    for (const g of [-1, 1]) {
      for (const [a, b] of [[0.19, 0.335], [0.565, 0.74]]) {
        const ya = g * a * w;
        const yb = g * b * w;
        kapota(out, x, Math.min(ya, yb), Math.max(ya, yb), zw, 0.12 * h, 0.5 * s, stucco);
        pilaster(out, x, mix(ya, yb, 0.5), z + 0.07 * h, zw, 0.13 * s, stucco);
        for (const t of [0.22, 0.78]) statue(out, x + 0.12 * s, mix(ya, yb, t), z + 0.08 * h, 0.34 * h, i * 40 + Math.round(a * 70 + t * 9 + g * 11) + 60);
        mini(out, x - 0.2 * s, mix(ya, yb, 0.5), Math.abs(yb - ya) * 0.4, zc, h * 0.3, 0.4 * s, false, i);
      }
    }
    if (!next) block(out, CX - 3.5, x + 0.2, -w, w, z + 0.72 * h, z + h, stucco);
  });

  // The crown: a neck, then a barrel vault lying north to south, its gable ends flaring up past the ridge.
  const w = hw(top);
  const d = hd(top);
  block(out, CX - d * 0.8, CX + d * 0.82, -w * 0.9, w * 0.9, top, top + 1.1, stuccoWarm);
  for (const k of range(7)) pilaster(out, CX + d * 0.82, mix(-w * 0.82, w * 0.82, k / 6), top, top + 1.1, 0.14, stucco);
  for (const k of range(6)) statue(out, CX + d * 0.82 + 0.15, mix(-w * 0.82, w * 0.82, (k + 0.5) / 6), top, 0.95, 900 + k);
  const R = 4.4;
  const vault = range(17).map((i) => {
    const a = mix(-0.22, 0.5, i / 16) * Math.PI;
    return [d * 0.98 * Math.cos(a), 1.2 + R * 0.62 * (Math.sin(a) + 0.2) + (a > 1 ? (a - 1) * 0.6 : 0)];
  });
  const zv = top + 0.9;
  const flare = (v) => w * (0.9 + 0.13 * v * v);
  const onVault = (k) => {
    const i = Math.min(15, Math.floor(k * 16));
    const t = k * 16 - i;
    return [mix(vault[i][0], vault[i + 1][0], t), mix(vault[i][1], vault[i + 1][1], t)];
  };
  out.push(tag(I.patch({ at: (u, v) => {
    const [a, b] = onVault(v);
    const y = (u - 0.5) * 2;
    return [CX + a, y * flare(v), zv + b + 0.7 * Math.pow(Math.abs(y), 4) * v];
  }, nu: 20, nv: 16 }), stucco, [24, 16]));
  const ridge = zv + vault[16][1];
  // Ribs over the vault, and a gable arch at each end drawn up into horns.
  const rib = (y, half, proud, mat) => out.push(tag(I.patch({ at: (u, v) => {
    const [a, b] = onVault(v);
    return [CX + a + proud, y * flare(v) + (u - 0.5) * 2 * half, zv + b + 0.7 * Math.pow(Math.abs(y), 4) * v + proud * v];
  }, nu: 1, nv: 16 }), mat, [1, 16]));
  for (const k of range(9)) if (k !== 4) rib(mix(-0.86, 0.86, k / 8), 0.1, 0.14, niche);
  for (const g of [-1, 1]) {
    rib(g, 0.24, 0.4, stucco);
    rib(g * 0.93, 0.09, 0.3, niche);
    turned(out, [CX + 0.4, g * w * 1.03, ridge + 0.5], [[0, 0.28, 1], [0.3, 0.36], [0.8, 0.2], [1.4, 0, 1]], stucco);
  }
  const arch = (rad, dx, mat) => {
    const pts = range(19).map((i) => {
      const t = mix(-0.22, 1.22, i / 18) * Math.PI;
      const tip = Math.pow(Math.max(0, Math.sin(t)), 8) * 0.22;
      return [CX + d + dx, rad * Math.cos(t), zv + 2.0 + rad * (Math.sin(t) + tip)];
    });
    out.push(tag(I.face({ points: pts, outward: [1, 0, 0], along: [0, 1, 0] }), mat));
  };
  arch(1.25, 0.3, stucco);
  arch(0.98, 0.33, niche);
  statue(out, CX + d + 0.5, 0, zv + 1.35, 1.35, 77);
  // Gilded finials along the ridge.
  for (const k of range(7)) turned(out, [CX, mix(-w * 0.76, w * 0.76, k / 6), ridge - 0.1], [[0, 0.28, 1], [0.2, 0.2], [0.65, 0.46], [1.0, 0.34], [1.2, 0.12], [1.35, 0.2], [1.5, 0.1], [2.2, 0, 1]], gold, [12, 12]);
  return out;
};

// The bazaar

/** A granite pillar: cubes and octagonal shafts in turn, and a bracket capital. */
const pillar = (out, x, y, z0, z1, w, mat, plain) => {
  const h = z1 - z0;
  const r = (a, b, k) => block(out, x - w * k, x + w * k, y - w * k, y + w * k, z0 + a * h, z0 + b * h, mat);
  if (plain) return r(0, 1, 0.45);
  r(0, 0.2, 0.55);
  r(0.2, 0.42, 0.4);
  r(0.42, 0.56, 0.55);
  r(0.56, 0.76, 0.4);
  r(0.76, 0.86, 0.56);
  r(0.86, 0.92, 0.42);
  block(out, x - w * 1.5, x + w * 1.5, y - w * 0.5, y + w * 0.5, z0 + 0.92 * h, z1, mat);
};

/** The double-curved stone eave, thin at its lip, with its shaded underside. */
const eave = (out, g, y, x0, x1, z, over, drop, mat) => {
  const pts = range(9).map((i) => {
    const t = i / 8;
    return [over * (1 - t), -drop + drop * (0.25 * t + 0.75 * t * t)];
  });
  sweep(out, [x0, y, z], [x1, y, z], [0, -g], pts, mat);
  const yo = y - g * over;
  block(out, x0, x1, yo, yo + g * 0.12, z - drop - 0.12, z - drop, mat);
  out.push(tag(I.face({ points: [[x0, yo, z - drop - 0.1], [x1, yo, z - drop - 0.1], [x1, y, z - 0.2], [x0, y, z - 0.2]], outward: [0, 0, -1], along: [1, 0, 0] }), mat));
};

const FRONT = 14;
const BAY = 3.7;

/** One house of the street on side g (-1 south, 1 north): an arcade below, a balcony and pillared storey above. */
const house = (out, g, x0, bays, seed) => {
  const x1 = x0 + bays * BAY;
  const Y = (d) => g * (FRONT + d);
  const r = (k) => rnd(seed, k);
  const wall = r(1) > 0.45 ? lime : granite;
  const z1 = 4.3 + 0.5 * r(2);
  const tall = r(3);
  block(out, x0, x1, Y(-0.7), Y(9), 0, 0.5, granite);
  block(out, x0, x1, Y(-0.3), Y(9), 0.5, 0.95, granite);
  for (const k of range(bays + 1)) {
    const x = x0 + 0.25 + (k * (x1 - x0 - 0.5)) / bays;
    pillar(out, x, Y(0.35), 0.95, z1 - 0.35, 0.42, granite);
    pillar(out, x, Y(2.9), 0.95, z1 - 0.35, 0.4, graniteDark, true);
  }
  block(out, x0, x1, Y(0.05), Y(0.65), z1 - 0.35, z1, granite);
  block(out, x0, x1, Y(5), Y(9), 0.95, z1, gloom);
  block(out, x0, x1, Y(0), Y(9), z1, z1 + 0.3, granite);
  eave(out, g, Y(0.05), x0 - 0.05, x1 + 0.05, z1 + 0.2, 1.35, 0.62, granite);
  const f = z1 + 0.3;
  const storey = (f, back, high, last) => {
    const zt = f + high;
    for (const k of range(bays + 1)) {
      const x = x0 + 0.22 + (k * (x1 - x0 - 0.44)) / bays;
      pillar(out, x, Y(back + 0.25), f, zt - 0.28, 0.32, wall);
    }
    block(out, x0, x1, Y(back), Y(back + 0.5), zt - 0.28, zt, wall);
    block(out, x0, x1, Y(back + 2.6), Y(9), f, zt, wall === lime ? { ...lime, base: 0.46 } : { ...graniteDark, base: 0.52 });
    for (const k of range(bays)) if (rnd(seed * 7 + k, 8) > 0.35) block(out, x0 + (k + 0.28) * BAY, x0 + (k + 0.72) * BAY, Y(back + 2.55), Y(back + 2.62), f, f + high * 0.72, gloom);
    block(out, x0, x0 + 0.3, Y(back + 0.5), Y(9), f, zt, wall);
    block(out, x1 - 0.3, x1, Y(back + 0.5), Y(9), f, zt, wall);
    block(out, x1, x1 + 0.12, Y(back + 0.5), Y(9), f + high * 0.8, f + high * 0.88, wall);
    for (const d of [2.2, 4.4, 6.6]) {
      block(out, x1, x1 + 0.05, Y(back + d - 0.4), Y(back + d + 0.4), f + high * 0.2, f + high * 0.66, gloom);
      block(out, x1, x1 + 0.2, Y(back + d - 0.6), Y(back + d + 0.6), f + high * 0.66, f + high * 0.72, wall);
    }
    block(out, x0, x1, Y(back), Y(9), zt, zt + 0.22, wall);
    eave(out, g, Y(back), x0 - 0.05, x1 + 0.05, zt + 0.14, 1.0, 0.48, wall);
    if (!last) return zt + 0.22;
    block(out, x0, x1, Y(back + 0.1), Y(back + 0.4), zt + 0.22, zt + 0.62, wall);
    for (const k of range(bays * 2)) {
      const x = x0 + (k + 0.5) * BAY * 0.5;
      block(out, x - 0.34, x + 0.34, Y(back + 0.05), Y(back + 0.45), zt + 0.62, zt + 0.86, wall);
      turned(out, [x, Y(back + 0.25), zt + 0.86], [[0, 0.2, 1], [0.12, 0.25], [0.3, 0.12], [0.46, 0, 1]], wall, [10, 6]);
    }
    return zt;
  };
  // The balcony rail, with cloths hung over it for the festival.
  block(out, x0, x1, Y(0.02), Y(0.2), f + 0.8, f + 0.95, wall);
  for (const k of range(bays * 4)) block(out, x0 + (k + 0.3) * BAY * 0.25, x0 + (k + 0.62) * BAY * 0.25, Y(0.05), Y(0.16), f, f + 0.8, wall);
  for (const k of range(bays)) {
    const q = rnd(seed * 13 + k, 4);
    if (q > 0.6) continue;
    const a = x0 + (k + 0.15) * BAY;
    const m = q < 0.2 ? striped : CLOTHS[Math.floor(rnd(seed + k, 6) * 5)];
    const L = 1.1 + 0.7 * rnd(seed + k, 7);
    out.push(tag(I.patch({ at: (u, v) => [a + u * BAY * 0.7, Y(-0.05 - 0.05 * Math.sin(u * 22 + seed)), f + 1 - L * (1 - v)], side: g, nu: 18, nv: 2 }), m, [24, 2]));
  }
  if (tall > 0.2) {
    const zt = storey(f, 1.1, 2.9, tall < 0.72);
    if (tall >= 0.72) storey(zt, 2.6, 2.3, true);
  } else {
    // A single storey with an open pavilion on its roof.
    const xm = (x0 + x1) / 2;
    for (const sx of [-1.6, 1.6]) for (const d of [1.4, 4]) pillar(out, xm + sx, Y(d), f, f + 2.4, 0.3, wall);
    block(out, xm - 2, xm + 2, Y(1), Y(4.4), f + 2.4, f + 2.65, wall);
    eave(out, g, Y(1), xm - 2.5, xm + 2.5, f + 2.6, 0.7, 0.35, wall);
    range(4).forEach((k) => block(out, xm - 1.7 + k * 0.4, xm + 1.7 - k * 0.4, Y(1.3 + k * 0.4), Y(4.1 - k * 0.4), f + 2.65 + k * 0.4, f + 3.05 + k * 0.4, wall));
    turned(out, [xm, Y(2.7), f + 4.2], [[0, 0.5, 1], [0.3, 0.6], [0.7, 0.3], [1.2, 0, 1]], wall);
  }
};

/** A market stall at the foot of the arcade: a cloth on bamboo poles and goods laid out beneath. */
const stall = (out, g, x, seed) => {
  const r = (k) => rnd(seed, k);
  const Y = (d) => g * (FRONT - d);
  const w = 2.8 + r(1) * 1.2;
  const reach = 3.6 + r(2);
  const hi = 3.5;
  const lo = 2.45 + 0.3 * r(3);
  for (const s of [-1, 1]) limb(out, [x + s * w * 0.48, Y(reach), 0], [x + s * w * 0.48, Y(reach), lo + 0.15], 0.05, 0.04, bark, [6, 2]);
  const m = r(4) < 0.4 ? striped : CLOTHS[Math.floor(r(5) * 5)];
  out.push(tag(I.patch({ at: (u, v) => [x + (u - 0.5) * w, Y(mix(0.6, reach + 0.2, v)), mix(hi, lo, v) - 0.3 * Math.sin(v * Math.PI) * (0.6 + 0.4 * Math.sin(u * Math.PI)) - 0.14 * Math.sin(u * Math.PI) * v], side: -g, nu: 12, nv: 8 }), m, [12, 8]));
  out.push(tag(I.patch({ at: (u, v) => [x + (u - 0.5) * w, Y(reach + 0.2), lo - 0.14 * Math.sin(u * Math.PI) - (1 - v) * (0.28 + 0.06 * Math.abs(Math.sin(u * 16)))], side: 1, nu: 20, nv: 1 }), m, [30, 1]));
  block(out, x - w * 0.46, x + w * 0.46, Y(1.4), Y(reach - 0.5), 0, 0.35, CLOTHS[3]);
  const kind = Math.floor(r(6) * 4);
  for (const i of range(4)) {
    for (const j of range(2)) {
      const p = [x + (i - 1.5) * w * 0.23, Y(reach - 0.95 - j * 0.85), 0.35];
      if (kind === 0) {
        turned(out, p, [[0, 0.32, 1], [0.16, 0.38, 1]], clay, [12, 2]);
        turned(out, I.add(p, [0, 0, 0.16]), [[0, 0.36, 1], [0.28, 0.1], [0.36, 0, 1]], (i + j) % 3 ? grain : spice, [12, 5]);
      } else if (kind === 1) {
        for (const k of range(1 + ((i + j) % 2))) turned(out, I.add(p, [0, 0, k * 0.5]), [[0, 0.1, 1], [0.12, 0.26], [0.28, 0.27], [0.42, 0.12], [0.5, 0.17, 1]], clay, [12, 8]);
      } else if (kind === 2) {
        for (const k of range(3)) block(out, p[0] - 0.3, p[0] + 0.3, p[1] - 0.3, p[1] + 0.3, 0.35 + k * 0.17, 0.5 + k * 0.17, CLOTHS[(i * 3 + j + k * 2) % 7]);
      } else {
        turned(out, p, [[0, 0.24, 1], [0.3, 0.36, 1]], bark, [12, 3]);
        for (const k of range(5)) ball(out, I.add(p, [0.17 * Math.cos(k * 1.26), 0.17 * Math.sin(k * 1.26), 0.36]), 0.13, k % 2 ? grain : spice, [7, 5]);
      }
    }
  }
};

// People and beasts

/** A person about 1.65 m tall: a wrapped cloth, a turned torso, limbs mid-stride, a turban or a knot of hair, perhaps a load. */
const person = (out, x, y, yaw, seed, { near = true, pull = false, z = 0 } = {}) => {
  const r = (k) => rnd(seed, k);
  const T = placed([x, y, z], yaw, 0.95 + 0.13 * r(1));
  const woman = !pull && r(2) > 0.55;
  const load = !pull && r(3) > 0.8;
  const lean = pull ? 0.22 : 0.02;
  const cloth = CLOTHS[Math.floor(r(4) * 7)];
  const wrap = pull ? CLOTHS[0] : CLOTHS[Math.floor(r(5) * 7)];
  const mesh = near ? [16, 14] : [8, 8];
  const thinMesh = near ? [8, 5] : [5, 3];
  const step = 0.14 + 0.08 * r(6);
  if (woman) {
    loft(out, T, [[0, 0, 0.04, 0.17, 0.2], [0, 0, 0.3, 0.15, 0.18], [0, 0, 0.8, 0.15, 0.19], [0, 0, 1.0, 0.1, 0.14]], wrap, { mesh });
    loft(out, T, [[0, 0, 0.96, 0.11, 0.145], [lean * 0.5, 0, 1.18, 0.11, 0.16], [lean, 0, 1.36, 0.09, 0.19], [lean, 0, 1.44, 0.04, 0.06]], cloth, { mesh });
  } else {
    for (const s of [-1, 1]) {
      limb(out, T([s * step * 0.6, s * 0.09, 0.48]), T([s * step * 1.5, s * 0.09, 0.05]), 0.055, 0.04, skin, thinMesh);
      loft(out, T, [[s * step * 0.85, s * 0.09, 0.34, 0.09, 0.085], [s * step * 0.6, s * 0.09, 0.6, 0.11, 0.1], [0, s * 0.06, 0.88, 0.12, 0.11], [0, 0, 1.0, 0.1, 0.14]], wrap, { mesh });
    }
    loft(out, T, [[0, 0, 0.95, 0.11, 0.145], [lean * 0.5, 0, 1.12, 0.1, 0.14], [lean, 0, 1.32, 0.12, 0.2], [lean, 0, 1.42, 0.06, 0.1], [lean, 0, 1.46, 0.04, 0.05]], r(7) > 0.5 ? cloth : skin, { mesh });
    if (near && r(7) <= 0.5) loft(out, T, [[lean, -0.14, 1.43, 0.05, 0.05], [lean - 0.13, -0.05, 1.28, 0.03, 0.06], [-0.13, 0.06, 1.08, 0.03, 0.06], [-0.1, 0.12, 0.8, 0.03, 0.07]], cloth, { mesh: [8, 8] });
  }
  const hx = lean * 1.2;
  ball(out, T([hx, 0, 1.56]), 0.105, skin, near ? [12, 9] : [7, 5]);
  if (woman) ball(out, T([hx - 0.1, 0, 1.6]), 0.07, gloom, [7, 5]);
  else if (r(8) > 0.25) loft(out, T, [[hx, 0, 1.58, 0.1, 0.1], [hx, 0, 1.63, 0.14, 0.14], [hx, 0, 1.7, 0.12, 0.12], [hx, 0, 1.76, 0, 0]], CLOTHS[Math.floor(r(9) * 3)], { mesh: near ? [12, 6] : [7, 4] });
  else loft(out, T, [[hx, 0, 1.58, 0.112, 0.112], [hx, 0, 1.64, 0.09, 0.09], [hx, 0, 1.68, 0, 0]], gloom, { mesh: [8, 4] });
  const sleeve = woman || r(7) > 0.5 ? cloth : skin;
  for (const s of [-1, 1]) {
    const sh = T([lean, s * 0.19, 1.36]);
    const up = load && s > 0;
    const el = T(pull ? [0.22, s * 0.2, 1.12] : up ? [0.08, s * 0.3, 1.5] : [-s * step * 0.5, s * 0.25, 1.1]);
    const ha = T(pull ? [0.48, s * 0.1, 1.08] : up ? [0.04, s * 0.17, 1.76] : [0.06 - s * step * 0.6, s * 0.24, 0.86]);
    limb(out, sh, el, 0.05, 0.04, sleeve, thinMesh);
    limb(out, el, ha, 0.038, 0.03, skin, thinMesh);
  }
  if (load) {
    if (woman) turned(out, T([hx, 0, 1.68]), [[0, 0.1, 1], [0.12, 0.2], [0.25, 0.19], [0.34, 0.09], [0.4, 0.13, 1]], clay, [12, 8]);
    else {
      turned(out, T([hx, 0, 1.74]), [[0, 0.22, 1], [0.16, 0.31, 1]], bark, [12, 3]);
      turned(out, T([hx, 0, 1.9]), [[0, 0.29, 1], [0.14, 0.16], [0.2, 0, 1]], grain, [12, 4]);
    }
  }
};

/** A temple elephant in its festival cloth, a howdah on its back and the mahout on its neck. */
const elephant = (out, x, y, yaw) => {
  const T = placed([x, y, 0], yaw, 1.08);
  loft(out, T, [[0, 1.75, -1.75, 0.02, 0.05], [0, 1.75, -1.6, 0.5, 0.6], [0, 1.85, -0.9, 0.8, 0.88], [0, 1.85, 0, 0.86, 0.92], [0, 1.95, 0.8, 0.72, 0.85], [0, 2.1, 1.3, 0.5, 0.62]], hide, { axis: "x", mesh: [28, 24] });
  loft(out, T, [[0, 2.2, 1.0, 0.5, 0.6], [0, 2.35, 1.5, 0.52, 0.62], [0, 2.3, 1.95, 0.4, 0.5], [0, 2.1, 2.2, 0.22, 0.28], [0, 2.0, 2.3, 0.02, 0.04]], hide, { axis: "x", mesh: [24, 20] });
  const trunk = [[2.1, 0, 2.05], [2.38, 0, 1.6], [2.42, 0.05, 1.1], [2.36, 0.12, 0.65], [2.5, 0.2, 0.35], [2.7, 0.24, 0.35]];
  trunk.slice(1).forEach((p, i) => limb(out, T(trunk[i]), T(p), 0.24 - i * 0.032, 0.21 - i * 0.032, hide, [12, 5]));
  for (const s of [-1, 1]) {
    for (const [lx, lf] of [[1.0, 0.15], [-1.1, -0.1]]) limb(out, T([lx, s * 0.45, 1.5]), T([lx + s * lf, s * 0.45, 0.12]), 0.32, 0.25, hide, [14, 6]);
    // Ears spread as two thin fans, scalloped at the edge.
    out.push(tag(I.patch({ at: (u, v) => {
      const a = mix(-1.9, 1.5, u);
      const k = v * (0.72 + 0.05 * Math.sin(u * 14));
      return T([1.55 - 0.35 * v + 0.07 * Math.sin(u * 9) * v, s * (0.42 + k * Math.cos(a) * 0.9 + 0.1 * v), 2.3 + k * Math.sin(a) * 1.05]);
    }, nu: 16, nv: 4 }), { ...hide, thin: 0.15 }, [20, 5]));
    const tusk = [[2.12, s * 0.22, 1.85], [2.45, s * 0.29, 1.5], [2.85, s * 0.27, 1.45]];
    limb(out, T(tusk[0]), T(tusk[1]), 0.07, 0.06, ivory, [8, 4]);
    limb(out, T(tusk[1]), T(tusk[2]), 0.06, 0.015, ivory, [8, 4]);
  }
  // The cloth over its back and the plate on its brow.
  out.push(tag(I.patch({ at: (u, v) => {
    const a = mix(-0.22, 1.22, u) * Math.PI;
    const drop = u < 0.16 ? (0.16 - u) * 3.2 : u > 0.84 ? (u - 0.84) * 3.2 : 0;
    return T([mix(-1.35, 0.75, v), 0.94 * Math.cos(a) * (1 + 0.02 * Math.sin(v * 30)), 1.9 + 0.96 * Math.sin(a) - drop]);
  }, side: -1, nu: 28, nv: 6 }), { base: 0.28, tex: "brocade" }, [40, 8]));
  loft(out, T, [[0, 2.5, 1.75, 0.26, 0.38], [0, 2.46, 2.08, 0.16, 0.28], [0, 2.28, 2.27, 0.07, 0.12], [0, 2.15, 2.32, 0, 0]], { base: 0.12, tex: "brocade" }, { axis: "x", mesh: [14, 8] });
  for (const a of [-0.95, 0.35]) for (const s of [-1, 1]) limb(out, T([a, s * 0.5, 2.75]), T([a, s * 0.5, 4.3]), 0.045, 0.045, gold, [6, 2]);
  loft(out, T, [[-0.3, 0, 2.7, 0.85, 0.66], [-0.3, 0, 3.15, 0.9, 0.72]], { base: 0.3, tex: "brocade" }, { mesh: [4, 2] });
  loft(out, T, [[-0.3, 0, 4.15, 1.05, 0.9], [-0.3, 0, 4.3, 1.0, 0.86], [-0.3, 0, 4.65, 0.72, 0.6], [-0.3, 0, 5.0, 0.2, 0.18], [-0.3, 0, 5.35, 0, 0]], striped, { mesh: [20, 12] });
  const seat = T([-0.3, 0, 2.55]);
  person(out, seat[0], seat[1], yaw, 5, { z: seat[2] });
  const neck = T([1.15, 0, 2.05]);
  person(out, neck[0], neck[1], yaw, 12, { z: neck[2] });
};

/** The temple car (ratha): four timber wheels, a carved hull stepping outward, a pillared shrine, and a tower of cloth. */
const car = (out, x, y) => {
  for (const sx of [-1, 1]) for (const s of [-1, 1]) {
    const c = [x + sx * 1.75, y + s * 2.35, 1.25];
    out.push(tag(I.lathe({ base: [c[0], c[1] - 0.22, c[2]], axis: [0, 1, 0], profile: [[0, 0, 1], [0, 1.25, 1], [0.44, 1.25, 1], [0.44, 0, 1]] }), wood, [36, 10]));
    out.push(tag(I.lathe({ base: [c[0], c[1] - 0.45, c[2]], axis: [0, 1, 0], profile: [[0, 0, 1], [0, 0.3, 1], [0.9, 0.3, 1], [0.9, 0, 1]] }), woodDark, [16, 8]));
  }
  let z = 1.5;
  [[1.75, 0.5], [2.0, 0.3], [1.85, 0.55], [2.25, 0.28], [2.1, 0.55], [2.6, 0.3], [2.75, 0.35]].forEach(([w, h], k) => {
    block(out, x - w, x + w, y - w, y + w, z, z + h, k % 2 ? wood : { ...wood, base: 0.4 });
    if (h > 0.45) for (const i of range(7)) statue(out, x + w + 0.02, y + ((i - 3) / 3.4) * w, z, h * 0.95, 500 + k * 9 + i);
    z += h;
  });
  for (const i of range(4)) for (const j of range(4)) if (i % 3 === 0 || j % 3 === 0) limb(out, [x - 1.8 + i * 1.2, y - 1.8 + j * 1.2, z], [x - 1.8 + i * 1.2, y - 1.8 + j * 1.2, z + 2], 0.09, 0.08, gold, [6, 2]);
  block(out, x - 0.9, x + 0.9, y - 0.9, y + 0.9, z, z + 1.6, gloom);
  statue(out, x + 1.15, y, z + 0.1, 1.35, 41);
  const zs = z;
  for (const s of [-1, 1]) {
    // Cloths tied back like curtains at the shrine's corners.
    out.push(tag(I.patch({ at: (u, v) => [x + 1.95 + 0.05 * Math.sin(u * 26), y + s * mix(2.0, mix(1.65, 0.75, Math.pow(v, 2)), u), zs + 2 * v], side: s, nu: 16, nv: 8 }), CLOTHS[1], [20, 8]));
  }
  z += 1.95;
  // The cloth tower: valances of stretched cloth, each storey narrower, up to a dome and a gilt finial.
  const tiers = 6;
  for (const k of range(tiers)) {
    const w0 = 2.55 * Math.pow(0.84, k);
    const h = 0.98 * Math.pow(0.95, k);
    const z0 = z;
    const ring = (w, zz, u, wave) => {
      const a = u * I.TAU;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const q = w / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2);
      return [x + c * q * wave, y + s * q * wave, zz];
    };
    out.push(tag(I.patch({ at: (u, v) => ring(mix(w0 * 1.08, w0 * 0.8, Math.pow(v, 0.7)), z0 + h * v, u, 1), nu: 48, nv: 5 }), k % 2 ? CLOTHS[4] : striped, [64, 6]));
    out.push(tag(I.patch({ at: (u, v) => ring(w0 * 1.1, z0 + 0.1 - (1 - v) * (0.28 + 0.1 * Math.abs(Math.sin(u * 60))), u, 1 + 0.006 * Math.sin(u * 160)), nu: 90, nv: 1 }), CLOTHS[0], [160, 1]));
    z += h;
  }
  turned(out, [x, y, z - 0.05], [[0, 1.05, 1], [0.25, 1.2], [0.7, 1.0], [1.05, 0.4], [1.2, 0.25]], striped, [24, 10]);
  turned(out, [x, y, z + 1.1], [[0, 0.22, 1], [0.35, 0.36], [0.6, 0.14], [0.75, 0.22], [1.5, 0, 1]], gold, [12, 10]);
  pennant(out, [x + 2.4, y + 2.5, 4.6], 3.6, 1, 64);
};

/** A pole with a swallow-tailed banner streaming from it. */
const pennant = (out, [x, y, z], h, g, seed) => {
  limb(out, [x, y, z], [x, y, z + h], 0.06, 0.04, bark, [6, 2]);
  turned(out, [x, y, z + h], [[0, 0.07, 1], [0.12, 0.13], [0.35, 0, 1]], gold, [8, 5]);
  const L = 1.5 + 0.6 * rnd(seed, 3);
  const m = rnd(seed, 4) < 0.5 ? striped : CLOTHS[3];
  const wave = (u) => 0.16 * Math.sin(u * 7 + seed) * u;
  const at = (u, v) => [x + wave(u) + 0.35 * u, y + g * u * L, z + h - 0.1 - v * 0.55 * (1 - 0.3 * u) - 0.25 * u * u];
  out.push(tag(I.patch({ at, side: 1, nu: 14, nv: 4, mask: (u, v) => u < 0.72 + 0.56 * Math.abs(v - 0.5) }), m, [20, 4]));
};

/** A coconut palm: a leaning ringed trunk and a head of drooping fronds cut into leaflets. */
const palm = (out, x, y, h, seed) => {
  const bend = [(rnd(seed, 1) - 0.5) * 3, (rnd(seed, 2) - 0.5) * 3];
  const at = (t) => [x + bend[0] * t * t, y + bend[1] * t * t, h * t];
  for (const k of range(5)) limb(out, at(k / 5), at((k + 1) / 5), 0.24 - k * 0.025, 0.22 - k * 0.025, bark, [8, 2]);
  const c = at(1);
  const n = 30;
  for (const k of range(n)) {
    const a = (k / n) * I.TAU * 2.0 + rnd(seed * 31 + k, 1) * 0.5;
    const rise = mix(1.15, -0.5, k / n) + 0.2 * rnd(seed * 31 + k, 2);
    const L = 4.3 + 1.2 * rnd(seed * 31 + k, 3);
    const dir = [Math.cos(a), Math.sin(a)];
    const sag = 2.9 + 1.3 * rnd(seed + k, 4);
    const frond = (u, v) => {
      const w = (v - 0.5) * 2 * 0.62 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + 0.9 * u)), 0.7);
      const d = L * u * Math.cos(rise * 0.7);
      return [c[0] + dir[0] * d - dir[1] * w, c[1] + dir[1] * d + dir[0] * w, c[2] + L * u * Math.sin(rise) - sag * u * u - 1.3 * Math.abs(w)];
    };
    out.push(tag(I.patch({ at: frond, nu: 10, nv: 4, mask: (u, v) => Math.abs(v - 0.5) < 0.05 || ((u * 30 - Math.abs(v - 0.5) * 5 + 8) % 1) < 0.6 }), leaf, [14, 4]));
  }
  for (const k of range(5)) ball(out, I.add(c, [0.28 * Math.cos(k * 1.3), 0.28 * Math.sin(k * 1.3), -0.3]), 0.17, bark, [6, 4]);
};

/** A shrine of Hemakuta: a pillared porch under a stepped stone pyramid. */
const shrine = (out, x, y, z, s) => {
  block(out, x - 3 * s, x + 3 * s, y - 3 * s, y + 3 * s, z - 5, z + 0.5 * s, granite);
  block(out, x - 2.5 * s, x + 2 * s, y - 2.5 * s, y + 2.5 * s, z + 0.5 * s, z + 3 * s, gloom);
  for (const k of range(4)) block(out, x + 2 * s, x + 2.5 * s, y + (-2.4 + k * 1.45) * s, y + (-1.95 + k * 1.45) * s, z + 0.5 * s, z + 3 * s, granite);
  block(out, x - 3 * s, x + 3 * s, y - 3 * s, y + 3 * s, z + 3 * s, z + 3.5 * s, granite);
  for (const k of range(7)) {
    const w = (2.5 - k * 0.32) * s;
    block(out, x - w, x + w, y - w, y + w, z + (3.5 + k * 0.5) * s, z + (3.85 + k * 0.5) * s, granite);
    block(out, x - w + 0.2 * s, x + w - 0.2 * s, y - w + 0.2 * s, y + w - 0.2 * s, z + (3.85 + k * 0.5) * s, z + (4 + k * 0.5) * s, graniteDark);
  }
  turned(out, [x, y, z + 7 * s], [[0, 0.5 * s, 1], [0.35 * s, 0.65 * s], [0.8 * s, 0.35 * s], [1.2 * s, 0, 1]], granite);
};

// Boulders: rounded blocks from a jittered grid of cells, each with its own height, split by dark clefts.
const boulders = (x, y, size, seed) => {
  const gx = Math.floor(x / size);
  const gy = Math.floor(y / size);
  let best = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const a = gx + i;
    const b = gy + j;
    const cx = (a + 0.2 + 0.6 * M.hash(a, b, seed)) * size;
    const cy = (b + 0.2 + 0.6 * M.hash(a, b, seed + 1)) * size;
    const r = size * (0.45 + 0.4 * M.hash(a, b, seed + 2));
    const d = Math.hypot(x - cx, (y - cy) * 0.9) / r;
    if (d < 1) best = Math.max(best, Math.pow(1 - d * d * d, 0.4) * r);
  }
  return best;
};

const hemakuta = (x, y) => {
  const d = Math.hypot((x + 24) / 62, (y + 66) / 38);
  const dome = 27 * (1 - I.smoothstep(0.3, 1.1, d));
  return dome + 1.15 * boulders(x, y, 6.5, 5) * I.smoothstep(2, 10, dome) * I.smoothstep(0.4, 0.52, M.fbm(x / 22, y / 22, { octaves: 2, seed: 8 })) + 1.2 * M.fbm(x / 9, y / 9, { octaves: 3, seed: 6 });
};

const farHill = (s, d) => {
  // s is metres across the view at 1 km, d how far past the river.
  const peak = (c, w, h) => h * Math.exp(-Math.pow((s - c) / w, 2));
  const ridge = peak(205, 62, 112) + peak(300, 90, 92) + peak(420, 90, 120) + peak(118, 40, 52) + peak(-40, 120, 44) + peak(-165, 60, 82) + peak(-300, 110, 74);
  const body = ridge * Math.sin(Math.PI * 0.5 * Math.min(1, d / 220));
  return body * (0.82 + 0.3 * M.fbm(s / 60, d / 60, { octaves: 3, seed: 12 })) + 0.75 * boulders(s, d, 26, 14) * I.smoothstep(8, 40, body) + 0.5 * boulders(s + 9, d + 5, 12, 15) * I.smoothstep(8, 40, body);
};

/** Shadow casters at a coarse version of each solid's own mesh: a crowd at the kit's 96 segments a limb would not fit. */
const castersOf = (solids) => {
  const tris = [];
  for (const s of solids) {
    if (s.normal) {
      for (const t of s.triangles()) tris.push(t);
      continue;
    }
    const small = (n) => (n > 60 || s.mask ? n : Math.max(Math.min(n, 5), Math.ceil(n * 0.6)));
    const nu = small(s.mesh[0]);
    const nv = small(s.mesh[1]);
    const row = (j) => range(nu + 1).map((i) => s.point(i / nu, j / nv)[0]);
    let a = row(0);
    for (let j = 0; j < nv; j++) {
      const b = row(j + 1);
      for (let i = 0; i < nu; i++) {
        if (s.mask && !s.mask((i + 0.5) / nu, (j + 0.5) / nv)) continue;
        tris.push([a[i], a[i + 1], b[i + 1]], [a[i], b[i + 1], b[i]]);
      }
      a = b;
    }
  }
  return tris;
};

export const scene = ({ res = RES } = {}) => {
  // A level camera with a shifted lens, like an architectural photograph: the tower's verticals stay vertical.
  const cam = I.perspective({ eye: EYE, target: [0, EYE[1], EYE[2]], scale: FOCAL / EYE[0], offset: [WIDTH * 0.5 + (EYE[1] * FOCAL) / EYE[0], HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0075, height: 5, haze: 0.00062, start: 34 });

  const solids = gopuram();
  // The temple's outer wall either side of the gate, and the court seen through it.
  for (const g of [-1, 1]) {
    block(solids, -6, -4, g * 13, g * 62, 0, 6.2, granite);
    kapota(solids, -4, g > 0 ? 13 : -62, g > 0 ? 62 : -13, 6.2, 0.6, 0.7, granite);
    for (const k of range(24)) turned(solids, [-4.6, g * (14 + k * 2), 6.8], [[0, 0.6, 1], [0.4, 0.7], [0.9, 0.35], [1.2, 0, 1]], granite, [10, 6]);
    // Stone lamp columns before the gate.
    block(solids, 12.2, 13.8, g * 9 - 0.8, g * 9 + 0.8, 0, 1.1, granite);
    limb(solids, [13, g * 9, 1.1], [13, g * 9, 10.2], 0.34, 0.24, granite, [8, 3]);
    for (const k of range(4)) turned(solids, [13, g * 9, 3 + k * 1.9], [[0, 0.3, 1], [0.12, 0.75, 1], [0.24, 0.75, 1], [0.3, 0.3, 1]], granite, [12, 5]);
    turned(solids, [13, g * 9, 10.2], [[0, 0.5, 1], [0.3, 0.62], [0.8, 0.5], [1.5, 0, 1]], gold, [12, 8]);
  }
  block(solids, -52, -50, -14, 14, 0, 8, graniteDark);
  block(solids, -50, -49.9, -1.3, 1.3, 0, 4.6, gloom);
  for (const g of [-1, 1]) pillar(solids, -49, g * 2, 0, 5, 0.5, granite);

  // The two sides of the street, house after house from the gate to beside the eye.
  let seed = 3;
  for (const g of [-1, 1]) {
    let x = 14 + (g > 0 ? 2 : 0);
    while (x < 124) {
      const bays = 2 + Math.floor(rnd(seed, 77 + g) * 4);
      house(solids, g, x, bays, seed++);
      x += bays * BAY + (rnd(seed, 5) > 0.75 ? 1.1 : 0.06);
    }
    for (let k = 0, sx = 22; sx < 121; k++, sx += 5.2 + 3.4 * rnd(k, 50 + g)) stall(solids, g, sx, 200 + k * 3 + g);
    for (const k of range(6)) pennant(solids, [28 + k * 15.5 + (g > 0 ? 6 : 0), g * 9.6, 0], 7.4 + rnd(k, 60 + g), -g, 300 + k + g * 10);
  }

  // Coconut palms in the gardens behind the houses.
  for (const [px, py, h] of [[98, -27, 14], [93, -31, 17], [66, -28, 12.5], [46, -27, 13], [24, -27, 12], [99, 28, 14], [88, 36, 17.5], [74, 27, 15], [64, 35, 18], [50, 28, 14.5], [38, 37, 17], [24, 27, 13.5], [10, 38, 16], [-2, 46, 15], [8, -44, 14]]) palm(solids, px, py, h, Math.round(px * 3 + py + 200));

  car(solids, 79, 6.6);
  // Two ropes down the street toward us, and the men hauling on them.
  for (const g of [-1, 1]) {
    const a = [81.4, 6.6 + g * 1.2, 1.5];
    const b = [104, 5.2 + g * 1.5, 1.05];
    for (const k of range(8)) {
      const p = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], Math.min(1, t * 3))];
      limb(solids, p(k / 8), p((k + 1) / 8), 0.055, 0.055, gloom, [5, 1]);
    }
    for (const k of range(11)) person(solids, 85 + k * 1.75, mix(a[1], b[1], (3.6 + k * 1.75) / 22.6) + g * (k % 2 ? 0.34 : -0.3), -0.06, 700 + k * 5 + g, { pull: true });
  }
  elephant(solids, 99, -3.2, 0.22);
  person(solids, 102.4, -1.2, 0.1, 911);
  person(solids, 101.6, -5.6, 0.1, 917);

  // The crowd, in knots along the street, most of them drawn toward the gate and the car.
  let placedPeople = 0;
  const spots = [];
  for (let k = 0; placedPeople < 190 && k < 2600; k++) {
    const t = rnd(k, 400);
    const px = 4 + 111 * Math.pow(t, 0.8);
    const py = (rnd(k, 401) - 0.5) * 22.5;
    if (M.fbm(px / 9, py / 5, { octaves: 2, seed: 70 }) < 0.47) continue;
    if (px > 74 && px < 107 && py > 1.8) continue;
    if (px > 108) continue;
    if (px > 94 && px < 111 && py > -5.6 && py < 0.2) continue;
    if (Math.abs(px - 13) < 1.6 && Math.abs(Math.abs(py) - 9) < 1.5) continue;
    if (spots.some(([a, b]) => Math.hypot(a - px, b - py) < 0.75)) continue;
    spots.push([px, py]);
    person(solids, px, py, rnd(k, 402) < 0.66 ? Math.PI + (rnd(k, 403) - 0.5) * 1.1 : (rnd(k, 404) - 0.5) * 2.6, 1000 + k, { near: px > 70 });
    placedPeople++;
  }
  // People on the balconies, watching the car go by.
  for (const k of range(26)) {
    const g = k % 2 ? 1 : -1;
    person(solids, 34 + k * 3.35, g * (FRONT + 0.55), -g * Math.PI * 0.5 + (rnd(k, 410) - 0.5), 3000 + k, { z: 5.05, near: k > 12 });
  }

  for (const [sx, sy, s] of [[-14, -56, 0.8], [-30, -48, 0.8], [-44, -42, 0.75], [4, -62, 0.8]]) shrine(solids, sx, sy, 27 * (1 - I.smoothstep(0.3, 1.1, Math.hypot((sx + 24) / 62, (sy + 66) / 38))) + 0.6, s);

  const casters = solids.slice();
  // The street and the ground beyond, its rows spaced in distance so they fall evenly on screen.
  solids.push(tag(I.patch({ at: (u, v) => {
    const d = 14 * Math.pow(90, v);
    const s = (u - 0.5) * 2.2 * d;
    return [EYE[0] - d, EYE[1] + s, -0.02 + 0.05 * M.fbm(s / 2, d / 3, { octaves: 2, seed: 9 })];
  }, nu: 60, nv: 120 }), earth, [60, 140]));
  const hill = tag(I.patch({ at: (u, v) => {
    const x = mix(-95, 70, v);
    const y = mix(-25, -130, u);
    return [x, y, hemakuta(x, y) - 1];
  }, nu: 150, nv: 150 }), rockMat, [190, 190]);
  solids.push(hill);
  const far = tag(I.patch({ at: (u, v) => {
    const s = mix(-520, 620, u);
    const d = 250 * v;
    const k = (1000 + d) / 1000;
    return [EYE[0] - 1000 - d, EYE[1] + s * k, farHill(s, d) - 2];
  }, nu: 200, nv: 40 }), farRock, [420, 60]);
  solids.push(far);
  // Kites wheeling over the tower.
  const birds = [[-9, 17, 49, 1.5], [6, 22, 45.5, 1.7], [-2, 25.5, 48.5, 1.3], [20, -21, 43, 1.4], [8, -25, 46, 1.2]];
  birds.forEach(([x, y, z, s], k) => {
    for (const g of [-1, 1]) {
      const tilt = 0.25 * Math.sin(k * 2.1);
      solids.push(tag(I.patch({ at: (u, v) => [x + (v - 0.5) * 0.5 * s * (1 - u * 0.7), y + g * u * s, z + s * (0.42 * Math.sin(u * 2.3) + g * tilt * u) + (v - 0.5) * 0.28 * s * (1 - u)], nu: 6, nv: 1 }), gloom, [8, 1]));
    }
  });

  const G = M.gbuffer(solids, cam, { res, mesh: (s) => s.mesh });
  const N = G.w * G.h;
  const at = (buf, i) => [buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]];

  // Everything the sun doesn't change, once, as flat arrays so a new hour only has to light them.
  const fixed = new Float32Array(N);
  const through = new Float32Array(N);
  const albedo = new Float32Array(N);
  const skylit = new Float32Array(N);
  const list = new Int32Array(N);
  let count = 0;
  for (let i = 0; i < N; i++) {
    const X = i % G.w;
    const Yc = (i - X) / G.w;
    const k = G.id[i];
    if (k < 0) {
      const dir = M.ray(cam, G.res, X + 0.5, Yc + 0.5);
      // A grey morning sky, darker overhead, pale in the dust over the roofs, with long thin bars of cloud.
      const span = 1 / Math.max(0.05, dir[2] + 0.05);
      const cloud = I.smoothstep(0.48, 0.8, M.fbm(dir[1] * span * 0.9 + 3, span * 1.5, { octaves: 5, seed: 33 }));
      fixed[i] = mix(0.2, 0.7, I.smoothstep(0, 0.34, dir[2])) - 0.17 * cloud * I.smoothstep(0.02, 0.2, dir[2]);
      continue;
    }
    const s = solids[k];
    const m = s.mat;
    const p = at(G.p, i);
    const n = at(G.n, i);
    const toEye = I.sub(EYE, p);
    if (m.thin && I.dot(n, toEye) < 0) {
      for (let c = 0; c < 3; c++) G.n[i * 3 + c] *= -1;
    }
    let grit = 0;
    if (m.tex === "stucco") grit = 0.1 * (M.fbm(p[1] * 1.6, p[2] * 0.5 + p[0], { octaves: 3, seed: 2 }) - 0.5);
    else if (m.tex === "stone") grit = 0.1 * (M.hash(Math.floor((p[0] + p[1]) / 1.3), Math.floor(p[2] / 0.6), 3) - 0.5) + 0.14 * (M.fbm(p[0] * 2 + p[1] * 2, p[2] * 2, { octaves: 2, seed: 5 }) - 0.5);
    else if (m.tex === "earth") {
      const rut = Math.exp(-Math.pow((Math.abs(p[1] - 0.6 - 0.8 * Math.sin(p[0] / 23)) - 0.9) / 0.16, 2)) + Math.exp(-Math.pow((Math.abs(p[1] + 3.4 + 0.6 * Math.sin(p[0] / 17)) - 0.85) / 0.14, 2));
      grit = 0.3 * (M.fbm(p[0] * 0.5, p[1] * 1.1, { octaves: 4, seed: 11 }) - 0.5) + 0.16 * (M.noise(p[0] * 5, p[1] * 5, 13) - 0.5) + 0.11 * rut * M.noise(p[0] * 0.7, p[1], 15);
      if (M.hash(Math.floor(p[0] * 7), Math.floor(p[1] * 7), 16) > 0.985) grit += 0.25;
    } else if (m.tex === "rock") {
      const z = s === far ? 12 : 2.4;
      grit = 0.35 * (M.fbm(p[1] / z, p[2] / z + p[0] / z, { octaves: 4, seed: 21 }) - 0.5);
      const scrub = s === far ? I.smoothstep(50, 6, p[2]) : I.smoothstep(0.55, 0.7, M.fbm(p[0] / 6, p[1] / 6, { octaves: 3, seed: 23 }));
      grit += 0.3 * scrub;
    } else if (m.tex === "wood") grit = 0.22 * (M.noise(p[0] * 1.2 + p[1] * 1.2, p[2] * 12, 25) - 0.5);
    else if (m.tex === "hide") grit = 0.16 * (M.fbm(p[1] * 5, p[2] * 9, { octaves: 3, seed: 27 }) - 0.5);
    else if (m.tex === "cloth") grit = 0.07 * (M.noise(p[0] * 9 + p[1] * 9, p[2] * 2, 29) - 0.5);
    else if (m.tex === "stripe") grit = Math.floor((p[0] + p[1]) / 0.42) & 1 ? 0.48 : 0;
    else if (m.tex === "brocade") grit = 0.34 * ((Math.floor((p[0] + p[1]) / 0.2) + Math.floor(p[2] / 0.2)) & 1) - 0.1;
    else if (m.tex === "grain") grit = 0.2 * (M.noise(p[0] * 26, p[1] * 26 + p[2] * 20, 31) - 0.5);
    const bank = 0.4 + 1.2 * M.fbm(p[0] / 26, p[1] / 14 + p[2] / 9, { octaves: 3, seed: 41 });
    const t = fog.through(p, bank);
    through[i] = t;
    fixed[i] = FOG * (1 - t);
    albedo[i] = 1 - Math.min(0.92, Math.max(0, m.base + grit));
    // Ambient occlusion: how much of the sky the nearest surroundings shut out, from the G-buffer itself.
    const dist = Math.hypot(...toEye);
    const R = s === far ? 30 : s === hill ? 5 : 1.7;
    const px = Math.min(46, (R * FOCAL * res) / dist);
    let occ = 0;
    const nn = at(G.n, i);
    const spin = M.hash(X, Yc, 51) * I.TAU;
    for (let q = 0; q < 14; q++) {
      const a = spin + q * 2.4;
      const rr = px * Math.sqrt((q + 0.5) / 14);
      const qx = Math.round(X + rr * Math.cos(a));
      const qy = Math.round(Yc + rr * Math.sin(a));
      if (qx < 0 || qy < 0 || qx >= G.w || qy >= G.h) continue;
      const j = qy * G.w + qx;
      if (G.id[j] < 0) continue;
      const vx = G.p[j * 3] - p[0];
      const vy = G.p[j * 3 + 1] - p[1];
      const vz = G.p[j * 3 + 2] - p[2];
      const L = Math.hypot(vx, vy, vz) + 1e-6;
      if (L > R * 1.6) continue;
      occ += Math.max(0, (vx * nn[0] + vy * nn[1] + vz * nn[2]) / L - 0.12) * (1 - L / (R * 1.6));
    }
    skylit[i] = Math.max(0.12, 1 - (2.7 * occ) / 14) * (0.72 + 0.28 * nn[2]);
    const inside = Math.abs(p[1]) - FRONT - 0.3;
    if (inside > 0 && p[0] > 12 && p[0] < 128 && p[2] < 4.6 && s !== hill) skylit[i] *= Math.max(0.3, Math.exp(-inside / 2.6));
    if (t > 0.01) list[count++] = i;
  }
  return { cam, G, solids, fixed, through, albedo, skylit, list: list.slice(0, count), tris: castersOf(casters), threshold: M.grain(G.w, G.h, { seed: 4, clump: 0.25, size: 2 }) };
};

/** The tone of every cell at a solar time, 0 paper to 1 ink, before the grain. */
export const toneAt = (S, hours, { size = 2048 } = {}) => {
  const { G } = S;
  const { light } = sunAt(hours);
  const shadow = I.shadowMap(null, light, { size, tris: S.tris, soft: 1.2 });
  const tone = S.fixed.slice();
  const p = [0, 0, 0];
  const n = [0, 0, 0];
  // Sun off the street and the walls opposite warms the shade.
  const bounce = 0.2 * Math.max(0, light[2]);
  const hl = Math.hypot(light[0], light[1]) + 1e-6;
  const hx = light[0] / hl;
  const hy = light[1] / hl;
  for (const i of S.list) {
    for (let c = 0; c < 3; c++) {
      p[c] = G.p[i * 3 + c];
      n[c] = G.n[i * 3 + c];
    }
    const m = S.solids[G.id[i]].mat;
    let l = I.dot(n, light);
    let sun = 0;
    if (l > 0) sun = l * shadow.lit(p, n);
    else if (m.thin) sun = -l * m.thin * shadow.lit(p, I.mul(n, -1));
    let level = S.skylit[i] * (0.33 * (0.8 + 0.5 * (n[0] * hx + n[1] * hy)) + bounce * (1 - 0.6 * n[2])) + 0.86 * sun;
    if (m.gloss && l > 0) level += m.gloss * Math.pow(l, 6);
    level = Math.min(1.06, level) * S.albedo[i];
    let t = Math.min(1, Math.max(0, 1 - Math.pow(level, 0.8)));
    t = mix(t, t * t * (3 - 2 * t), 0.75);
    tone[i] += t * S.through[i];
  }
  return M.bloom(tone, G.w, G.h, { threshold: 0.82, r: 7 * (G.res / 2), strength: 0.16 });
};

/** A tone field printed through the grain. A negative plate inks the light. */
export const printed = (S, tone, { negative = false } = {}) => {
  const t = negative ? tone.map((x) => 1 - x) : tone;
  return M.film(t, S.threshold, { amount: 0.36 });
};
