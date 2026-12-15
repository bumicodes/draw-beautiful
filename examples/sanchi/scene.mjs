import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The Great Stupa at Sanchi soon after its last gateway went up, at the end of the first century BCE, seen from the
// south-west on a winter afternoon. World units are metres: x east, y north, z up from the hilltop, the stupa at the origin.
//
// From the sources read for this plate: the dome's 36.6 m and 16.46 m (taken here as the width over the drum and the height of
// the flat top), the drum with its walk and double stair, the plain railings copied from carpentry, the square railing on top
// with three parasols on one mast, four gateways at the compass points, the southern the first and set before the stair, each of two
// square pillars, capitals (lions south, elephants north and east, dwarfs west) and three architraves with rolled ends, and
// beside the southern one Ashoka's pillar, some 42 feet high with four lions on it. The reliefs never show the Buddha as a man: a wheel,
// a tree, a throne or a stupa stands for him, and that is all that stands for him here.
// From general knowledge of the monument, not checked against a survey: the gateway (8.6 m to its top beam, 10.5 m with the crown),
// the great railing (3.1 m), the drum (4.9 m), the bends of the entrances, the places of the scenes on the beams.
// Guesses: the dome's coat of lime plaster, the spacing of the parasols, the steps' number, the trees and the people. The Archaeological Survey
// rebuilt much of the stupa in the 1910s, so even what stands is partly a reconstruction.

const { range, mix, rnd, tag, turned, limb, ball, loft } = K;

export const WIDTH = 760;
export const HEIGHT = 500;
const LATITUDE = 23.48;
const DECLINATION = -17;
const EYE = [-14.5, -55, 4.6];
const YAW = 17;
const FOCAL = 800;
const HORIZON = 330;

const DRUM = 18.3;
const BERM = 4.9;
const TOP = 16.46;
const RAIL = 23;
const GATE = 26.6;

const sand = { base: 0.2, tex: "stone", reach: 0.9 };
const sandPale = { base: 0.14, reach: 0.9 };
const sandDark = { base: 0.4, tex: "stone", reach: 0.9 };
const railing = { base: 0.29, tex: "stone", reach: 1.2 };
const plaster = { base: 0.27, tex: "stucco" };
const masonry = { base: 0.48, tex: "stone" };
const polished = { base: 0.3, gloss: 0.25 };
const beast = { base: 0.3, reach: 0.9 };
const robe = { base: 0.5, tex: "cloth", thin: 0.3 };

// Relief: heights in metres on a wall, x along it and z up it. Nothing here is drawn; the sun finds it.
const bump = (x, z, a, b) => Math.max(0, 1 - (x / a) ** 2 - (z / b) ** 2);
const cell = (s, w) => s - w * Math.round(s / w);
const D = 0.055;
/** A standing worshipper, h tall, feet at z = 0: turban, joined hands, a cloth to the shin. */
const man = (x, z, h) => {
  if (z < 0 || z > h * 1.05 || Math.abs(x) > h * 0.24) return 0;
  const X = x / h;
  const Z = z / h;
  return D * Math.sqrt(Math.max(bump(X + 0.055, Z - 0.17, 0.045, 0.2), bump(X - 0.055, Z - 0.17, 0.045, 0.2), bump(X, Z - 0.42, 0.115, 0.1), bump(X, Z - 0.62, 0.13, 0.13), bump(Math.abs(X) - 0.14, Z - 0.6, 0.035, 0.13), 0.9 * bump(X, Z - 0.83, 0.07, 0.085), bump(X, Z - 0.94, 0.1, 0.055)));
};
/** A crowd: rows of men, a little uneven. */
const crowd = (x, z, h, seed) => {
  const w = h * 0.36;
  const k = Math.round(x / w);
  const q = M.hash(k, 3, seed);
  return man(x - k * w - (q - 0.5) * w * 0.3, z - 0.06 * h * q, h * (0.9 + 0.1 * q));
};
const leafy = (x, z, r) => (Math.hypot(x, z) > r ? 0 : 0.4 * D + 0.6 * D * Math.abs(Math.sin(x * 38 + Math.sin(z * 30)) * Math.sin(z * 42 + Math.cos(x * 26))));
/** The tree of the awakening over an empty throne, a parasol above it. */
const bodhi = (x, z, h) => {
  const X = x / h;
  const Z = z / h;
  const crown = Math.max(...[[0, 0.72, 0.17], [-0.15, 0.62, 0.12], [0.15, 0.62, 0.12], [0, 0.56, 0.12]].map(([a, b, r]) => leafy(x - a * h, z - b * h, r * h)));
  const trunk = Math.abs(X) < 0.035 + 0.03 * (Z < 0.3 ? 1 : 0) && Z > 0.2 && Z < 0.55 ? D * 0.8 : 0;
  const throne = Math.abs(X) < 0.17 && Z > 0 && Z < 0.2 ? (Z > 0.15 || Z < 0.04 ? D : D * 0.7) : 0;
  const shade = Z > 0.89 ? D * Math.sqrt(bump(X, Z - 0.89, 0.2, 0.08)) : 0;
  return Math.max(crown, trunk, throne, shade);
};
/** The wheel of the law on its post. */
const wheel = (x, z, r) => {
  const d = Math.hypot(x, z);
  if (d > r * 1.06) return 0;
  const a = Math.atan2(z, x);
  const rim = d > r * 0.8 ? D : 0;
  const spoke = Math.abs(Math.sin(a * 8)) < 0.5 ? D * 0.75 : 0.15 * D;
  return Math.max(rim, d < r * 0.2 ? D * 1.1 : spoke);
};
/** A stupa with its drum, railings and parasols. */
const mound = (x, z, h) => {
  const X = x / h;
  const Z = z / h;
  if (Z < 0 || Z > 1 || Math.abs(X) > 0.46) return 0;
  if (Z < 0.2) return Math.abs(X) < 0.42 ? (Math.abs(cell(X, 0.09)) < 0.025 || Z > 0.16 ? D : D * 0.55) : 0;
  const dome = D * 1.25 * Math.sqrt(bump(X, Z - 0.2, 0.37, 0.5));
  const box = Z > 0.64 && Z < 0.78 && Math.abs(X) < 0.1 ? D : 0;
  const shade = Math.max(bump(X, Z - 0.83, 0.2, 0.05), bump(X, Z - 0.93, 0.14, 0.05)) > 0 ? D : 0;
  return Math.max(dome, box, shade);
};
/** An elephant, facing +x (flip with a negative g). */
const tusker = (x, z, h, g = 1) => {
  const X = (g * x) / h;
  const Z = z / h;
  if (Z < 0 || Z > 1.1 || Math.abs(X) > 0.95) return 0;
  return D * 1.2 * Math.sqrt(Math.max(bump(X + 0.05, Z - 0.6, 0.44, 0.27), bump(X - 0.42, Z - 0.72, 0.2, 0.2), bump(X - 0.62, Z - 0.42, 0.07, 0.36), bump(X - 0.22, Z - 0.2, 0.09, 0.27), bump(X + 0.3, Z - 0.2, 0.09, 0.27), 0.8 * bump(X - 0.3, Z - 0.66, 0.09, 0.17)));
};
/** A horse or lion pacing toward +x. */
const steed = (x, z, h, g = 1) => {
  const X = (g * x) / h;
  const Z = z / h;
  if (Z < 0 || Z > 1.1 || Math.abs(X) > 0.75) return 0;
  return D * 1.1 * Math.sqrt(Math.max(bump(X, Z - 0.55, 0.38, 0.16), bump(X - 0.36, Z - 0.75, 0.12, 0.2), bump(X - 0.48, Z - 0.88, 0.13, 0.08), bump(X - 0.27, Z - 0.22, 0.05, 0.25), bump(X - 0.12, Z - 0.22, 0.05, 0.25), bump(X + 0.3, Z - 0.22, 0.05, 0.25), bump(X + 0.2, Z - 0.2, 0.05, 0.23), bump(X + 0.45, Z - 0.5, 0.04, 0.2)));
};
/** A lotus stem rolling along, with a flower in each turn. */
const vine = (x, z, w) => {
  const k = Math.round(x / w);
  const g = k & 1 ? 1 : -1;
  const d = Math.hypot(x - k * w, z);
  const stem = Math.abs(z - g * 0.34 * w * Math.cos((Math.PI * (x - k * w)) / w)) < 0.06 * w ? D : 0;
  const a = Math.atan2(z, x - k * w);
  const flower = d < 0.34 * w ? D * (d < 0.1 * w ? 1 : 0.55 + 0.45 * Math.cos(a * 8)) : 0;
  return Math.max(stem, flower);
};
/** A carved railing, the border under every scene. */
const paling = (x, z, h) => (z > h * 0.82 || Math.abs(cell(x, h * 0.62)) < h * 0.13 ? D * 0.85 : Math.abs(cell(z, h * 0.4)) < h * 0.11 ? D * 0.6 : 0);
/** A volute: the beam's end rolled up. */
const spiral = (x, z, r, g) => {
  const d = Math.hypot(x, z);
  const a = Math.atan2(z, g * x);
  return d < 0.1 * r ? D * 1.4 : D * 1.4 * (0.5 + 0.5 * Math.cos((d / r) * 4.2 * I.TAU - a));
};

