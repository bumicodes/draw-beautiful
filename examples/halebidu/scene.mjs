import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The Hoysaleswara temple at Halebidu about 1200, seen from the south-west on a winter afternoon. World units are metres:
// x east, y north, z up from the top of the platform. Two shrines lie side by side, north and south, each a star of
// sixteen points, joined to pillared halls on the east. The plan, the platform, the eight carved friezes, the row of
// gods above them, the double eaves and the little shrines in the stars' arms follow the temple as it stands. The towers
// do not stand: whether they fell or were never finished is disputed. They are drawn on the pattern of Somanathapura, four
// tiers and a dome, with the lower "nose" (sukanasi) of three tiers over the vestibule. The court wall is recorded as lost
// and its form here is a guess. Beyond it the land falls away to the lake on the north-east.

const { range, mix, rnd, tag, block, turned } = K;

export const WIDTH = 760;
export const HEIGHT = 456;
const LATITUDE = 13.21;
const DECLINATION = -16;
const EYE = [-41, -31, 3.6];
const LOOK = [3, -1.2];
const FOCAL = 815;
const HORIZON = 300;
const GROUND = -1.7;

// Soapstone is dark and takes fine carving. The friezes are relief, not line work: heights in metres the light rakes over.
const bump = (x, z, a, b) => Math.max(0, 1 - (x / a) ** 2 - (z / b) ** 2);
const cell = (s, w) => s - w * Math.round(s / w);
const elephants = (s, z) => {
  const x = cell(s, 0.62);
  return 0.085 * Math.sqrt(Math.max(bump(x, z - 0.17, 0.2, 0.1), bump(x - 0.22, z - 0.19, 0.09, 0.08), bump(x - 0.3, z - 0.09, 0.035, 0.1), bump(x + 0.12, z - 0.06, 0.045, 0.09), bump(x - 0.09, z - 0.06, 0.045, 0.09)));
};
const lions = (s, z) => {
  const x = cell(s, 0.46);
  return 0.08 * Math.sqrt(Math.max(bump(x, z - 0.14, 0.15, 0.065), bump(x - 0.14, z - 0.2, 0.075, 0.08), bump(x + 0.12, z - 0.06, 0.03, 0.09), bump(x - 0.1, z - 0.06, 0.03, 0.09), bump(x + 0.18, z - 0.2, 0.025, 0.09)));
};
const scroll = (s, z) => {
  const k = Math.round(s / 0.34);
  const r = Math.hypot(s - k * 0.34, z - 0.14 - (k & 1 ? 0.015 : -0.015));
  const a = Math.atan2(z - 0.14, s - k * 0.34);
  return 0.065 * Math.max(0, Math.sin(r * 46 + a * (k & 1 ? 1 : -1))) * (r < 0.17 ? 1 : 0.4);
};
const riders = (s, z) => {
  const x = cell(s, 0.52);
  return 0.08 * Math.sqrt(Math.max(bump(x, z - 0.13, 0.15, 0.055), bump(x - 0.16, z - 0.19, 0.05, 0.07), bump(x - 0.02, z - 0.22, 0.04, 0.08), bump(x + 0.1, z - 0.05, 0.022, 0.08), bump(x - 0.1, z - 0.05, 0.022, 0.08)));
};
const epic = (s, z) => {
  const k = Math.round(s / 0.2);
  const x = s - k * 0.2;
  const lean = 0.3 * (M.hash(k, 3, 7) - 0.5);
  return 0.08 * Math.sqrt(Math.max(bump(x - lean * z, z - 0.12, 0.05, 0.12), bump(x - lean * 0.24, z - 0.25, 0.034, 0.034), 0.7 * bump(x - 0.07, z - 0.15 - lean * 0.1, 0.05, 0.02)));
};
const geese = (s, z) => {
  const x = cell(s, 0.3);
  return 0.06 * Math.sqrt(Math.max(bump(x, z - 0.12, 0.1, 0.06), bump(x - 0.1, z - 0.19, 0.022, 0.07), bump(x + 0.11, z - 0.17, 0.05, 0.06)));
};
// The makara: a crocodile's body, an elephant's lifted snout and a tail that breaks into foliage.
const makaras = (s, z) => {
  const x = cell(s, 0.7);
  const r = Math.hypot(x + 0.2, z - 0.16);
  const tail = r < 0.14 ? 0.75 * Math.max(0, Math.sin(r * 52 - Math.atan2(z - 0.16, x + 0.2) * 1.0)) : 0;
  return 0.085 * Math.max(tail, Math.sqrt(Math.max(bump(x - 0.03, z - 0.12, 0.15, 0.07), bump(x - 0.17, z - 0.15, 0.08, 0.065), bump(x - 0.26, z - 0.18, 0.025, 0.06), bump(x - 0.23, z - 0.245, 0.05, 0.022), bump(x - 0.1, z - 0.04, 0.03, 0.05), bump(x + 0.06, z - 0.04, 0.03, 0.05))));
};
const FRIEZES = [elephants, lions, scroll, riders, scroll, epic, makaras, geese];
const BAND = 0.32;