// The scenes on the square faces, w wide and h high, z from 0.
const SCENES = [
  (x, z, w, h) => Math.max(bodhi(x, z - 0.02, h * 0.95), man(Math.abs(x) - w * 0.33, z, h * 0.52), 0.8 * man(Math.abs(x) - w * 0.36, z - h * 0.5, h * 0.36)),
  (x, z, w, h) => Math.max(wheel(x, z - h * 0.64, w * 0.29), Math.abs(x) < w * 0.07 && z < h * 0.4 ? D : 0, man(Math.abs(x) - w * 0.32, z, h * 0.5), leafy(Math.abs(x) - w * 0.36, z - h * 0.86, w * 0.14)),
  (x, z, w, h) => Math.max(crowd(x, z, h * 0.46, 5), 0.8 * crowd(x + 0.07, z - h * 0.5, h * 0.42, 8)),
  (x, z, w, h) => Math.max(mound(x, z, h * 0.94), man(Math.abs(x) - w * 0.4, z, h * 0.42), 0.8 * leafy(Math.abs(x) - w * 0.36, z - h * 0.78, w * 0.15)),
  (x, z, w, h) => Math.max(tusker(x + w * 0.06, z, h * 0.5), man(x + w * 0.1, z - h * 0.44, h * 0.34), 0.8 * crowd(x, z - h * 0.66, h * 0.3, 12)),
];
/** A pillar's face: panels one over another between borders of vine, a carved railing under each, a tall guardian or vine at the foot. */
const shaft = (w, h, seed, plain) => (x, z) => {
  if (z < 0 || z > h) return D;
  const b = w * 0.11;
  const edge = w / 2 - Math.abs(x);
  if (edge < 0.018) return D * 0.9;
  if (edge < b) return D * (0.45 + 0.45 * Math.sin((z * I.TAU) / 0.15) * Math.sin(((edge - 0.018) / (b - 0.018)) * Math.PI));
  const n = 4;
  const ph = h / n;
  const k = Math.min(n - 1, Math.floor(z / ph));
  const t = z - k * ph;
  if (t < 0.12) return paling(x, t, 0.12);
  if (plain) return vine(x * 0.9, cell(z, w * 0.62), w * 0.62);
  const q = k === 0 ? 2 : (k * 2 + seed) % SCENES.length;
  if (k === 0 && seed % 2) return Math.max(man(x, t - 0.13, ph - 0.17), 0.4 * leafy(Math.abs(x) - 0.2, t - 0.75, 0.1));
  return SCENES[q](x, t - 0.13, w - 2 * b, ph - 0.16);
};
/** A beam's face: t is the height over its lower edge. `theme` says what runs along the middle. */
const beam = (H, theme, seed) => (x, t) => {
  if (t < 0.075) return paling(x, t, 0.075);
  if (t > H - 0.035) return D;
  const z = t - 0.08;
  const h = H - 0.13;
  const a = Math.abs(x);
  if (a > 1.78) {
    const q = a - 2.22;
    if (theme === "lotus") return vine(a, z - h / 2, h * 0.8);
    return Math.max(seed % 2 ? tusker(q, z, h * 0.75, -1) : steed(q + 0.08, z, h * 0.7, -1), man(q - 0.36, z, h * 0.8), man(q + 0.36, z, h * 0.75), 0.6 * leafy(q, z - h * 0.86, 0.14));
  }
  if (theme === "lotus") return Math.max(vine(x, z - h / 2, h * 0.95), a > 1 ? man(a - 1.06, z, h * 0.8) : 0);
  if (theme === "stupas") {
    const k = Math.round(x / 0.42);
    return Math.max(k & 1 ? bodhi(x - k * 0.42, z, h) : mound(x - k * 0.42, z, h), 0.8 * man(Math.abs(cell(x - 0.21, 0.42)) - 0.02, z, h * 0.5));
  }
  // King Ashoka comes to the stupa of Ramagrama: the stupa in the middle, his train on one side, its keepers on the other.
  const c = mound(x, z, h * 0.98);
  if (a < 0.28) return c;
  if (x > 0) return Math.max(x > 0.75 ? tusker(x - 1.12, z, h * 0.62, -1) : steed(x - 0.55, z, h * 0.6, -1), 0.9 * crowd(x, z - h * 0.5, h * 0.48, seed));
  return Math.max(crowd(x, z, h * 0.56, seed + 4), 0.7 * leafy(cell(x, 0.3), z - h * 0.8, 0.13));
};

/** A place in the world: `T` sets points, `N` turns directions. The front of everything built in it faces local -y. */
const frame = (c, turn) => {
  const C = Math.round(Math.cos(turn) * 1e9) / 1e9;
  const S = Math.round(Math.sin(turn) * 1e9) / 1e9;
  const N = ([x, y, z]) => [x * C - y * S, x * S + y * C, z];
  return { c, turn, N, T: (p) => I.add(N(p), c) };
};
const then = (F, pos, yaw, s = 1) => {
  const P = K.placed(pos, yaw, s);
  return (p) => F.T(P(p));
};
/** The kit hands a relief its place along the wall in the world; this puts it back in the wall's own. */
const carved = (F, n, fn, mat = sand) => {
  const a = F.N([-n[1], n[0], 0]);
  const s0 = I.dot(F.c, a);
  return { ...mat, tex: undefined, depth: D, relief: (s, z) => fn(s - s0, z) };
};
const skin = (out, at, outward, mat, mesh = [1, 1]) => {
  const p = I.patch({ at, nu: mesh[0], nv: mesh[1] });
  const side = I.dot(p.point(0.5, 0.5)[1], outward) < 0 ? -1 : 1;
  out.push(tag(I.patch({ at, side, nu: mesh[0], nv: mesh[1] }), mat, mesh));
};
const SIDES = { front: [0, -1, 0], back: [0, 1, 0], left: [-1, 0, 0], right: [1, 0, 0] };
/** A block in a place, with carving on the faces named. */
const cut = (out, F, x0, x1, y0, y1, z0, z1, mat, carving = {}) => {
  const q = (pts, n, m) => out.push(tag(I.face({ points: pts.map(F.T), outward: F.N(n), along: F.N(n[2] ? [1, 0, 0] : [-n[1], n[0], 0]) }), m));
  const m = (k) => (carving[k] ? carved(F, SIDES[k], carving[k], mat) : mat);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], SIDES.front, m("front"));
  q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], SIDES.back, m("back"));
  q([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], SIDES.left, m("left"));
  q([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], SIDES.right, m("right"));
  q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], mat);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], mat);
};

// Beasts in the round. Each faces +x in its own place `T`, `s` its size.