const soap = { base: 0.46, tex: "stone" };
const soapPale = { base: 0.38, tex: "stone" };
const soapDark = { base: 0.6, tex: "stone" };
const hollow = { base: 0.78 };
const carved = (k) => ({ base: 0.35, relief: (s, z) => FRIEZES[k](s, z - k * BAND), depth: 0.075 });
const friezeMats = range(8).map(carved);
// Foliage canopies over the gods, the perforated stone screens, and the crowded little pilasters under the main eave.
const canopy = { base: 0.45, depth: 0.07, relief: (s, z) => 0.07 * Math.max(0, Math.sin(s * 23 + Math.sin(z * 17) * 1.4) * Math.sin(z * 26 + Math.cos(s * 12))) * I.smoothstep(3.55, 3.9, z) + 0.012 };
const jali = { base: 0.42, depth: 0.09, relief: (s, z) => (Math.abs(cell(s, 0.3)) < 0.075 && Math.abs(cell(z, 0.3)) < 0.075 ? 0 : 0.09) };
const turrets = { base: 0.38, depth: 0.1, relief: (s, z) => {
  const x = Math.abs(cell(s, 0.56));
  const t = z - 4.75;
  const w = t < 0.55 ? 0.09 : 0.2 * Math.max(0, 1 - (t - 0.55) / 0.62) + 0.03 * Math.sin(t * 40);
  return 0.1 * I.smoothstep(w + 0.03, w - 0.03, x);
} };
// A god under an arch on each panel of the little shrines' side walls, between pilasters.
const panel = (s, z, h) => {
  const x = cell(s, 0.8);
  const t = z / h;
  const figure = Math.max(bump(x, t - 0.28, 0.1, 0.26), bump(x, t - 0.52, 0.14, 0.12), bump(x, t - 0.72, 0.065, 0.1));
  const rim = Math.abs(Math.hypot(x / 0.27, Math.max(0, t - 0.55) / 0.36) - 1) < 0.13 ? 0.05 : 0;
  return Math.max(0.085 * Math.sqrt(figure), rim, Math.abs(x) > 0.33 ? 0.07 : 0.015);
};
const dentils = { base: 0.38, depth: 0.06, relief: (s) => 0.06 * Math.abs(Math.cos(s * 9)) };

// The star: four squares turned on one centre, their corners its sixteen points.
const NOTCH = Math.cos(Math.PI / 4) / Math.cos(0.1875 * Math.PI);
const STAR = range(33).map((k) => {
  const a = (k / 32) * I.TAU;
  const r = k % 2 ? NOTCH : 1;
  return [r * Math.cos(a), r * Math.sin(a)];
});
const starAt = (u) => {
  const k = Math.min(31.99999, Math.max(0, u * 32));
  const i = Math.floor(k);
  return [mix(STAR[i][0], STAR[i + 1][0], k - i), mix(STAR[i][1], STAR[i + 1][1], k - i)];
};

/** A moulding carried round a star: `profile` is [radius at the points, height], bottom to top. */
const ring = (out, c, profile, mat) => {
  const n = profile.length - 1;
  const at = (u, v) => {
    const k = Math.min(n - 1e-6, v * n);
    const i = Math.floor(k);
    const r = mix(profile[i][0], profile[i + 1][0], k - i);
    const p = starAt(u);
    return [c[0] + p[0] * r, c[1] + p[1] * r, mix(profile[i][1], profile[i + 1][1], k - i)];
  };
  out.push(Object.assign(tag(I.patch({ at, nu: 32, nv: n }), mat, [32, n]), { exact: true }));
};

/** The middle of each side of a star of radius r, and the bearing it faces. */
const sides = (c, r) => range(32).map((k) => {
  const a = STAR[k];
  const b = STAR[k + 1];
  return { x: c[0] + ((a[0] + b[0]) / 2) * r, y: c[1] + ((a[1] + b[1]) / 2) * r, yaw: Math.atan2(-(b[0] - a[0]), b[1] - a[1]) };
});

const WALL = 5.6;
const turn = (yaw) => [Math.cos(yaw), Math.sin(yaw)];

const aediculeRoof = (out, x, y, z, w, s) => {
  // A small stepped tower: eaves stacked and shrinking, under a ribbed dome and a finial.
  for (const k of range(4)) {
    const r = w * (1 - 0.2 * k);
    const z0 = z + k * 0.42 * s;
    block(out, x - r * 0.8, x + r * 0.8, y - r * 0.8, y + r * 0.8, z0, z0 + 0.24 * s, soap);
    block(out, x - r, x + r, y - r, y + r, z0 + 0.24 * s, z0 + 0.36 * s, soapPale);
    for (const a of [-1, 1]) for (const b of [-1, 1]) turned(out, [x + a * r * 0.84, y + b * r * 0.84, z0 + 0.36 * s], [[0, 0.13 * s, 1], [0.1 * s, 0.17 * s], [0.24 * s, 0, 1]], soapPale, [8, 5]);
  }
  turned(out, [x, y, z + 1.68 * s], [[0, 0.36 * w, 1], [0.12 * s, 0.5 * w], [0.34 * s, 0.4 * w], [0.5 * s, 0.14 * w], [0.6 * s, 0.2 * w], [0.95 * s, 0, 1]], soapPale, [16, 9]);
};

/** The little two-storeyed shrine that stands in an arm of the star, facing `yaw`. */
const aedicule = (out, c, r, yaw) => {
  const [dx, dy] = turn(yaw);
  const o = [c[0] + dx * (r + 0.35), c[1] + dy * (r + 0.35)];
  const w = 1.3;
  const slab = (f, l, z0, z1, mat) => block(out, o[0] - Math.abs(dx) * f - Math.abs(dy) * l, o[0] + Math.abs(dx) * f + Math.abs(dy) * l, o[1] - Math.abs(dy) * f - Math.abs(dx) * l, o[1] + Math.abs(dy) * f + Math.abs(dx) * l, z0, z1, mat);
  for (const k of range(5)) {
    slab(w + 0.3 - 0.04 * k, w + 0.3 - 0.04 * k, k * 0.32, k * 0.32 + 0.26, { ...friezeMats[k] });
    slab(w + 0.16, w + 0.16, k * 0.32 + 0.26, k * 0.32 + 0.32, hollow);
  }
  for (const [z, h, q] of [[1.6, 1.45, 1], [3.35, 0.85, 0.8]]) {
    slab(w * q, w * q, z, z + h, { ...soap, depth: 0.07, relief: (a, b) => panel(a, b - z, h) });
    const f = w * q + 0.02;
    const door = 0.42 * q;
    const at = (a, b) => [o[0] + dx * a - dy * b, o[1] + dy * a + dx * b];
    const quad = (l0, l1, z0, z1, mat, out1) => out.push(tag(I.face({ points: [[...at(out1, l0), z0], [...at(out1, l1), z0], [...at(out1, l1), z1], [...at(out1, l0), z1]], outward: [dx, dy, 0], along: [-dy, dx, 0] }), mat));
    quad(-door, door, z, z + h * 0.86, { base: 0.9 }, f);
    for (const g of [-1, 1]) {
      const [a, b] = at(w * q + 0.12, g * w * q * 0.72);
      K.limb(out, [a, b, z], [a, b, z + h], 0.13, 0.11, soapPale, [10, 4]);
    }
    slab(w * q + 0.42, w * q + 0.42, z + h, z + h + 0.12, soapPale);
    slab(w * q + 0.2, w * q + 0.2, z + h + 0.12, z + h + 0.3, soap);
  }
  aediculeRoof(out, o[0], o[1], 4.5, w * 0.86, 0.95);
};

/** One of the tower's little roofs: a square body, an eave, a lobed dome and a knob, in one skin turned to `yaw`. */
const KUTA = [[0.62, 0], [0.62, 0.26], [1.06, 0.28], [1.0, 0.36], [0.66, 0.44], [0.6, 0.5], [0.94, 0.54], [0.98, 0.62], [0.8, 0.76], [0.42, 0.86], [0.2, 0.88], [0.26, 0.93], [0.02, 1.06]];
const kuta = (out, x, y, z, w, h, yaw, mat) => {
  const n = KUTA.length - 1;
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const at = (u, v) => {
    const k = Math.min(n - 1e-6, v * n);
    const i = Math.floor(k);
    const a = u * I.TAU;
    const square = i < 5 ? 9 : 3.4;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const q = (mix(KUTA[i][0], KUTA[i + 1][0], k - i) * w) / Math.pow(Math.pow(Math.abs(c), square) + Math.pow(Math.abs(s), square), 1 / square);
    return [x + (c * cy - s * sy) * q, y + (c * sy + s * cy) * q, z + mix(KUTA[i][1], KUTA[i + 1][1], k - i) * h];
  };
  out.push(tag(I.patch({ at, nu: 16, nv: n }), mat, [16, n]));
};