/** The forepart of a seated lion: upright on straight forelegs, a ruff of locks round a blunt face. */
const lion = (out, T, s, mat) => {
  loft(out, T, [[-0.02, 0, 0, 0.22, 0.2], [-0.02, 0, 0.3, 0.2, 0.2], [0.03, 0, 0.55, 0.22, 0.22], [0.05, 0, 0.75, 0.16, 0.2], [0.02, 0, 0.95, 0.05, 0.05]], mat, { mesh: [14, 10] });
  // The ruff, three collars of pointed locks.
  for (const [z, x, r, drop] of [[0.98, 0.1, 0.2, 0.3], [0.84, 0.1, 0.25, 0.28], [0.68, 0.09, 0.26, 0.26]]) out.push(tag(I.patch({ at: (u, v) => {
    const a = u * I.TAU;
    const lock = Math.abs(((u * 11) % 1) - 0.5) * 2;
    const q = r * (0.55 + 0.5 * Math.sin(Math.min(1, v * 1.3) * Math.PI * 0.5)) * (1 + 0.09 * (1 - lock));
    return T([x + q * 0.9 * Math.cos(a), q * Math.sin(a), z - v * drop * (0.72 + 0.4 * (1 - lock))]);
  }, side: -1, nu: 44, nv: 5 }), mat, [44, 5]));
  // Skull, broad muzzle, brow, ears, and the open jaws.
  ball(out, T([0.17, 0, 0.94]), 0.155 * s, mat, [14, 10]);
  loft(out, T, [[0, 0.9, 0.18, 0.12, 0.12], [0, 0.895, 0.3, 0.1, 0.09], [0, 0.895, 0.39, 0.095, 0.075], [0, 0.9, 0.42, 0, 0]], mat, { axis: "x", mesh: [14, 8] });
  loft(out, T, [[0, 0.8, 0.2, 0.08, 0.05], [0, 0.785, 0.33, 0.07, 0.035], [0, 0.785, 0.37, 0, 0]], mat, { axis: "x", mesh: [10, 5] });
  out.push(tag(I.sphere({ center: T([0.3, 0, 0.82]), radius: 0.055 * s }), K.gloom, [8, 6]));
  for (const g of [-1, 1]) {
    ball(out, T([0.28, g * 0.065, 0.995]), 0.045 * s, mat, [8, 6]);
    out.push(tag(I.sphere({ center: T([0.315, g * 0.062, 0.965]), radius: 0.022 * s }), K.gloom, [6, 4]));
    ball(out, T([0.12, g * 0.13, 1.07]), 0.05 * s, mat, [8, 6]);
    limb(out, T([0.16, g * 0.12, 0.6]), T([0.22, g * 0.12, 0.07]), 0.08 * s, 0.06 * s, mat, [10, 5]);
    out.push(tag(I.patch({ at: (u, v) => {
      const a = u * I.TAU;
      const b = mix(-0.1, 0.5, v) * Math.PI;
      return T([0.27 + 0.13 * Math.cos(b) * Math.cos(a), g * 0.12 + 0.085 * Math.cos(b) * Math.sin(a) * (1 + 0.1 * Math.cos(a * 8)), 0.02 + 0.08 * Math.sin(b)]);
    }, nu: 12, nv: 5 }), mat, [12, 5]));
  }
};
/** The forepart of an elephant. */
const tuskerHead = (out, T, s, mat) => {
  loft(out, T, [[0, 0.5, -0.1, 0.2, 0.3], [0, 0.55, 0.15, 0.24, 0.34], [0, 0.72, 0.35, 0.22, 0.27], [0, 0.72, 0.5, 0.13, 0.16], [0, 0.68, 0.56, 0, 0]], mat, { axis: "x", mesh: [14, 10] });
  const path = [[0.5, 0, 0.62], [0.58, 0, 0.4], [0.56, 0, 0.18], [0.64, 0, 0.08]];
  path.slice(1).forEach((p, i) => limb(out, T(path[i]), T(p), (0.09 - i * 0.018) * s, (0.075 - i * 0.018) * s, mat, [8, 4]));
  for (const g of [-1, 1]) {
    limb(out, T([0.18, g * 0.17, 0.4]), T([0.22, g * 0.17, 0]), 0.1 * s, 0.085 * s, mat, [9, 4]);
    out.push(tag(I.sphere({ center: T([0.28, g * 0.27, 0.68]), radius: 0.14 * s }), mat, [8, 6]));
    limb(out, T([0.5, g * 0.09, 0.5]), T([0.68, g * 0.1, 0.46]), 0.025 * s, 0.01 * s, K.ivory, [6, 3]);
  }
};
/** A dwarf bearing a load on his raised hands. */
const dwarf = (out, T, s, mat) => {
  loft(out, T, [[0, 0, 0.28, 0.12, 0.15], [0.05, 0, 0.42, 0.2, 0.2], [0, 0, 0.62, 0.14, 0.19], [0, 0, 0.72, 0.06, 0.07]], mat, { mesh: [12, 9] });
  ball(out, T([0.04, 0, 0.82]), 0.13 * s, mat, [12, 8]);
  for (const g of [-1, 1]) {
    limb(out, T([0.02, g * 0.1, 0.32]), T([0.08, g * 0.14, 0]), 0.085 * s, 0.07 * s, mat, [8, 4]);
    limb(out, T([0, g * 0.18, 0.62]), T([0.05, g * 0.3, 0.78]), 0.055 * s, 0.045 * s, mat, [7, 4]);
    limb(out, T([0.05, g * 0.3, 0.78]), T([0.03, g * 0.24, 1]), 0.045 * s, 0.04 * s, mat, [7, 4]);
  }
};
/** A whole small beast with a rider: a horse, or an elephant when `big`. Its length runs along x. */
const ridden = (out, T, s, mat, big) => {
  const k = big ? 1.35 : 1;
  loft(out, T, [[0, 0.5, -0.4, 0.02, 0.02], [0, 0.5, -0.34, 0.13 * k, 0.13 * k], [0, 0.48, 0, 0.12 * k, 0.14 * k], [0, 0.52, 0.28, 0.14 * k, 0.15 * k], [0, 0.56, 0.38, 0.06, 0.06]], mat, { axis: "x", mesh: [10, 9] });
  if (big) {
    ball(out, T([0.42, 0, 0.66]), 0.17 * s, mat, [10, 7]);
    limb(out, T([0.54, 0, 0.6]), T([0.6, 0, 0.12]), 0.07 * s, 0.035 * s, mat, [7, 4]);
  } else {
    limb(out, T([0.28, 0, 0.55]), T([0.44, 0, 0.86]), 0.11 * s, 0.07 * s, mat, [8, 4]);
    limb(out, T([0.42, 0, 0.88]), T([0.62, 0, 0.76]), 0.075 * s, 0.045 * s, mat, [8, 4]);
  }
  for (const a of [-0.28, 0.26]) for (const g of [-1, 1]) limb(out, T([a, g * 0.08, 0.45]), T([a + 0.04 * g, g * 0.08, 0]), 0.05 * k * s, 0.035 * k * s, mat, [6, 3]);
  const z = big ? 0.64 : 0.58;
  loft(out, T, [[0, 0, z, 0.08, 0.1], [0, 0, z + 0.2, 0.07, 0.11], [0, 0, z + 0.3, 0.04, 0.05]], mat, { mesh: [8, 6] });
  ball(out, T([0.01, 0, z + 0.37]), 0.075 * s, mat, [8, 6]);
  ball(out, T([0.01, 0, z + 0.44]), 0.07 * s, mat, [8, 5]);
};
/** The woman under the beam's end, swinging from a bough of a mango tree, a foot on its trunk. She leans toward +x. */
const yakshi = (out, T, s, mat) => {
  const bone = (a, b, ra, rb) => limb(out, T(a), T(b), ra * s, rb * s, mat, [9, 5]);
  loft(out, T, [[0.1, 0, 0.82, 0.05, 0.06], [0.14, 0, 0.94, 0.12, 0.11], [0.2, 0, 1.08, 0.075, 0.07], [0.25, 0, 1.24, 0.11, 0.1], [0.28, 0, 1.36, 0.05, 0.05]], mat, { mesh: [12, 10] });
  for (const g of [-1, 1]) ball(out, T([0.28, g * 0.06 - 0.07, 1.25]), 0.055 * s, mat, [8, 6]);
  ball(out, T([0.31, 0, 1.47]), 0.095 * s, mat, [12, 8]);
  ball(out, T([0.34, 0.05, 1.5]), 0.1 * s, mat, [10, 7]);
  bone([0.16, 0.05, 0.9], [0.16, 0.05, 0.45], 0.085, 0.06);
  bone([0.16, 0.05, 0.45], [0.1, 0.05, 0.02], 0.058, 0.04);
  bone([0.14, -0.05, 0.9], [0.3, -0.07, 0.56], 0.085, 0.06);
  bone([0.3, -0.07, 0.56], [0.02, -0.05, 0.3], 0.058, 0.04);
  bone([0.34, 0, 1.32], [0.6, 0, 1.5], 0.04, 0.035);
  bone([0.6, 0, 1.5], [0.66, 0, 1.78], 0.035, 0.03);
  bone([0.2, 0, 1.32], [-0.02, 0, 1.2], 0.04, 0.035);
  bone([-0.02, 0, 1.2], [-0.02, 0, 0.95], 0.035, 0.03);
  // The tree: a trunk against the pillar, a bough arching out over her and bunches of leaf.
  bone([-0.04, 0.04, 0], [0.0, 0.06, 1.2], 0.05, 0.045);
  bone([0.0, 0.06, 1.2], [0.2, 0.06, 1.72], 0.045, 0.035);
  bone([0.2, 0.06, 1.72], [0.8, 0.02, 1.82], 0.035, 0.03);
  for (const k of range(9)) {
    const c = [0.08 + 0.095 * k, 0.02 * (k % 3), 1.8 + 0.07 * Math.sin(k * 2.4)];
    out.push(tag(I.patch({ at: (u, v) => {
      const a = u * I.TAU;
      const b = (v - 0.5) * Math.PI;
      const r = 0.12 * (1 + 0.25 * Math.sin(a * 6) * Math.cos(b * 3));
      return T([c[0] + r * Math.cos(b) * Math.cos(a), c[1] + r * Math.cos(b) * Math.sin(a), c[2] + r * 0.8 * Math.sin(b)]);
    }, nu: 14, nv: 9 }), mat, [14, 9]));
  }
};