/** One star shrine, its friezes, gods and eaves, and the tower over it. */
const shrine = (out, c, seed) => {
  const R = 5.5;
  for (const k of range(8)) {
    const r = R + 0.62 - 0.075 * k;
    const z = k * BAND;
    ring(out, c, [[r, z], [r, z + 0.26]], friezeMats[k]);
    ring(out, c, [[r, z + 0.26], [r - 0.2, z + 0.262], [r - 0.2, z + 0.318], [r - 0.075, z + BAND]], hollow);
  }
  ring(out, c, [[R + 0.16, 2.56], [R + 0.16, 2.72], [R, 2.74]], dentils);
  ring(out, c, [[R, 2.72], [R, 4.35]], canopy);
  sides(c, R).forEach(({ x, y, yaw }, k) => {
    const [dx, dy] = turn(yaw);
    K.statue(out, x + dx * 0.16, y + dy * 0.16, 2.74, 1.3, seed + k, { yaw, mats: [soapPale, { base: 0.31 }] });
    for (const g of [-1, 1]) K.statue(out, x + dx * 0.12 - dy * g * 0.4, y + dy * 0.12 + dx * g * 0.4, 2.74, 0.74, seed + k * 3 + g + 90, { yaw, mats: [soap, soapPale] });
  });
  // The lower eave, the turreted wall over it, and the main eave drooping out past the points.
  const eave = (z, over, drop, h) => {
    ring(out, c, [[R, z + 0.02], [R + over, z - drop]], hollow);
    ring(out, c, [[R + over, z - drop], [R + over + 0.03, z - drop + 0.13], [R + over * 0.5, z + h * 0.55], [R + 0.1, z + h]], soapPale);
  };
  eave(4.4, 0.8, 0.22, 0.3);
  ring(out, c, [[R - 0.05, 4.66], [R - 0.05, WALL + 0.3]], turrets);
  eave(WALL + 0.3, 1.15, 0.36, 0.42);
  ring(out, c, [[R + 0.3, WALL + 0.7], [R + 0.3, WALL + 1.0], [R - 0.4, WALL + 1.02]], dentils);

  // The tower: four deep tiers of the star, each a band of figures under a wavy double roof whose lobes are little shrines.
  let z = WALL + 1.0;
  const tiers = 4;
  const radius = (t) => mix(5.35, 2.35, Math.pow(t, 1.18));
  for (const k of range(tiers)) {
    const r = radius(k / tiers);
    const next = radius((k + 1) / tiers);
    const h = 1.9 - 0.16 * k;
    ring(out, c, [[r * 0.93, z], [r * 0.93, z + h * 0.3]], soapDark);
    sides(c, r * 0.93).forEach(({ x, y, yaw }, i) => K.statue(out, x + Math.cos(yaw) * 0.08, y + Math.sin(yaw) * 0.08, z, h * 0.28, seed + k * 50 + i + 700, { yaw, mats: [soapPale, soap] }));
    for (const [a, over, hh] of [[0.3, 0.3, 0.3], [0.62, 0.06, 0.26]]) {
      const e = r + over;
      ring(out, c, [[r * 0.9, z + h * (a + 0.02)], [e, z + h * a]], hollow);
      ring(out, c, [[e, z + h * a], [e + 0.03, z + h * (a + 0.05)], [e - 0.1, z + h * (a + 0.13)], [e - 0.16, z + h * (a + 0.15)], [e - 0.12, z + h * (a + 0.2)], [e - 0.42, z + h * (a + hh)]], a > 0.5 ? soapPale : soap);
    }
    ring(out, c, [[r - 0.36, z + h * 0.88], [next * 0.9, z + h + 0.02]], soapDark);
    const q = r * 0.15;
    for (const i of range(16)) {
      const [px, py] = STAR[i * 2];
      kuta(out, c[0] + px * (r - q * 0.8), c[1] + py * (r - q * 0.8), z + h * 0.42, q, h * 0.66, (i / 16) * I.TAU + Math.PI / 4, i % 2 ? soap : soapPale);
    }
    // A kirtimukha arch on each main face, one over the other up the tower, each with its figure.
    for (const yaw of [Math.PI, -Math.PI / 2, Math.PI / 2]) {
      const [dx, dy] = turn(yaw);
      const rad = r * 0.13;
      const arch = (m, f, mat) => out.push(tag(I.face({ points: range(17).map((i) => {
        const a = mix(-0.2, 1.2, i / 16) * Math.PI;
        const tip = 0.3 * Math.pow(Math.max(0, Math.sin(a)), 10);
        return [c[0] + dx * (r + f) - dy * rad * m * Math.cos(a), c[1] + dy * (r + f) + dx * rad * m * Math.cos(a), z + h * 0.52 + rad * m * (Math.sin(a) + tip)];
      }), outward: [dx, dy, 0], along: [-dy, dx, 0] }), mat));
      arch(1.0, 0.36, { ...soapPale, depth: 0.05, relief: (a, b) => 0.05 * Math.abs(Math.sin(a * 19) * Math.sin(b * 19)) });
      arch(0.62, 0.38, hollow);
      K.statue(out, c[0] + dx * (r + 0.42), c[1] + dy * (r + 0.42), z + h * 0.38, rad * 1.25, seed + k * 9 + 500, { yaw, mats: [soapPale, soap] });
    }
    z += h;
  }
  // The crown: a broad ribbed dome of stone on its neck, a lotus and a pot.
  ring(out, c, [[2.05, z - 0.1], [2.05, z + 0.22]], soapDark);
  ring(out, c, [[2.05, z + 0.22], [2.62, z + 0.16], [2.66, z + 0.3], [2.3, z + 0.42], [2.36, z + 0.52], [2.42, z + 0.72], [2.2, z + 1.1], [1.7, z + 1.45], [1.05, z + 1.68], [0.95, z + 1.74]], soap);
  ring(out, c, [[0.95, z + 1.7], [1.12, z + 1.72], [0.8, z + 1.92], [0.3, z + 2.1]], soapPale);
  turned(out, [c[0], c[1], z + 2.05], [[0, 0.3, 1], [0.1, 0.26], [0.3, 0.42], [0.5, 0.34], [0.6, 0.16], [0.7, 0.28], [0.8, 0.14], [0.95, 0.18], [1.3, 0, 1]], K.gold, [18, 12]);

  // The nose: the same tiers, one fewer, squared off and run out eastward over the vestibule, with an upright stone on its brow.
  let q = WALL + 1.0;
  for (const k of range(3)) {
    const h = 1.9 - 0.16 * k;
    const X = c[0] + 8.1 - 0.75 * k;
    const W = 3.0 - 0.55 * k;
    const slab = (g, a, b, mat) => block(out, c[0], X + g, c[1] - W - g, c[1] + W + g, q + h * a, q + h * b, mat);
    slab(-0.35, 0, 0.3, soapDark);
    for (const [a, g, mat] of [[0.3, 0.28, soap], [0.62, 0.04, soapPale]]) {
      slab(g, a, a + 0.07, mat);
      slab(g - 0.14, a + 0.07, a + 0.16, soap);
      slab(g - 0.2, a + 0.16, a + 0.28, mat);
    }
    slab(-0.5, 0.88, 1.02, soapDark);
    for (const g of [-1, 1]) for (const i of range(4)) kuta(out, X - 0.4 - i * 1.15, c[1] + g * (W - 0.35), q + h * 0.42, 0.55, h * 0.64, 0, i % 2 ? soap : soapPale);
    for (const g of [-1, 1]) for (const i of range(6)) K.statue(out, X - 0.6 - i * 0.7, c[1] + g * (W - 0.3), q, h * 0.28, seed + i + k * 8 + 900, { yaw: g * Math.PI * 0.5, mats: [soapPale, soap] });
    q += h;
  }
  out.push(tag(I.patch({ at: (u, v) => { const a = v * Math.PI; return [mix(c[0], c[0] + 6.3, u), c[1] + 1.5 * Math.cos(a), q - 0.1 + 0.9 * Math.sin(a)]; }, side: 1, nu: 4, nv: 12 }), soap, [8, 14]));
  block(out, c[0] + 5.6, c[0] + 6.0, c[1] - 0.45, c[1] + 0.45, q + 0.5, q + 1.75, soapPale);
  return z + 3.4;
};