/**
 * A gateway, its foot at the place `F`: pillars carved on every face, beasts for capitals, three bowed beams with rolled ends, blocks and
 * posts between them, riders in the gaps, and the wheel between two tridents on top. `fine` leaves the far ones simpler.
 */
const PILLAR = 1.42;
const gateway = (out, F, capital, { fine = true, seed = 0 } = {}) => {
  const w = 0.7;
  const h = 4.25;
  const bow = (x) => 0.24 * (1 - (x / 2.9) ** 2);
  for (const g of [-1, 1]) {
    const x = g * PILLAR;
    const f = (k, c) => (s, z) => shaft(w, h, seed + k, k === 9)(s - c, z - 0.06);
    cut(out, F, x - w / 2, x + w / 2, -w / 2, w / 2, 0, h, sand, { front: f(g > 0 ? 1 : 2, x), back: f(3, -x), left: f(g > 0 ? 4 : 9, 0), right: f(g > 0 ? 9 : 4, 0) });
    cut(out, F, x - 0.4, x + 0.4, -0.4, 0.4, h, h + 0.09, sandPale);
    // The bell and slab the beasts stand on.
    turned(out, F.T([x, 0, h + 0.09]), [[0, 0.36, 1], [0.05, 0.42], [0.12, 0.4], [0.17, 0.43, 1], [0.171, 0, 1]], sandPale, [24, 8]);
    const z = h + 0.26;
    const H = 1.02;
    cut(out, F, x - 0.2, x + 0.2, -0.2, 0.2, z, z + H, sandDark);
    for (const k of range(4)) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      if (capital === "lions") lion(out, then(F, [x + 0.07 * Math.cos(a), 0.07 * Math.sin(a), z], a, 0.94), 0.94, beast);
      else if (capital === "elephants") tuskerHead(out, then(F, [x, 0, z], a, 1.05), 1.05, beast);
      else dwarf(out, then(F, [x + 0.2 * Math.cos(a), 0.2 * Math.sin(a), z], a, 1.0), 1.0, sand);
    }
    cut(out, F, x - 0.42, x + 0.42, -0.36, 0.36, z + H, z + H + 0.12, sandPale);
    if (capital !== "x") yakshi(out, then(F, [x + g * 0.42, 0, h - 0.42], g > 0 ? 0 : Math.PI, 1.0), 1.0, sand);
  }
  const H = 0.62;
  const GAP = 0.66;
  const base = h + 0.26 + 1.02 + 0.12 - bow(PILLAR);
  const themes = ["lotus", "ashoka", "stupas"];
  const END = 2.78;
  for (const k of range(3)) {
    const z0 = base + k * (H + GAP);
    const at = (x, t) => z0 + bow(x) + t;
    const d = 0.27;
    const art = beam(H, themes[(k + seed) % 3], seed + k);
    const n = 18;
    skin(out, (u, v) => F.T([mix(-END, END, u), -d, at(mix(-END, END, u), v * H)]), F.N([0, -1, 0]), carved(F, SIDES.front, (s, z) => art(s, z - at(s, 0))), [n, 1]);
    skin(out, (u, v) => F.T([mix(-END, END, u), d, at(mix(-END, END, u), v * H)]), F.N([0, 1, 0]), carved(F, SIDES.back, (s, z) => art(s, z - at(s, 0))), [n, 1]);
    skin(out, (u, v) => F.T([mix(-END, END, u), mix(-d, d, v), at(mix(-END, END, u), H)]), [0, 0, 1], sandPale, [n, 1]);
    skin(out, (u, v) => F.T([mix(-END, END, u), mix(-d, d, v), at(mix(-END, END, u), 0)]), [0, 0, -1], sandDark, [n, 1]);
    for (const g of [-1, 1]) {
      // The rolled end, its spiral on both faces.
      const r = 0.37;
      const c = [g * (END + 0.06), 0, at(END, H / 2 + 0.02)];
      for (const [y, side] of [[-d - 0.035, "front"], [d + 0.035, "back"]]) {
        const s = side === "front" ? 1 : -1;
        out.push(tag(I.face({ points: range(28).map((i) => F.T([c[0] + r * Math.cos((i / 28) * I.TAU), y, c[2] + r * Math.sin((i / 28) * I.TAU)])), outward: F.N(SIDES[side]), along: F.N([1, 0, 0]) }), carved(F, SIDES[side], (x, z) => spiral(x - s * c[0], z - c[2], r, g * s))));
      }
      out.push(tag(I.patch({ at: (u, v) => F.T([c[0] + r * Math.cos(u * I.TAU), mix(-d - 0.035, d + 0.035, v), c[2] + r * Math.sin(u * I.TAU)]), nu: 24, nv: 1, side: -1 }), sand, [24, 1]));
      // The block where the beam crosses the pillar: a pair of beasts back to back, with riders.
      const x = g * PILLAR;
      const zb = at(PILLAR, 0);
      const pair = (cx) => (s, z) => {
        const q = s - cx;
        const t = z - zb;
        if (Math.abs(q) > 0.31 || t < 0.04 || t > H - 0.04) return D;
        return Math.max((k + (g > 0 ? 1 : 0)) % 2 ? tusker(q, t - 0.06, 0.36) : steed(Math.abs(q) - 0.13, t - 0.06, 0.36), man(Math.abs(q) - 0.12, t - 0.3, 0.27));
      };
      cut(out, F, x - 0.35, x + 0.35, -d - 0.07, d + 0.07, zb - 0.01, zb + H + 0.02, sand, { front: pair(x), back: pair(-x) });
      // Over the pillar, between one beam and the next, a carved block, and on the beam's free end a rider or a lion.
      if (k < 2) {
        const zt = at(PILLAR, H);
        const pic = (cx) => (s, z) => {
          const q = s - cx;
          const t = z - zt - 0.02;
          return Math.abs(q) > 0.25 || t < 0 ? D : SCENES[(k + seed + (g > 0 ? 1 : 3)) % 4](q, t, 0.5, GAP - 0.05);
        };
        cut(out, F, x - 0.28, x + 0.28, -0.24, 0.24, zt, zt + GAP + 0.02, sand, { front: pic(x), back: pic(-x), left: (s, z) => vine(z - zt, s, 0.3), right: (s, z) => vine(z - zt, s, 0.3) });
        ridden(out, then(F, [g * 2.25, 0, at(2.25, H)], g > 0 ? 0 : Math.PI, 0.62), 0.62, sand, k === 0);
      }
    }
    // Posts across the gap, with riders between them.
    if (k < 2) {
      for (const x of [-0.56, 0, 0.56]) cut(out, F, x - 0.085, x + 0.085, -0.12, 0.12, at(x, H) - 0.02, at(x, H) + GAP + 0.02, sand, { front: (s, z) => Math.max(man(s - x, z - at(x, H) - 0.06, 0.42), Math.abs(s - x) > 0.07 ? D : 0) });
      if (fine) for (const [i, x] of [-0.84, -0.28, 0.28, 0.84].entries()) ridden(out, then(F, [x, -0.03, at(x, H)], i % 2 ? -Math.PI / 2 - 0.5 : -Math.PI / 2 + 0.5, 0.5), 0.5, sand, false);
    }
  }
  // The crown: the wheel on a lotus and four beasts, whisk-bearers beside it, and the trident of the three jewels over each pillar.
  const top = base + 2 * (H + GAP) + H;
  const zw = top + bow(0);
  cut(out, F, -0.36, 0.36, -0.2, 0.2, zw - 0.02, zw + 0.14, sandPale);
  for (const g of [-1, 1]) if (fine) lion(out, then(F, [g * 0.12, 0, zw + 0.14], g > 0 ? 0 : Math.PI, 0.4), 0.4, sand);
  turned(out, F.T([0, 0, zw + 0.14]), [[0, 0.16, 1], [0.26, 0.12], [0.44, 0.26], [0.5, 0.2, 1], [0.501, 0, 1]], sandPale, [18, 8]);
  const R = 0.62;
  const zc = zw + 0.62 + R;
  const ringAt = (r0, r1, y, n, mat) => out.push(tag(I.patch({ at: (u, v) => F.T([mix(r0, r1, v) * Math.cos(u * I.TAU), y, zc + mix(r0, r1, v) * Math.sin(u * I.TAU)]), side: y < 0 ? -1 : 1, nu: n, nv: 1 }), mat, [n, 1]));
  for (const y of [-0.085, 0.085]) ringAt(R * 0.78, R, y, 40, { ...sand, base: 0.66 });
  for (const [r, s] of [[R, -1], [R * 0.78, 1]]) out.push(tag(I.patch({ at: (u, v) => F.T([r * Math.cos(u * I.TAU), mix(-0.085, 0.085, v), zc + r * Math.sin(u * I.TAU)]), side: s, nu: 40, nv: 1 }), sandDark, [40, 1]));
  for (const k of range(16)) {
    const a = (k / 16) * I.TAU;
    limb(out, F.T([0.1 * Math.cos(a), 0, zc + 0.1 * Math.sin(a)]), F.T([R * 0.83 * Math.cos(a), 0, zc + R * 0.83 * Math.sin(a)]), 0.034, 0.03, sand, [6, 1]);
  }
  ball(out, F.T([0, 0, zc]), 0.13, sandPale, [12, 8]);
  for (const g of [-1, 1]) {
    const x = g * PILLAR;
    const z = top + bow(PILLAR);
    const s = 0.74;
    const P = (a, b, y = 0) => F.T([x + a * s, y, z + b * s]);
    cut(out, F, x - 0.3, x + 0.3, -0.2, 0.2, z - 0.02, z + 0.12, sandPale);
    turned(out, P(0, 0.14), [[0, 0.2, 1], [0.1, 0.13], [0.2, 0.22], [0.27, 0.12, 1]], sand, [14, 8]);
    // A disc, and over it the horns of the trident curling up round its middle point.
    for (const y of [-0.09, 0.09]) out.push(tag(I.face({ points: range(24).map((i) => P(0.31 * Math.cos((i / 24) * I.TAU), 0.82 + 0.31 * Math.sin((i / 24) * I.TAU), y)), outward: F.N([0, y, 0]), along: F.N([1, 0, 0]) }), carved(F, y < 0 ? SIDES.front : SIDES.back, (a, b) => {
      const q = Math.hypot(a - (y < 0 ? x : -x), b - z - 0.82 * s);
      const t = Math.atan2(b - z - 0.82 * s, a - (y < 0 ? x : -x));
      return q < 0.06 ? D : D * (0.5 + 0.5 * Math.cos(t * 10)) * (q < 0.19 ? 1 : 0);
    }, sandPale)));
    out.push(tag(I.patch({ at: (u, v) => P(0.31 * Math.cos(u * I.TAU), 0.82 + 0.31 * Math.sin(u * I.TAU), mix(-0.09, 0.09, v)), side: -1, nu: 24, nv: 1 }), sand, [24, 1]));
    for (const e of [-1, 1]) {
      const horn = [[0.1, 1.08], [0.34, 1.16], [0.46, 1.36], [0.36, 1.62], [0.42, 1.74]];
      horn.slice(1).forEach((p, i) => limb(out, P(e * horn[i][0], horn[i][1]), P(e * p[0], p[1]), (0.085 - i * 0.012) * s * 1.2, (0.075 - i * 0.014) * s * 1.2, sandPale, [9, 4]));
      limb(out, P(e * 0.3, 0.75), P(e * 0.56, 0.98), 0.05 * s, 0.015, sandPale, [8, 4]);
    }
    limb(out, P(0, 1.08), P(0, 1.56), 0.075 * s, 0.03 * s, sandPale, [9, 4]);
    if (fine) K.statue(out, ...F.T([g * 0.82, 0, top + bow(0.8)]), 1.05, 40 + g + seed, { yaw: F.turn - Math.PI / 2, mats: [sand, sandPale] });
  }
};