/**
 * A run of the halls' walls, friezes below, pierced stone screens above between turned pillars, and the great eave. With
 * `gods` (a seed) the wall is solid and carries large figures under a double eave, as it does next to the shrines.
 */
const hall = (out, x0, x1, y0, y1, gods = 0) => {
  const runs = [[[x0, y1], [x0, y0], [-1, 0]], [[x0, y0], [x1, y0], [0, -1]], [[x1, y1], [x0, y1], [0, 1]]];
  block(out, x0, x1, y0, y1, 0, gods ? 6.2 : 5.3, soapDark);
  for (const [a, b, d] of runs) {
    const go = (profile, mat, grow = 0) => {
      const t = I.unit([b[0] - a[0], b[1] - a[1], 0]);
      K.sweep(out, [a[0] - t[0] * grow, a[1] - t[1] * grow, 0], [b[0] + t[0] * grow, b[1] + t[1] * grow, 0], d, profile, mat);
    };
    for (const k of range(8)) {
      const r = 0.62 - 0.07 * k;
      const z = k * BAND;
      go([[r, z], [r, z + 0.26]], friezeMats[k], r);
      go([[r, z + 0.26], [r - 0.18, z + 0.262], [r - 0.18, z + 0.318], [r - 0.07, z + BAND]], hollow, r - 0.1);
    }
    if (gods) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.round(L / 0.85);
      go([[0.2, 2.56], [0.2, 2.72], [0.02, 2.74]], dentils, 0.2);
      go([[0.02, 2.72], [0.02, 4.4]], canopy);
      const yaw = Math.atan2(d[1], d[0]);
      for (const k of range(n)) {
        const at = (f, o) => [mix(a[0], b[0], f) + d[0] * o, mix(a[1], b[1], f) + d[1] * o];
        const [gx, gy] = at((k + 0.5) / n, 0.18);
        K.statue(out, gx, gy, 2.74, 1.3, gods + k, { yaw, mats: [soapPale, { base: 0.31 }] });
        const [sx, sy] = at(k / n, 0.14);
        K.statue(out, sx, sy, 2.74, 0.74, gods + k + 60, { yaw, mats: [soap, soapPale] });
      }
      for (const [z, over, drop, h] of [[4.4, 0.8, 0.22, 0.3], [5.9, 1.15, 0.36, 0.42]]) {
        go([[0, z + 0.02], [over, z - drop]], hollow, over);
        go([[over, z - drop], [over + 0.03, z - drop + 0.13], [over * 0.5, z + h * 0.55], [0.1, z + h]], soapPale, over);
      }
      go([[-0.05, 4.66], [-0.05, 5.9]], turrets);
      go([[0.2, 6.3], [0.2, 6.6], [-0.4, 6.62]], dentils, 0.2);
      for (const k of range(n)) turned(out, [mix(a[0], b[0], (k + 0.5) / n), mix(a[1], b[1], (k + 0.5) / n), 6.6], [[0, 0.24, 1], [0.12, 0.3], [0.28, 0.14], [0.48, 0, 1]], soapPale, [9, 5]);
      continue;
    }
    go([[0.3, 2.56], [0.3, 2.95], [0.02, 3.0]], dentils, 0.3);
    go([[0.02, 2.95], [0.02, 4.7]], jali);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(L / 2.1));
    for (const k of range(n + 1)) {
      const x = mix(a[0], b[0], k / n) + d[0] * 0.12;
      const y = mix(a[1], b[1], k / n) + d[1] * 0.12;
      turned(out, [x, y, 2.95], [[0, 0.3, 1], [0.3, 0.3, 1], [0.4, 0.2], [0.62, 0.3], [0.8, 0.19], [1.1, 0.24], [1.22, 0.38], [1.34, 0.2], [1.5, 0.42, 1], [1.75, 0.46, 1]], soapPale, [12, 12]);
    }
    go([[0, 4.75], [1.35, 4.42]], hollow, 1.3);
    go([[1.35, 4.42], [1.4, 4.56], [0.8, 4.95], [0.2, 5.15]], soapPale, 1.35);
    go([[0.2, 5.12], [0.2, 5.65], [-0.3, 5.67]], turrets, 0.2);
    for (const k of range(Math.round(L / 0.95))) {
      const f = (k + 0.5) / Math.round(L / 0.95);
      turned(out, [mix(a[0], b[0], f) + d[0] * 0.05, mix(a[1], b[1], f) + d[1] * 0.05, 5.65], [[0, 0.24, 1], [0.12, 0.3], [0.28, 0.14], [0.48, 0, 1]], soapPale, [9, 5]);
    }
  }
  block(out, x0 + 0.2, x1, y0 + 0.2, y1 - 0.2, 5.3, gods ? 6.6 : 5.66, soap);
};

// The court's east wall (x) and the y of its south and north walls; beyond it the land falls some eleven metres to the lake.
const COURT = [46, -44, 48];
const land = (x, y) => {
  const out1 = Math.max(0, Math.max(x - COURT[0], y - COURT[2], COURT[1] - y));
  const d = Math.hypot(x, y);
  // A low rounded rise two kilometres off, north of east.
  const rise = 95 * Math.exp(-(((Math.atan2(x, y) / I.deg - 74) / 9) ** 2)) * I.smoothstep(1100, 2200, d);
  return GROUND - 11 * I.smoothstep(0, 230, out1) + 9 * I.smoothstep(500, 1600, d) + rise + (out1 > 0 ? 0.5 * (M.fbm(x / 30, y / 30, { octaves: 2, seed: 61 }) - 0.5) * I.smoothstep(0, 30, out1) : 0);
};
const NORTH = [0, 13];
const SOUTH = [0, -13];

export const scene = ({ res = 2 } = {}) => {
  const back = I.unit([EYE[0] - LOOK[0], EYE[1] - LOOK[1], 0]);
  const D = Math.hypot(EYE[0] - LOOK[0], EYE[1] - LOOK[1]);
  const cam = I.perspective({ eye: EYE, target: [EYE[0] - back[0] * D, EYE[1] - back[1] * D, EYE[2]], scale: FOCAL / D, offset: [WIDTH * 0.5, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.004, height: 5, floor: GROUND, haze: 0.0007, start: 26 });
  const solids = [];
  shrine(solids, NORTH, 100);
  shrine(solids, SOUTH, 300);
  for (const c of [NORTH, SOUTH]) {
    aedicule(solids, c, 5.5, Math.PI);
    hall(solids, 4.6, 12, c[1] - 4.2, c[1] + 4.2, 1200);
    hall(solids, 6.6, 10.6, c[1] - 5.1, c[1] + 5.1, 1300);
    hall(solids, 10, 24, c[1] - 8, c[1] + 8);
  }
  aedicule(solids, SOUTH, 5.5, -Math.PI / 2);
  aedicule(solids, NORTH, 5.5, -Math.PI / 2);
  hall(solids, 12.5, 20, -5.4, 5.4);

  // The platform follows the plan of the temple, stepped like the stars it carries.
  const step = [[0, GROUND], [0, GROUND + 0.34], [-0.16, GROUND + 0.36], [-0.16, GROUND + 0.62], [0.02, GROUND + 0.66], [0.02, GROUND + 0.96], [-0.2, GROUND + 0.98], [-0.2, GROUND + 1.28], [0.1, GROUND + 1.34], [0.1, -0.02], [0, 0]];
  for (const c of [NORTH, SOUTH]) {
    ring(solids, c, step.map(([d, z]) => [10 + d, z]), soap);
    solids.push(tag(I.face({ points: STAR.slice(0, 32).map(([x, y]) => [c[0] + x * 10, c[1] + y * 10, 0]), outward: [0, 0, 1], along: [1, 0, 0] }), { base: 0.17, tex: "paving" }));
  }
  const apron = (x0, x1, y0, y1) => {
    K.sweep(solids, [x0, y1, 0], [x0, y0, 0], [-1, 0], step, soap);
    K.sweep(solids, [x0, y0, 0], [x1, y0, 0], [0, -1], step, soap);
    block(solids, x0, x1, y0, y1, -0.4, 0.004, { base: 0.17, tex: "paving" });
  };
  apron(4, 34, -25, 25);
  apron(-4.2, 30, -8, 8);

  // The court: a temple elephant, and people come for the evening rite with flowers and water.
  const G = { z: GROUND };
  const put = (x, y, yaw, seed, o = {}) => K.person(solids, x, y, yaw, seed, { ...G, ...o });
  const herd = [];
  K.elephant(herd, 0, 0, 0);
  const yaw = -0.72;
  const ex = -20.6;
  const ey = -3.6;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const spin = ([x, y, z]) => [ex + x * c - y * s, ey + x * s + y * c, z + GROUND];
  const spinN = ([x, y, z]) => [x * c - y * s, x * s + y * c, z];
  for (const h of herd) {
    const { point, triangles, normal } = h;
    solids.push({ ...h, point: (u, v) => { const [p, n] = point(u, v); return [spin(p), spinN(n)]; }, triangles: () => triangles().map((t) => t.map(spin)), ...(normal ? { normal: spinN(normal) } : {}) });
  }
  put(-18.3, -8.2, -0.7, 21);
  put(-22.6, -6.2, -0.6, 23);
  for (const k of range(9)) put(-25.4 - (k % 3) * 1.2 - rnd(k, 9), 1.5 + Math.floor(k / 3) * 1.4 + rnd(k, 8) * 0.5, -0.8 + rnd(k, 7) * 0.3, 600 + k * 3);
  for (const k of range(4)) K.pennant(solids, [-25.2 + k * 1.3, 5.6 + k * 1.1, GROUND], 5.2, 1, 310 + k);
  const spots = [];
  for (let k = 0; spots.length < 56 && k < 900; k++) {
    const x = mix(-30, -10, rnd(k, 401));
    const y = mix(-26, 22, rnd(k, 402));
    if (M.fbm(x / 6, y / 6, { octaves: 2, seed: 71 }) < 0.47) continue;
    if (Math.hypot(x, Math.abs(y) - 13) < 11.4 || Math.hypot(x - ex, y - ey) < 4.2 || Math.hypot(x + 26.5, y - 3) < 3.6) continue;
    if (Math.hypot(x - EYE[0], y - EYE[1]) < 17 || spots.some(([a, b]) => Math.hypot(a - x, b - y) < 0.8)) continue;
    spots.push([x, y]);
    put(x, y, rnd(k, 403) < 0.6 ? (rnd(k, 404) - 0.5) * 1.4 : rnd(k, 405) * 6.28, 1000 + k);
  }
  // Pilgrims walking round the shrines on the platform, sunwise, the shrine always on their right.
  for (const [cx, cy] of [NORTH, SOUTH]) for (const k of range(13)) {
    const a = Math.PI * (0.62 + 0.085 * k) + 0.06 * rnd(k, cy);
    K.person(solids, cx + 8.3 * Math.cos(a) + rnd(k, 5) * 0.7, cy + 8.3 * Math.sin(a), a - Math.PI / 2 + (rnd(k, 6) - 0.5) * 0.6, 2000 + k * 3 + Math.round(cy), { z: 0 });
  }

  // A plain wall round the court, and trees and a few coconut palms beyond it.
  const wall = (a, b, d) => K.sweep(solids, a, b, d, [[0.35, GROUND], [0.35, GROUND + 0.4], [0, GROUND + 0.45], [0, GROUND + 2.5], [0.25, GROUND + 2.55], [0.25, GROUND + 2.75], [-0.25, GROUND + 3.05]], { base: 0.4, tex: "stone" });
  wall([COURT[0], COURT[2], 0], [COURT[0], COURT[1], 0], [-1, 0]);
  wall([-70, COURT[2], 0], [COURT[0], COURT[2], 0], [0, -1]);
  for (const [x, y, h, w, q] of [[56, 50, 14, 6.5, 1], [44, 62, 16, 7.5, 2], [66, 33, 15, 7, 3], [74, 8, 17, 8, 4], [62, -15, 13, 6, 5], [66, -34, 16, 7.5, 6], [22, 68, 13, 6, 8], [84, 24, 18, 8.5, 9], [2, 60, 11, 5.5, 11]]) K.tree(solids, x, y, land(x, y), h, w, q * 17, { clear: 0.28 });
  for (const [x, y, h] of [[50, 40, 13], [55, 37, 11.5], [56, -26, 12.5]]) {
    const one = [];
    K.palm(one, 0, 0, h, Math.round(x * 3 + y + 200));
    solids.push(...K.moved(one, [x, y, land(x, y)]));
  }

  const casters = solids.slice();
  // The court is paved; outside it are trodden earth and dry grass, running down to the lake and out to the horizon.
  const fan = (d0, d1, mat, mesh, at) => solids.push(tag(I.patch({ at: (u, v) => {
    const d = d0 * Math.pow(d1 / d0, v);
    const a = mix(-0.75, 0.75, u);
    const x = EYE[0] - d * (back[0] * Math.cos(a) - back[1] * Math.sin(a));
    const y = EYE[1] - d * (back[1] * Math.cos(a) + back[0] * Math.sin(a));
    return [x, y, at(x, y)];
  }, side: -1, nu: mesh[0], nv: mesh[1] }), mat, mesh));
  solids.push(tag(I.patch({ at: (u, v) => [mix(-72, COURT[0], u), mix(COURT[1], COURT[2], v), GROUND + 0.02], nu: 10, nv: 10 }), { base: 0.24, tex: "paving" }, [60, 60]));
  fan(30, 4200, { base: 0.42, tex: "earth" }, [90, 120], land);
  // The Dorasamudra lake, a thread of light low on the left.
  solids.push(tag(I.patch({ at: (u, v) => [mix(60, 190, u) + 60 * v, mix(250, 340, v), GROUND - 8.6], nu: 6, nv: 6 }), { base: 0.05 }, [10, 10]));
  return K.stage({
    solids, casters, cam, focal: FOCAL, res, fog,
    cloud: (d) => {
      const span = 1 / Math.max(0.06, d[2] + 0.06);
      return I.smoothstep(0.46, 0.8, M.fbm(d[0] * span * 0.8 + 3, d[1] * span * 0.8 + 9, { octaves: 5, seed: 35 }));
    },
  });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { light, altitude } = K.sunAt(hours, LATITUDE, DECLINATION);
  const low = I.smoothstep(16, 0, altitude);
  return K.lit(S, {
    light,
    sun: mix(1, 0.8, low) * I.smoothstep(-0.5, 4, altitude) * 1.15,
    ambient: mix(0.36, 0.27, low),
    lamp: 0,
    fog: mix(0.36, 0.4, low),
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * light[0] + d[1] * light[1]);
      return mix(0.16, mix(0.62, 0.72, low), I.smoothstep(0, 0.42, d[2])) - 0.16 * cloud * I.smoothstep(0.02, 0.16, d[2]) - 0.1 * toward * low;
    },
  }, { size });
};

export const printed = K.printed;