/**
 * A railing of the carpenters' kind in stone along a path of [x, y, z]: square uprights, crossbars of lens section let into them, a
 * rounded coping. `h` is its height, `bars` the rows, `step` the spacing of the uprights, `dots` medallions on them.
 */
const fence = (out, path, { h, bars = 3, step, post, deep, cope, dots = 0, mat = railing, ends = true }) => {
  const at = [0];
  for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const L = at[at.length - 1];
  const on = (s) => {
    let i = 1;
    while (i < path.length - 1 && at[i] < s) i++;
    const t = I.clamp01((s - at[i - 1]) / (at[i] - at[i - 1]));
    const d = I.unit([path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], 0]);
    return { p: path[i - 1].map((v, c) => mix(v, path[i][c], t)), d, slope: (path[i][2] - path[i - 1][2]) / (at[i] - at[i - 1]) };
  };
  // Mitred normals at the path's points, so runs meet at the corners.
  const side = path.map((p, i) => {
    const a = i ? I.unit([p[0] - path[i - 1][0], p[1] - path[i - 1][1], 0]) : null;
    const b = i < path.length - 1 ? I.unit([path[i + 1][0] - p[0], path[i + 1][1] - p[1], 0]) : null;
    const m = I.unit(I.add(a ?? b, b ?? a));
    const k = 1 / Math.max(0.5, I.dot(m, b ?? a));
    return [m[1] * k, -m[0] * k];
  });
  const N = path.length - 1;
  const strip = (profile, m) => {
    const n = profile.length - 1;
    const f = (u, v) => {
      const a = Math.max(0, Math.min(N - 1e-6, u * N));
      const i = Math.floor(a);
      const b = Math.max(0, Math.min(n - 1e-6, v * n));
      const j = Math.floor(b);
      const o = mix(profile[j][0], profile[j + 1][0], b - j);
      const z = mix(profile[j][1], profile[j + 1][1], b - j);
      const q = (k) => [path[k][0] + side[k][0] * o, path[k][1] + side[k][1] * o, path[k][2] + z];
      return q(i).map((v2, c) => mix(v2, q(i + 1)[c], a - i));
    };
    // The kit takes normals over a fixed step of u, too wide on a long path, so they are worked out here.
    const point = (u, v) => {
      const a = Math.min(N - 1e-6, Math.max(0, u * N));
      const i = Math.floor(a);
      const t = I.sub(f((i + 0.999) / N, v), f((i + 0.001) / N, v));
      const v0 = Math.max(0, v - 0.02);
      const v1 = Math.min(1, v + 0.02);
      return [f(u, v), I.unit(I.cross(I.sub(f(u, v1), f(u, v0)), t))];
    };
    out.push({ ...tag(I.patch({ at: f, nu: N, nv: n }), m, [N, n]), point, exact: true });
  };
  const body = h - cope;
  const lens = (z, r) => range(9).map((k) => {
    const a = (k / 8) * I.TAU + Math.PI;
    return [-deep * 0.42 * Math.cos(a), z + r * Math.sin(a)];
  });
  for (const k of range(bars)) strip(lens((body * (k + 0.5)) / bars, (body / bars) * 0.45), mat);
  strip([[-deep * 0.6, body], [-deep * 0.66, body + cope * 0.35], [-deep * 0.5, body + cope * 0.78], [0, h], [deep * 0.5, body + cope * 0.78], [deep * 0.66, body + cope * 0.35], [deep * 0.6, body], [-deep * 0.6, body]], mat);
  const n = Math.max(1, Math.round(L / step));
  for (const k of range(n + 1)) {
    if (!ends && (k === 0 || k === n)) continue;
    const { p, d, slope } = on((k / n) * L);
    const o = [d[1], -d[0], 0];
    const P = (a, b, z) => [p[0] + d[0] * a + o[0] * b, p[1] + d[1] * a + o[1] * b, p[2] + z + slope * a];
    const a = post / 2;
    const b = deep / 2;
    for (const [pts, out1] of [[[P(-a, b, 0), P(a, b, 0), P(a, b, body), P(-a, b, body)], o], [[P(-a, -b, 0), P(a, -b, 0), P(a, -b, body), P(-a, -b, body)], I.mul(o, -1)], [[P(a, -b, 0), P(a, b, 0), P(a, b, body), P(a, -b, body)], d], [[P(-a, -b, 0), P(-a, b, 0), P(-a, b, body), P(-a, -b, body)], I.mul(d, -1)]]) out.push(tag(I.face({ points: pts, outward: out1, along: [0, 0, 1] }), mat));
    if (dots) for (const q of [0.14, 0.5, 0.86]) turned(out, P(0, b, body * q), [[0, post * 0.42, 1], [0.02, post * 0.3], [0.035, 0, 1]].map((r) => r), sandPale, [8, 2]);
  }
};
const arc = (r, a0, a1, z0 = 0, z1 = z0, n = 24) => range(n + 1).map((k) => {
  const a = mix(a0, a1, k / n) * I.deg;
  return [r * Math.cos(a), r * Math.sin(a), mix(z0, z1, k / n)];
});

/** A surface of revolution about the stupa with masonry pressed into its normals. `profile` is [r, z] bottom to top. */
const round = (out, profile, a0, a1, mat, mesh, joints) => {
  const f = (u, v) => {
    const [r, z] = profile(v);
    const a = mix(a0, a1, u) * I.deg;
    return [r * Math.cos(a), r * Math.sin(a), z];
  };
  const base = I.patch({ at: f, nu: mesh[0], nv: mesh[1] });
  const point = (u, v) => {
    const a = mix(a0, a1, u) * I.deg;
    const [r, z] = profile(v);
    const [r0, z0] = profile(Math.max(0, v - 1e-3));
    const [r1, z1] = profile(Math.min(1, v + 1e-3));
    let t = I.unit([r1 - r0, z1 - z0, 0]);
    const s = a * 17.5;
    const [gs, gz] = joints(s, z);
    const n = [t[1], -t[0]];
    const e = [-Math.sin(a), Math.cos(a), 0];
    const N = [Math.cos(a) * n[0], Math.sin(a) * n[0], n[1]];
    const V = [Math.cos(a) * t[0], Math.sin(a) * t[0], t[1]];
    return [f(u, v), I.unit(I.sub(N, I.add(I.mul(e, gs), I.mul(V, gz))))];
  };
  out.push({ ...tag(base, mat, mesh), point, exact: true });
};
/** Slopes of coursed stone: each block a little proud or tilted, its joints sunk. */
const courses = (h, w, k) => (s, z) => {
  const row = Math.floor(z / h);
  const q = s / w + 0.5 * (row & 1) + 0.3 * M.hash(row, 1, 5);
  const c = Math.floor(q);
  const fz = z / h - row;
  const fs = q - c;
  return [k * (M.hash(c, row, 6) - 0.5) + (fs < 0.05 ? 0.5 * k : fs > 0.95 ? -0.5 * k : 0), k * (M.hash(c, row, 7) - 0.5) + (fz < 0.1 ? 1.6 * k : fz > 0.9 ? -1.6 * k : 0)];
};

// People. The reliefs show men in great knotted turbans and little else above the waist.
const layman = (out, x, y, yaw, seed, o = {}) => {
  K.person(out, x, y, yaw, seed, { laden: 0.3, ...o });
  const r = (k) => rnd(seed, k);
  if (r(2) > 0.55 || (r(3) < (o.laden ?? 0.3))) return;
  const T = K.placed([x, y, o.z ?? 0], yaw, 0.95 + 0.13 * r(1));
  const s = 0.95 + 0.13 * r(1);
  const m = K.CLOTHS[Math.floor(r(9) * 3)];
  loft(out, T, [[0.01, 0, 1.585, 0.112, 0.112], [0.005, 0, 1.64, 0.142, 0.14], [0, 0, 1.7, 0.12, 0.12], [0, 0, 1.745, 0, 0]], m, { mesh: [12, 6] });
  ball(out, T([0.1, 0.04, 1.73]), 0.062 * s, m, [8, 6]);
};
/** A monk: shaven, the robe over the left shoulder, the right arm bare. */
const monk = (out, x, y, yaw, seed, { z = 0 } = {}) => {
  const s = 0.95 + 0.1 * rnd(seed, 1);
  const T = K.placed([x, y, z], yaw, s);
  const g = 0.05 * (rnd(seed, 2) > 0.5 ? 1 : -1);
  for (const e of [-1, 1]) {
    limb(out, T([e * g, e * 0.08, 0.3]), T([e * g * 2, e * 0.08, 0.05]), 0.045 * s, 0.035 * s, K.skin, [7, 3]);
    limb(out, T([e * g * 2 - 0.03, e * 0.08, 0.03]), T([e * g * 2 + 0.15, e * 0.08, 0.03]), 0.035 * s, 0.03 * s, K.skin, [6, 3]);
  }
  loft(out, T, [[0, 0, 0.16, 0.17, 0.2], [0, 0, 0.4, 0.15, 0.185], [0, 0, 0.85, 0.15, 0.185], [0, 0, 1.1, 0.135, 0.175], [0.01, 0.01, 1.3, 0.13, 0.2], [0.01, 0.02, 1.4, 0.08, 0.13], [0.01, 0.01, 1.45, 0.05, 0.055]], robe, { mesh: [16, 14] });
  loft(out, T, [[0.1, -0.06, 0.35, 0.05, 0.05], [0.13, 0, 0.8, 0.05, 0.09], [0.1, 0.09, 1.2, 0.05, 0.09], [0.02, 0.13, 1.4, 0.06, 0.06]], robe, { mesh: [9, 9] });
  limb(out, T([0.01, 0, 1.38]), T([0.02, 0, 1.52]), 0.056 * s, 0.052 * s, K.skin, [9, 4]);
  ball(out, T([0.02, 0, 1.56]), 0.102 * s, K.skin, [12, 9]);
  const bowl = rnd(seed, 4) > 0.5;
  limb(out, T([0.01, -0.19, 1.34]), T([0.04, -0.25, 1.1]), 0.045 * s, 0.037 * s, K.skin, [7, 4]);
  limb(out, T([0.04, -0.25, 1.1]), T(bowl ? [0.26, -0.1, 1.06] : [0.22, -0.02, 1.22]), 0.036 * s, 0.028 * s, K.skin, [7, 4]);
  limb(out, T([0.02, 0.2, 1.34]), T([0.05, 0.25, 1.08]), 0.07 * s, 0.06 * s, robe, [8, 4]);
  limb(out, T([0.05, 0.25, 1.08]), T(bowl ? [0.26, 0.08, 1.06] : [0.22, 0.02, 1.22]), 0.055 * s, 0.035 * s, robe, [8, 4]);
  if (bowl) turned(out, T([0.3, 0, 1.0]), [[0, 0.05, 1], [0.06, 0.12], [0.13, 0.11, 1], [0.131, 0, 1]], K.clay, [12, 6]);
};

const HILL = (x, y) => Math.hypot(x * 0.95, y + 6) + 14 * (M.fbm(x / 40 + 3, y / 40 + 5, { octaves: 2, seed: 21 }) - 0.5);
const land = (x, y) => {
  const d = HILL(x, y);
  const far = Math.hypot(x, y);
  const a = Math.atan2(x, y) / I.deg;
  // A sandstone hill some ninety metres over the plain, and low flat-topped ridges across it.
  const ridge = I.smoothstep(2600, 3600, far) * (46 * I.smoothstep(0.4, 0.62, M.fbm(a / 7 + 20, 1.3, { octaves: 3, seed: 23 })) + 30);
  return -88 * I.smoothstep(52, 330, d) + ridge + (d > 52 ? 3 * (M.fbm(x / 40, y / 40, { octaves: 3, seed: 22 }) - 0.5) * I.smoothstep(52, 130, d) : 0);
};

export const scene = ({ res = 2 } = {}) => {
  const look = [Math.sin(YAW * I.deg), Math.cos(YAW * I.deg), 0];
  const cam = I.perspective({ eye: EYE, target: I.add(EYE, I.mul(look, 40)), scale: FOCAL / 40, offset: [WIDTH / 2, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0028, height: 8, floor: 0, haze: 0.00042, start: 34 });
  // Over the plain the mist stays up here: past 300 m only haze thickens. (Cells the kit's fog swallows whole are left as bare paper.)
  const air = { ...fog, through: (p, bank) => {
    const d = I.sub(p, EYE);
    const L = Math.hypot(...d);
    const k = Math.min(1, 300 / L);
    return fog.through([EYE[0] + d[0] * k, EYE[1] + d[1] * k, Math.max(EYE[2] + d[2] * k, 0)], bank) * Math.exp(-0.0002 * Math.max(0, L - 300));
  } };
  const solids = [];

  // The drum, and the dome springing from its walk, flattened on top.
  round(solids, (v) => [mix(DRUM + 0.12, DRUM, v), v * (BERM - 0.3)], -200, 20, masonry, [120, 1], courses(0.34, 0.9, 0.16));
  round(solids, (v) => [[DRUM, BERM - 0.3], [DRUM + 0.22, BERM - 0.26], [DRUM + 0.22, BERM - 0.02], [DRUM, BERM]].reduce((p, q, i, a) => (v * 3 >= i && i < 3 ? [mix(q[0], a[i + 1][0], v * 3 - i), mix(q[1], a[i + 1][1], v * 3 - i)] : p), [DRUM, BERM - 0.3]), -200, 20, masonry, [120, 3], () => [0, 0]);
  solids.push(tag(I.patch({ at: (u, v) => [mix(15.5, DRUM, v) * Math.cos(u * I.TAU), mix(15.5, DRUM, v) * Math.sin(u * I.TAU), BERM], nu: 96, nv: 1, side: -1 }), K.earth, [96, 1]));
  const DOME = 16.3;
  const domeAt = (v) => {
    const a = v * 1.268;
    return [DOME * Math.pow(Math.cos(a), 0.93), BERM + (TOP - BERM) * (Math.sin(a) / Math.sin(1.268))];
  };
  const wash = (s, z) => {
    // The coat follows the courses under it, and swells a little.
    const [a, b] = courses(0.46, 1.5, 0.05)(s, z);
    return [a + 0.14 * (M.fbm(s * 0.5 + 60, z * 0.6, { octaves: 3, seed: 31 }) - 0.5), b + 0.14 * (M.fbm(s * 0.5 + 90, z * 0.6, { octaves: 3, seed: 32 }) - 0.5)];
  };
  round(solids, domeAt, -220, 40, plaster, [130, 34], wash);
  const flat = domeAt(1)[0];
  solids.push(tag(I.patch({ at: (u, v) => [flat * v * Math.cos(u * I.TAU), flat * v * Math.sin(u * I.TAU), TOP], nu: 40, nv: 1, side: -1 }), plaster, [40, 1]));

  // The square railing on the summit, the stone chest inside it, and the mast with its three parasols.
  const q = 2.75;
  for (const t of [[[-q, -q], [q, -q]], [[q, -q], [q, q]], [[q, q], [-q, q]], [[-q, q], [-q, -q]]]) fence(solids, t.map(([x, y]) => [x, y, TOP]), { h: 2.2, bars: 3, step: 0.68, post: 0.27, deep: 0.24, cope: 0.42 });
  K.block(solids, -1.1, 1.1, -1.1, 1.1, TOP, TOP + 1.5, railing);
  turned(solids, [0, 0, TOP + 1.5], [[0, 0.17, 1], [5.4, 0.12, 1]], railing, [10, 1]);
  for (const [z, r] of [[3.1, 1.75], [4.5, 1.35], [5.8, 0.98]]) turned(solids, [0, 0, TOP + z], [[0, 0.14, 1], [0.02, r * 0.9, 1], [-0.1, r, 1], [0.04, r, 1], [0.17, r * 0.72], [0.28, r * 0.3], [0.32, 0.14, 1]], railing, [36, 10]);
  ball(solids, [0, 0, TOP + 7.0], 0.17, railing);

  // The walk round the drum and the double stair up to it from the south.
  const walk = { h: 1.15, bars: 2, step: 0.62, post: 0.22, deep: 0.17, cope: 0.24 };
  fence(solids, arc(DRUM - 0.05, -190, -95, BERM, BERM, 50), walk);
  fence(solids, arc(DRUM - 0.05, -85, 12, BERM, BERM, 50), walk);
  const OUT = DRUM + 1.9;
  const stairs = 26;
  const LAND = 5.5;
  const FOOT = 34;
  for (const g of [-1, 1]) {
    const A = (a) => -90 + g * a;
    for (const k of range(stairs)) {
      const z = (BERM * (k + 1)) / stairs;
      const a0 = A(mix(FOOT, LAND, k / stairs)) * I.deg;
      const a1 = A(mix(FOOT, LAND, (k + 1) / stairs)) * I.deg;
      const P = (r, a, h) => [r * Math.cos(a), r * Math.sin(a), h];
      solids.push(tag(I.face({ points: [P(DRUM, a0, z), P(OUT, a0, z), P(OUT, a1, z), P(DRUM, a1, z)], outward: [0, 0, 1], along: [1, 0, 0] }), masonry));
      solids.push(tag(I.face({ points: [P(DRUM, a0, z - BERM / stairs), P(OUT, a0, z - BERM / stairs), P(OUT, a0, z), P(DRUM, a0, z)], outward: [g * 1, 0, 0], along: [0, 0, 1] }), masonry));
    }
    solids.push((() => {
      const f = (u, v) => {
        const a = A(mix(FOOT, LAND, u)) * I.deg;
        return [OUT * Math.cos(a), OUT * Math.sin(a), v * BERM * u];
      };
      const p = tag(I.patch({ at: f, nu: 24, nv: 1 }), masonry, [24, 1]);
      const j = courses(0.34, 0.9, 0.16);
      return { ...p, exact: true, point: (u, v) => {
        const a = A(mix(FOOT, LAND, u)) * I.deg;
        const [s, z] = j(a * 17.5, v * BERM * u);
        const e = [-Math.sin(a), Math.cos(a), 0];
        return [f(u, v), I.unit([Math.cos(a) - e[0] * s, Math.sin(a) - e[1] * s, -z])];
      } };
    })());
    fence(solids, arc(OUT - 0.08, A(FOOT), A(LAND), 0, BERM, 18), { ...walk, dots: 1 });
  }
  round(solids, (v) => [OUT, v * BERM], -90 - LAND, -90 + LAND, masonry, [8, 1], courses(0.34, 0.9, 0.16));
  solids.push(tag(I.patch({ at: (u, v) => { const a = mix(-90 - LAND, -90 + LAND, u) * I.deg; const r = mix(DRUM, OUT, v); return [r * Math.cos(a), r * Math.sin(a), BERM]; }, nu: 8, nv: 1, side: -1 }), masonry, [8, 1]));
  fence(solids, arc(OUT - 0.08, -90 - LAND, -90 + LAND, BERM, BERM, 6), { ...walk, dots: 1 });

  // The great railing. At each gateway the ring breaks on the visitor's left, and a bent run ties the gateway to it, so that one
  // enters, meets the ring and turns left into the walk.
  const great = { h: 3.1, bars: 3, step: 0.98, post: 0.46, deep: 0.36, cope: 0.66 };
  const inner = { ...great, step: 1.0 };
  const gates = [[-90, "lions", true, 0], [180, "dwarfs", true, 1], [0, "elephants", false, 2], [90, "elephants", false, 1]];
  for (const [b, capital, fine, seed] of gates) {
    const F = frame([GATE * Math.cos(b * I.deg), GATE * Math.sin(b * I.deg), 0], (b + 90) * I.deg);
    gateway(solids, F, capital, { fine, seed });
    // Ring angles: clockwise of the bearing is the visitor's left.
    fence(solids, arc(RAIL, b - 80, b - 15.5, 0, 0, 34), great);
    fence(solids, arc(RAIL, b - 5.8, b + 10, 0, 0, 8), inner);
    const R = (a) => [RAIL * Math.cos(a * I.deg), RAIL * Math.sin(a * I.deg), 0];
    const c = PILLAR + 0.35;
    fence(solids, [F.T([c + 0.15, 0, 0]), F.T([c + 2.15, 0, 0]), R(b + 10)], inner);
    fence(solids, [R(b - 15.5), F.T([-c - 4.3, 0, 0]), F.T([-c - 0.15, 0, 0])], inner);
  }

  // Ashoka's pillar, on the right hand of one entering from the south.
  const px = 4.9;
  const py = -26.3;
  const shaftTop = 10.4;
  solids.push(tag(I.lathe({ base: [px, py, 0], profile: [[0, 0.48, 1], [shaftTop, 0.36, 1]] }), polished, [28, 1]));
  turned(solids, [px, py, shaftTop], [[0, 0.36, 1], [0.04, 0.4], [0.1, 0.37], [0.16, 0.5], [0.32, 0.55], [0.6, 0.47], [0.86, 0.36], [0.92, 0.42], [1.0, 0.41], [1.04, 0.36, 1]], polished, [30, 18]);
  // The bell's lotus petals, reeded down its sides.
  for (const k of range(18)) {
    const a = (k / 18) * I.TAU;
    const P = (r, z) => [px + r * Math.cos(a), py + r * Math.sin(a), shaftTop + z];
    limb(solids, P(0.5, 0.18), P(0.37, 0.86), 0.04, 0.025, polished, [6, 3]);
  }
  turned(solids, [px, py, shaftTop + 1.04], [[0, 0.5, 1], [0.05, 0.54], [0.1, 0.5, 1], [0.28, 0.5, 1], [0.32, 0.53], [0.36, 0.5, 1], [0.361, 0, 1]], polished, [30, 8]);
  for (const k of range(14)) {
    // Pairs of geese, pecking, round the slab.
    const a = (k / 14) * I.TAU;
    const P = (d, z) => [px + 0.52 * Math.cos(a + d), py + 0.52 * Math.sin(a + d), shaftTop + 1.04 + z];
    ball(solids, P(0, 0.18), 0.05, polished, [7, 5]);
    limb(solids, P(k % 2 ? 0.08 : -0.08, 0.2), P(k % 2 ? 0.14 : -0.14, 0.14), 0.02, 0.015, polished, [5, 3]);
  }
  const PF = frame([px, py, shaftTop + 1.4], 0);
  K.block(solids, px - 0.16, px + 0.16, py - 0.16, py + 0.16, shaftTop + 1.4, shaftTop + 2.2, polished);
  for (const k of range(4)) lion(solids, then(PF, [0.06 * Math.cos(k * Math.PI / 2 - 0.5), 0.06 * Math.sin(k * Math.PI / 2 - 0.5), 0], (k * Math.PI) / 2 - 0.5, 0.96), 0.96, polished);

  // People: monks and nuns walking round with the stupa on their right, families at the gate, offerings carried up the paved way.
  // On the drum they walk in the glare off the plaster, which the kit's light doesn't reckon: their normals lean toward the
  // afternoon sun to stand in for it, and their skin and robes are pale, or they print as black beads on the dome.
  const sunlit = new Map([[K.skin, { base: 0.3 }]]);
  const glare = (n) => I.unit(I.add(n, [-0.34, -0.3, 0.16]));
  for (const [who, deg, r, seed, cloth] of [[monk, -147, 17.5, 301, 0.04], [monk, -142.6, 17.3, 304, 0.2], [monk, -125.5, 17.5, 307, 0.04], [layman, -122.4, 17.3, 312, 0], [monk, -108, 17.5, 310, 0.14]]) {
    const a = deg * I.deg;
    const one = [];
    who(one, r * Math.cos(a), r * Math.sin(a), a - Math.PI / 2, seed, { z: BERM, laden: 0 });
    for (const h of one) solids.push({ ...h, ...(h.normal ? {} : { point: (u, v) => { const [p, n] = h.point(u, v); return [p, glare(n)]; } }), mat: h.mat === robe ? { ...robe, base: cloth } : sunlit.get(h.mat) ?? h.mat });
  }
  for (const [g, a] of [[-1, 12], [-1, 17], [-1, 18.5], [-1, 24], [1, 9], [1, 15]]) {
    const t = (-90 + g * a) * I.deg;
    layman(solids, 19.2 * Math.cos(t), 19.2 * Math.sin(t), t + (g < 0 ? Math.PI / 2 : -Math.PI / 2), 340 + a * 2, { z: BERM * I.clamp01((FOOT - a) / (FOOT - LAND)) });
  }
  const spots = [];
  const put = (who, x, y, yaw, seed) => {
    spots.push([x, y]);
    who(solids, x, y, yaw, seed);
  };
  for (const [x, y, yaw, s] of [[-0.5, -29.6, 1.5, 11], [0.6, -30.8, 1.7, 24], [0.4, -25.6, 1.6, 35]]) put(layman, x, y, yaw, s);
  for (const [x, y, yaw, s] of [[-6.3, -30.6, 0.6, 51], [-7.4, -31.2, 0.6, 52], [-7.0, -32.4, 0.65, 53], [-8.4, -32.2, 0.6, 54], [-8.5, -33.5, 0.65, 55]]) put(monk, x, y, yaw, s);
  for (const [x, y, yaw, s] of [[4.6, -31.8, 2.2, 61], [5.3, -32.7, 2.1, 62]]) put(monk, x, y, yaw, s);
  for (let k = 0; spots.length < 52 && k < 900; k++) {
    const x = mix(-30, 24, rnd(k, 401));
    const y = mix(-42, -27, rnd(k, 402));
    const away = Math.hypot(x, y);
    if (away < 28.5 || M.fbm(x / 6, y / 6, { octaves: 2, seed: 71 }) < 0.49) continue;
    if (cam.project([x, y, 0])[1] > HEIGHT - 8 || Math.hypot(x - px, y - py) < 1.4 || (Math.abs(x) < 2.6 && y > -32) || spots.some(([a, b]) => Math.hypot(a - x, b - y) < 0.85)) continue;
    put(rnd(k, 406) < 0.28 ? monk : layman, x, y, rnd(k, 403) < 0.62 ? Math.atan2(-27 - y, 0 - x) + (rnd(k, 404) - 0.5) * 0.7 : rnd(k, 405) * 6.28, 1000 + k);
  }

  // Trees on the brow of the hill.
  for (const [x, y, h, w, s] of [[-44, 10, 9, 4.6, 1], [-52, 20, 10, 5, 2], [-39, 30, 8.5, 4.4, 3], [48, 4, 10, 5.2, 4], [56, -6, 9, 4.8, 5], [43, 18, 9, 4.8, 6], [60, 14, 11, 5.6, 7], [-60, 4, 10, 5, 8]]) K.tree(solids, x, y, land(x, y), h, w, s * 19, { clear: 0.28 });

  // One more stands out of the picture on the left and lays its shade across the foreground.
  K.tree(solids, -27, -46.5, 0, 10, 5.5, 401, { clear: 0.3 });

  const casters = solids.slice();
  // Scrub down the slope and groves over the plain.
  for (let k = 0; k < 2600; k++) {
    const a = (YAW + mix(-32, 32, rnd(k, 501))) * I.deg;
    const d = 90 * Math.pow(3600 / 90, Math.pow(rnd(k, 502), 0.7));
    const x = EYE[0] + d * Math.sin(a);
    const y = EYE[1] + d * Math.cos(a);
    if (Math.hypot(x, y) < 56 || M.fbm(x / (40 + d * 0.16), y / (60 + d * 0.3), { octaves: 3, seed: 25 }) < 0.5) continue;
    if (d < 330) {
      if (rnd(k, 504) > 0.35) K.tree(solids, x, y, land(x, y), 4 + 4 * rnd(k, 503), 2.4 + 2 * rnd(k, 505), k + 900, { far: true, clear: 0.2 });
      continue;
    }
    const r = (1.2 + 2.2 * rnd(k, 503)) * (1 + d / 900);
    solids.push(tag(I.patch({ at: (u, v) => {
      const t = u * I.TAU;
      const b = mix(-0.2, 0.5, v) * Math.PI;
      const q = r * (0.75 + 0.5 * M.noise(u * 5 + k, v * 4 + 3, 26));
      return [x + q * (1 + d / 1500) * Math.cos(b) * Math.cos(t), y + q * Math.cos(b) * Math.sin(t), land(x, y) + r * 0.3 + q * 0.8 * Math.sin(b)];
    }, nu: 9, nv: 5 }), K.foliage, [9, 5]));
  }
  // The paved way to the gate, the walk inside the railing, and the bare hilltop falling away to the plain.
  solids.push(tag(I.patch({ at: (u, v) => [mix(-2.3, 2.3, u), mix(-80, -20, v), 0.035], nu: 2, nv: 12 }), { base: 0.2, tex: "paving" }, [4, 40]));
  solids.push(tag(I.patch({ at: (u, v) => { const r = mix(DRUM, RAIL - 0.1, v); return [r * Math.cos(u * I.TAU), r * Math.sin(u * I.TAU), 0.03]; }, side: -1, nu: 90, nv: 1 }), { base: 0.2, tex: "paving" }, [90, 1]));
  solids.push(tag(I.patch({ at: (u, v) => {
    const d = 8 * Math.pow(9000 / 8, v);
    const a = mix(-0.78, 0.78, u);
    const x = EYE[0] + d * (look[0] * Math.cos(a) + look[1] * Math.sin(a));
    const y = EYE[1] + d * (look[1] * Math.cos(a) - look[0] * Math.sin(a));
    return [x, y, land(x, y)];
  }, side: 1, nu: 100, nv: 180 }), { base: 0.3, tex: "earth" }, [100, 180]));
  return K.stage({
    solids, casters, cam, focal: FOCAL, res, fog: air,
    cloud: (d) => {
      const span = 1 / Math.max(0.06, d[2] + 0.06);
      return I.smoothstep(0.47, 0.8, M.fbm(d[0] * span * 0.7 + 8, d[1] * span * 0.7 + 4, { octaves: 5, seed: 37 }));
    },
  });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { light, altitude } = K.sunAt(hours, LATITUDE, DECLINATION);
  const low = I.smoothstep(18, 0, altitude);
  return K.lit(S, {
    light,
    sun: mix(1.06, 0.95, low) * I.smoothstep(-0.5, 5, altitude),
    ambient: mix(0.32, 0.25, low),
    lamp: 0,
    fog: mix(0.3, 0.36, low),
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * light[0] + d[1] * light[1]);
      return mix(0.2, mix(0.66, 0.74, low), I.smoothstep(-0.02, 0.42, d[2])) - 0.15 * cloud * I.smoothstep(0.02, 0.16, d[2]) - 0.1 * toward * low;
    },
  }, { size });
};

export const printed = K.printed;
