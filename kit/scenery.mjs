import * as I from "./intaglio.mjs";
import * as M from "./mezzotint.mjs";

// Scenery for a mezzotint: the stock a big outdoor scene is built from (blocks, cornices, figures, a gopuram, people,
// elephants, palms, trees) and the light that falls on it (sun, sky, lamps, carved relief, still water). World units are
// metres, z up. Every builder pushes solids onto `out`, each tagged with its material and mesh. Import it as `K`.

export const range = (n) => Array.from({ length: n }, (_, i) => i);
export const mix = (a, b, t) => a + (b - a) * t;
export const rnd = (i, s = 0) => M.hash(i, 31, s);

/** The sun at a solar time in hours, at a latitude and declination: altitude and bearing in degrees, and its direction (x east, y north). */
export const sunAt = (hours, latitude, declination) => {
  const phi = latitude * I.deg;
  const dec = declination * I.deg;
  const ha = (hours - 12) * 15 * I.deg;
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha));
  const cosA = (Math.sin(dec) - Math.sin(alt) * Math.sin(phi)) / (Math.cos(alt) * Math.cos(phi));
  const az = Math.acos(Math.max(-1, Math.min(1, cosA)));
  const bearing = (ha > 0 ? I.TAU - az : az) / I.deg;
  return { altitude: alt / I.deg, bearing, light: I.sunDirection(bearing, alt / I.deg) };
};

// Materials: `base` is how dark the stuff itself is, `tex` its grit, `thin` cloth and leaves that glow from behind.
export const stucco = { base: 0.03, tex: "stucco" };
export const stuccoWarm = { base: 0.2, tex: "stucco" };
export const niche = { base: 0.6 };
export const gold = { base: 0.0, gloss: 0.6 };
export const granite = { base: 0.2, tex: "stone" };
export const graniteDark = { base: 0.36, tex: "stone" };
export const lime = { base: 0.08, tex: "stucco" };
export const gloom = { base: 0.74 };
export const earth = { base: 0.2, tex: "earth" };
export const rockMat = { base: 0.42, tex: "rock" };
export const farRock = { base: 0.6, tex: "rock" };
export const wood = { base: 0.52, tex: "wood" };
export const woodDark = { base: 0.7 };
export const skin = { base: 0.62 };
export const hide = { base: 0.56, tex: "hide" };
export const ivory = { base: 0.0 };
export const leaf = { base: 0.66, thin: 0.35 };
export const bark = { base: 0.5 };
export const foliage = { base: 0.62, tex: "leaf", thin: 0.12 };
export const flame = { base: 0.2, glow: 1.4 };
export const clothOf = (base, tex) => ({ base, tex, thin: 0.5 });
export const CLOTHS = [0.02, 0.06, 0.12, 0.3, 0.45, 0.58, 0.7].map((b) => clothOf(b, "cloth"));
export const striped = { base: 0.1, tex: "stripe", thin: 0.5 };
export const grain = { base: 0.08, tex: "grain" };
export const spice = { base: 0.5, tex: "grain" };
export const clay = { base: 0.48 };

// Building blocks. Every solid carries its material and the mesh it is rasterised with.

export const tag = (s, mat, mesh = [1, 1]) => Object.assign(s, { mat, mesh });

/** A block. */
export const block = (out, x0, x1, y0, y1, z0, z1, mat) => {
  if (y1 < y0) [y0, y1] = [y1, y0];
  if (x1 < x0) [x0, x1] = [x1, x0];
  const q = (points, outward, along) => out.push(tag(I.face({ points, outward, along }), mat));
  q([[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]], [1, 0, 0], [0, 1, 0]);
  q([[x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]], [-1, 0, 0], [0, 1, 0]);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [1, 0, 0]);
  q([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [0, 1, 0], [1, 0, 0]);
  q([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [1, 0, 0]);
  q([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [0, 0, -1], [1, 0, 0]);
};

/** A profile in (distance out, height) swept along a straight run: cornices, eaves, barrel vaults. */
export const sweep = (out, from, to, outDir, profile, mat) => {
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
export const kapota = (out, x, y0, y1, z, h, over, mat) => {
  const pts = range(7).map((i) => [over * Math.cos((i / 6) * Math.PI * 0.5), h * Math.sin((i / 6) * Math.PI * 0.5)]);
  sweep(out, [x, y0, z], [x, y1, z], [1, 0], pts, mat);
  out.push(tag(I.face({ points: [[x - 0.1, y0, z], [x + over, y0, z], [x + over, y1, z], [x - 0.1, y1, z]], outward: [0, 0, -1], along: [0, 1, 0] }), mat));
  block(out, x - 1, x + over * 0.6, y0, y0 + 0.02, z, z + h * 0.8, mat);
  block(out, x - 1, x + over * 0.6, y1 - 0.02, y1, z, z + h * 0.8, mat);
};

export const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** A body from rings [a, b, s, ra, rb] along an axis: s up (axis "z") or forward (axis "x"), smoothed between rings. */
export const loft = (out, T, rings, mat, { axis = "z", mesh = [14, 14] } = {}) => {
  const n = rings.length - 1;
  const at = (u, v) => {
    const k = Math.max(0, Math.min(n - 1e-6, v * n));
    const i = Math.floor(k);
    const r = range(5).map((c) => catmull(rings[Math.max(0, i - 1)][c], rings[i][c], rings[i + 1][c], rings[Math.min(n, i + 2)][c], k - i));
    const p = r[0] + Math.max(0, r[3]) * Math.cos(u * I.TAU);
    const q = r[1] + Math.max(0, r[4]) * Math.sin(u * I.TAU);
    return T(axis === "z" ? [p, q, r[2]] : [r[2], p, q]);
  };
  out.push(tag(I.patch({ at, nu: mesh[0], nv: mesh[1] }), mat, mesh));
};

export const placed = (pos, yaw, s = 1) => {
  const c = Math.cos(yaw) * s;
  const k = Math.sin(yaw) * s;
  return ([x, y, z]) => [pos[0] + x * c - y * k, pos[1] + x * k + y * c, pos[2] + z * s];
};

export const limb = (out, a, b, ra, rb, mat, mesh = [8, 5]) => {
  const d = I.sub(b, a);
  const L = Math.hypot(...d);
  // With few rings a rounded end would draw the whole length to a point, so a plain pole is an open tube.
  if (mesh[1] < 4) return out.push(tag(I.lathe({ base: a, axis: I.unit(d), profile: [[0, ra, 1], [L, rb, 1]] }), mat, mesh));
  out.push(tag(I.lathe({ base: a, axis: I.unit(d), profile: [[-ra * 0.6, 0, 1], [0, ra], [L * 0.5, (ra + rb) / 2], [L, rb], [L + rb * 0.6, 0, 1]] }), mat, mesh));
};

export const ball = (out, c, r, mat, mesh = [10, 7]) => out.push(tag(I.sphere({ center: c, radius: r }), mat, mesh));
export const turned = (out, base, profile, mat, mesh = [14, 10]) => out.push(tag(I.lathe({ base, profile }), mat, mesh));

/** A stucco figure against the wall: hips, waist, chest, head and crown, its arms raised or on its hip. */
export const statue = (out, x, y, z, h, seed, { yaw = 0, mats = [stucco, stuccoWarm] } = {}) => {
  const T = placed([x, y, z], yaw, h);
  const sway = (rnd(seed, 1) - 0.5) * 0.1;
  const m = mats[rnd(seed, 2) > 0.5 ? 1 : 0];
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
export const nasi = (out, x, y, z, rad) => {
  for (const [k, dx, mat] of [[1, 0, stucco], [0.66, 0.03, niche]]) {
    const pts = range(13).map((i) => {
      const t = mix(-0.2, 1.2, i / 12) * Math.PI;
      return [x + dx, y + rad * k * Math.cos(t), z + rad * k * (Math.sin(t) + 0.35 * Math.pow(Math.max(0, Math.sin(t)), 8))];
    });
    out.push(tag(I.face({ points: pts, outward: [1, 0, 0], along: [0, 1, 0] }), mat));
  }
};

/** A miniature shrine of the parapet: square and domed (kuta) at the corners, oblong and barrel-roofed (sala) between. */
export const mini = (out, x, y, half, z, h, depth, dome, seed) => {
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

export const pilaster = (out, x, y, z0, z1, w, mat) => {
  const h = z1 - z0;
  block(out, x - 0.1, x + w * 0.8, y - w * 0.62, y + w * 0.62, z0, z0 + h * 0.1, mat);
  block(out, x - 0.1, x + w * 0.6, y - w * 0.42, y + w * 0.42, z0 + h * 0.1, z0 + h * 0.8, mat);
  block(out, x - 0.1, x + w * 0.8, y - w * 0.6, y + w * 0.6, z0 + h * 0.8, z0 + h * 0.87, mat);
  block(out, x - 0.1, x + w, y - w, y + w, z0 + h * 0.91, z1, mat);
};

/**
 * A Dravidian gateway tower facing +x, its front at about x = cx + depth: a granite base with the gate through it, `storeys` of
 * stucco, each smaller than the last and peopled with figures, and a barrel-vaulted crown with gilt finials. `wide` and
 * `deep` are the half width and half depth at the foot and the top, `first` the lowest storey's height, `ratio` how each
 * one shrinks, `bend` under 1 how far the outline curves in. `crowd` adds a row of small figures on every cornice, `sides`
 * dresses the two narrow faces and the gable ends for a view from the corner, `finial` scales the pots along the ridge.
 */
export const gopuram = ({ storeys: STOREYS = 9, base: BASE_TOP = 9.6, cx: CX = -9.2, first = 5.2, ratio = 0.905, wide = [12.3, 4.9], deep = [8.5, 3.5], bend = 0.92, crowd = false, sides = false, finial = 1 } = {}) => {
  const out = [];
  const tiers = [];
  let z = BASE_TOP;
  let h = first;
  for (let i = 0; i < STOREYS; i++, z += h, h *= ratio) tiers.push({ z, h });
  const top = z;
  const taper = (zz) => Math.pow((zz - BASE_TOP) / (top - BASE_TOP), bend);
  const hw = (zz) => mix(wide[0], wide[1], taper(zz));
  const hd = (zz) => mix(deep[0], deep[1], taper(zz));
  const W = wide[0] / 12.3;

  // The granite base: moulded plinth, pilastered wall and a deep cornice, either side of the gate.
  const gate = 2.7;
  const gateTop = 7.7;
  const bays = [[-13, -9.6, 0.5], [-9.6, -7.6, 0], [-7.6, -5.2, 0.4], [-5.2, -3.9, 0], [3.9, 5.2, 0], [5.2, 7.6, 0.4], [7.6, 9.6, 0], [9.6, 13, 0.5]];
  for (const [a, b, p] of bays.map(([a, b, p]) => [Math.abs(a) > 4 ? a * W : a, Math.abs(b) > 4 ? b * W : b, p])) {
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
    block(out, CX, x, a, b, 8.2, 9, granite);
    block(out, CX, x + 0.35, a, b, 8.95, BASE_TOP, granite);
  }
  for (const s of [-1, 1]) {
    block(out, CX - 8, 0.7, s * gate, s * 3.9, 0, 8.6, granite);
    block(out, 0.7, 1.05, s * (gate + 0.1), s * (gate + 0.75), 0, 7.6, granite);
    for (const k of range(6)) block(out, 1.05, 1.18, s * (gate + 0.2), s * (gate + 0.65), 0.6 + k * 1.15, 1.45 + k * 1.15, k % 2 ? graniteDark : granite);
    block(out, CX - 8.3, -1.2, s * (gate - 0.02), s * 12.2 * W, 0, 8.6, gloom);
  }
  block(out, CX - 8, 0.95, -3.9, 3.9, gateTop, 8.6, granite);
  block(out, CX - 8, 0.4, -3.9, 3.9, gateTop - 0.05, gateTop + 0.1, gloom);
  kapota(out, 0.6, -4.2, 4.2, 8.5, 0.7, 1.2, granite);
  block(out, CX, 0.8, -3.9, 3.9, 9.1, BASE_TOP, granite);

  tiers.forEach(({ z, h }, i) => {
    const s = h / first;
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
    if (crowd) for (const k of range(17)) statue(out, x + 0.62 * s, mix(-w, w, (k + 0.5) / 17), zc + 0.02 * h, 0.2 * h, i * 90 + k + 2000);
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
    // The narrow faces, east and west: the same little shrines, built facing +x and turned into place.
    if (sides) for (const g of [-1, 1]) {
      const face = [];
      const D = hd(z);
      block(face, -1, 0.5 * s, -D, D, 0, 0.07 * h, stucco);
      for (const [y, half, p, dome] of [[-0.82, 0.17, 0.42, true], [0.82, 0.17, 0.42, true], [0, 0.26, 0.8, false], [-0.42, 0.11, 0.3, false], [0.42, 0.11, 0.3, false]].map(([y, q, p, o]) => [y * D, q * D, p * s, o])) {
        block(face, -1, p, y - half, y + half, 0, 0.6 * h, stucco);
        kapota(face, p, y - half - 0.12 * s, y + half + 0.12 * s, 0.6 * h, 0.12 * h, 0.55 * s, stucco);
        for (const e of [-0.84, 0.84]) pilaster(face, p, y + e * half, 0.07 * h, 0.6 * h, 0.15 * s, stucco);
        block(face, p, p + 0.03, y - 0.55 * half, y + 0.55 * half, 0.08 * h, 0.53 * h, niche);
        statue(face, p + 0.16 * s, y, 0.08 * h, 0.43 * h, i * 40 + Math.round(y * 3) + 700 + g);
        mini(face, p - 0.25 * s, y, half * 0.95, 0.72 * h, h * 0.4, 0.5 * s, dome, i * 10 + 3);
      }
      out.push(...moved(face, [CX, g * w, z], g * Math.PI * 0.5));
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
  // The gable ends of the vault: a great horseshoe with a figure seated in it, under a horned face.
  if (sides) for (const g of [-1, 1]) {
    const y = g * w * 1.0;
    for (const [k, dy, mat] of [[1.06, 0.25, stucco], [0.84, 0.32, niche], [0.72, 0.4, stuccoWarm], [0.5, 0.46, gloom]]) {
      const half = range(17).map((i) => vault[i]).map(([a, b]) => [a * k, 1.2 + (b - 1.2) * k + (k > 1 ? 0.5 * Math.pow(b / vault[16][1], 4) : 0)]);
      const pts = [...half, ...half.slice(0, 16).reverse().map(([a, b]) => [-a, b])];
      out.push(tag(I.face({ points: pts.map(([a, b]) => [CX + a, y + g * dy, zv + b]), outward: [0, g, 0], along: [1, 0, 0] }), mat));
    }
    statue(out, CX, y + g * 0.6, zv + 0.9, 1.7, 88 + g, { yaw: g * Math.PI * 0.5 });
    block(out, CX - d * 0.9, CX + d * 0.9, Math.min(y, y - g), Math.max(y, y - g), top, zv + 1.2, stuccoWarm);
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
  for (const k of range(7)) turned(out, [CX, mix(-w * 0.76, w * 0.76, k / 6), ridge - 0.1], [[0, 0.28, 1], [0.2, 0.2], [0.65, 0.46], [1.0, 0.34], [1.2, 0.12], [1.35, 0.2], [1.5, 0.1], [2.2, 0, 1]].map(([a, b, c]) => [a * finial, b * finial, c]), gold, [12, 12]);
  return out;
};

/** A granite pillar: cubes and octagonal shafts in turn, and a bracket capital. */
export const pillar = (out, x, y, z0, z1, w, mat, plain) => {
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
export const eave = (out, g, y, x0, x1, z, over, drop, mat) => {
  const pts = range(9).map((i) => {
    const t = i / 8;
    return [over * (1 - t), -drop + drop * (0.25 * t + 0.75 * t * t)];
  });
  sweep(out, [x0, y, z], [x1, y, z], [0, -g], pts, mat);
  const yo = y - g * over;
  block(out, x0, x1, yo, yo + g * 0.12, z - drop - 0.12, z - drop, mat);
  out.push(tag(I.face({ points: [[x0, yo, z - drop - 0.1], [x1, yo, z - drop - 0.1], [x1, y, z - 0.2], [x0, y, z - 0.2]], outward: [0, 0, -1], along: [1, 0, 0] }), mat));
};

// People and beasts

/**
 * A person about 1.65 m tall, dressed as the south dressed before tailoring: a cloth wrapped from the waist, to the ankle or
 * tucked to the knee, a bare chest with perhaps a cloth over the shoulder; a woman's drawn up over the breast. Hair is
 * knotted; a turban is rare. `carry` is what some have on their heads: "offering" (flowers, a water pot), "goods", or "".
 */
export const person = (out, x, y, yaw, seed, { near = true, pull = false, z = 0, carry = "offering", laden = 0.2 } = {}) => {
  const r = (k) => rnd(seed, k);
  const T = placed([x, y, z], yaw, 0.95 + 0.13 * r(1));
  const woman = !pull && r(2) > 0.55;
  const load = !pull && carry && r(3) < laden;
  const lean = pull ? 0.22 : 0.02;
  const cloth = CLOTHS[Math.floor(r(4) * 7)];
  const wrap = woman ? CLOTHS[Math.floor(r(5) * 7)] : CLOTHS[Math.floor(r(5) * 4)];
  const mesh = near ? [16, 14] : [8, 8];
  const thinMesh = near ? [8, 5] : [5, 3];
  const step = 0.1 + 0.07 * r(6);
  const long = !pull && r(10) > 0.4;
  for (const s of [-1, 1]) {
    limb(out, T([s * step * 0.6, s * 0.08, 0.5]), T([s * step * 1.4, s * 0.08, 0.06]), 0.055, 0.04, skin, thinMesh);
    limb(out, T([s * step * 1.4 - 0.03, s * 0.08, 0.035]), T([s * step * 1.4 + 0.15, s * 0.08, 0.03]), 0.035, 0.03, skin, thinMesh);
  }
  if (woman || long) loft(out, T, [[0, 0, 0.1, 0.1 + step * 0.75, 0.17], [0, 0, 0.35, 0.13 + step * 0.3, 0.165], [0, 0, 0.78, 0.14, 0.18], [0, 0, 1.0, 0.105, 0.14]], wrap, { mesh });
  else loft(out, T, [[0, 0, 0.44, 0.12 + step * 0.5, 0.175], [0, 0, 0.6, 0.13 + step * 0.3, 0.18], [0, 0, 0.84, 0.135, 0.17], [0, 0, 1.0, 0.105, 0.14]], wrap, { mesh });
  // The roll of the cloth at the waist and its pleats hanging in front.
  loft(out, T, [[0, 0, 0.93, 0.11, 0.145], [0, 0, 0.97, 0.125, 0.16], [0, 0, 1.01, 0.1, 0.14]], wrap, { mesh: [mesh[0], 4] });
  if (near) loft(out, T, [[0.1, 0, woman || long ? 0.16 : 0.5, 0.04, 0.05], [0.125, 0, 0.75, 0.03, 0.04], [0.1, 0, 0.97, 0.03, 0.04]], wrap, { mesh: [6, 5] });
  loft(out, T, [[0, 0, 0.97, 0.1, 0.14], [lean * 0.5, 0, 1.12, 0.095, woman ? 0.125 : 0.135], [lean, 0, 1.31, 0.12, woman ? 0.165 : 0.195], [lean, 0, 1.41, 0.065, 0.11], [lean, 0, 1.47, 0.045, 0.05]], skin, { mesh });
  const drape = (w) => loft(out, T, [[lean + 0.02, w * 0.14, 1.43, 0.05, 0.05], [lean - 0.12, w * 0.07, 1.28, 0.03, 0.07], [-0.12, -w * 0.05, 1.08, 0.03, 0.07], [-0.11, -w * 0.1, 0.78, 0.03, 0.07]], woman ? wrap : cloth, { mesh: near ? [8, 8] : [6, 5] });
  if (woman) {
    loft(out, T, [[0, 0, 0.98, 0.11, 0.145], [lean * 0.5, 0, 1.12, 0.108, 0.138], [lean + 0.012, 0, 1.28, 0.13, 0.172], [lean + 0.005, 0, 1.36, 0.11, 0.15]], wrap, { mesh });
    drape(1);
  } else if (r(7) > 0.55) drape(-1);
  const hx = lean * 1.2;
  ball(out, T([hx, 0, 1.56]), 0.1, skin, near ? [12, 9] : [7, 5]);
  const turban = !woman && r(8) > 0.93;
  if (turban) loft(out, T, [[hx, 0, 1.58, 0.1, 0.1], [hx, 0, 1.63, 0.13, 0.13], [hx, 0, 1.69, 0.11, 0.11], [hx, 0, 1.73, 0, 0]], CLOTHS[Math.floor(r(9) * 3)], { mesh: near ? [12, 6] : [7, 4] });
  else {
    loft(out, T, [[hx - 0.02, 0, 1.53, 0.095, 0.1], [hx - 0.012, 0, 1.61, 0.102, 0.102], [hx - 0.01, 0, 1.665, 0.05, 0.05], [hx - 0.01, 0, 1.675, 0, 0]], gloom, { mesh: near ? [10, 5] : [7, 4] });
    ball(out, T(woman ? [hx - 0.11, 0, 1.55] : [hx - 0.07 - 0.04 * r(11), 0, 1.66]), woman ? 0.062 : 0.045, gloom, [7, 5]);
  }
  for (const s of [-1, 1]) {
    const sh = T([lean, s * (woman ? 0.165 : 0.19), 1.36]);
    const up = load && s > 0;
    const el = T(pull ? [0.22, s * 0.2, 1.12] : up ? [0.08, s * 0.3, 1.5] : [-s * step * 0.5, s * 0.24, 1.1]);
    const ha = T(pull ? [0.48, s * 0.1, 1.08] : up ? [0.04, s * 0.17, 1.76] : [0.06 - s * step * 0.6, s * 0.23, 0.86]);
    limb(out, sh, el, 0.046, 0.036, skin, thinMesh);
    limb(out, el, ha, 0.035, 0.028, skin, thinMesh);
  }
  if (!load) return;
  const top = turban ? 1.72 : 1.67;
  if (carry === "goods" && !woman) loft(out, T, [[hx, 0, top, 0.14, 0.2], [hx, 0, top + 0.1, 0.22, 0.34], [hx, 0, top + 0.26, 0.2, 0.32], [hx, 0, top + 0.36, 0.06, 0.12]], { base: 0.24, tex: "cloth" }, { mesh: [12, 7] });
  else if (woman && r(12) > 0.4) turned(out, T([hx, 0, top]), [[0, 0.09, 1], [0.1, 0.17], [0.21, 0.165], [0.29, 0.08], [0.34, 0.11, 1]], clay, [12, 8]);
  else {
    turned(out, T([hx, 0, top]), [[0, 0.14, 1], [0.05, 0.22, 1], [0.052, 0, 1]], bark, [14, 4]);
    for (const k of range(7)) ball(out, T([hx + (k ? 0.12 * Math.cos(k * 1.05) : 0), k ? 0.12 * Math.sin(k * 1.05) : 0, top + 0.08]), 0.065, CLOTHS[k % 3], [6, 4]);
  }
};

/** A temple elephant under a saddlecloth, hung with bead ropes and bells, the mahout on its neck and a rider under a parasol. */
export const elephant = (out, x, y, yaw) => {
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
  // The cloth over its back, ropes of beads round its body and neck, bells at its sides, a small plate on its brow.
  const back = (x, a, k = 1) => [x, 0.94 * Math.cos(a) * k, 1.9 + 0.96 * Math.sin(a) * k];
  out.push(tag(I.patch({ at: (u, v) => {
    const a = mix(0.06, 0.94, u) * Math.PI;
    return T(back(mix(-0.95, 0.5, v), a, 1.02));
  }, nu: 24, nv: 6 }), { base: 0.3, tex: "cloth" }, [34, 8]));
  for (const v of [0.04, 0.96]) out.push(tag(I.patch({ at: (u, w) => T(back(mix(-0.95, 0.5, v + (w - 0.5) * 0.07), mix(0.06, 0.94, u) * Math.PI, 1.035)), nu: 24, nv: 1 }), gold, [34, 1]));
  for (const bx of [-1.02, 0.58]) for (const k of range(26)) ball(out, T(back(bx, mix(-0.28, 1.28, k / 25) * Math.PI, 1.05)), 0.062, k % 2 ? gold : ivory, [6, 4]);
  for (const k of range(17)) {
    const a = mix(-0.4, 1.4, k / 16) * Math.PI;
    ball(out, T([1.32, 0.72 * Math.cos(a), 2.2 + 0.72 * Math.sin(a)]), 0.06, ivory, [6, 4]);
  }
  for (const s of [-1, 1]) {
    limb(out, T([0.58, s * 0.96, 1.6]), T([0.58, s * 0.98, 1.2]), 0.02, 0.02, bark, [4, 1]);
    turned(out, T([0.58, s * 0.98, 0.98]), [[0, 0.11, 1], [0.1, 0.08], [0.22, 0, 1]], gold, [10, 5]);
  }
  loft(out, T, [[0, 2.5, 1.75, 0.26, 0.2], [0, 2.46, 2.08, 0.16, 0.16], [0, 2.28, 2.27, 0.07, 0.1], [0, 2.15, 2.32, 0, 0]], { base: 0.12, tex: "brocade" }, { axis: "x", mesh: [14, 8] });
  // Riders sit: what shows above the elephant's back is the body from the waist up.
  const rider = (ax, seed) => {
    const p = T([ax, 0, 0]);
    person(out, p[0], p[1], yaw, seed, { z: p[2] + 2.02 * 1.08, carry: "" });
  };
  rider(-0.15, 5);
  rider(-0.75, 48);
  rider(1.15, 12);
  const pole = [-0.62, 0.28];
  limb(out, T([pole[0], pole[1], 2.9]), T([pole[0] + 0.1, pole[1] - 0.1, 4.55]), 0.03, 0.03, bark, [6, 1]);
  const cap = T([pole[0] + 0.1, pole[1] - 0.1, 4.3]);
  turned(out, cap, [[-0.16, 1.0, 1], [0, 0.99, 1], [0.17, 0.72], [0.28, 0.36], [0.33, 0.05], [0.5, 0, 1]], { base: 0.34, tex: "cloth", thin: 0.3 }, [26, 9]);
  for (const k of range(20)) ball(out, I.add(cap, [1.0 * Math.cos(k * 0.314), 1.0 * Math.sin(k * 0.314), -0.2]), 0.035, gold, [5, 3]);
};

/** Solids moved as one: turned by `yaw` about the origin, then set at `pos`. */
export const moved = (solids, pos, yaw = 0) => {
  const T = placed(pos, yaw);
  const N = placed([0, 0, 0], yaw);
  return solids.map((h) => ({ ...h, ...(h.point ? { point: (u, v) => { const [p, n] = h.point(u, v); return [T(p), N(n)]; } } : {}), triangles: () => h.triangles().map((t) => t.map(T)), ...(h.normal ? { normal: N(h.normal) } : {}) }));
};

/** A pole with a swallow-tailed banner streaming from it. */
export const pennant = (out, [x, y, z], h, g, seed) => {
  limb(out, [x, y, z], [x, y, z + h], 0.06, 0.04, bark, [6, 2]);
  turned(out, [x, y, z + h], [[0, 0.07, 1], [0.12, 0.13], [0.35, 0, 1]], gold, [8, 5]);
  const L = 1.5 + 0.6 * rnd(seed, 3);
  const m = rnd(seed, 4) < 0.5 ? striped : CLOTHS[3];
  const wave = (u) => 0.16 * Math.sin(u * 7 + seed) * u;
  const at = (u, v) => [x + wave(u) + 0.35 * u, y + g * u * L, z + h - 0.1 - v * 0.55 * (1 - 0.3 * u) - 0.25 * u * u];
  out.push(tag(I.patch({ at, side: 1, nu: 14, nv: 4, mask: (u, v) => u < 0.72 + 0.56 * Math.abs(v - 0.5) }), m, [20, 4]));
};

/** A coconut palm: a leaning ringed trunk and a head of drooping fronds cut into leaflets. */
export const palm = (out, x, y, h, seed) => {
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

/** A palmyra palm: a straight dark trunk and a stiff round head of fan leaves, dead ones hanging under it. */
export const palmyra = (out, x, y, h, seed, z = 0) => {
  const c = [x + (rnd(seed, 1) - 0.5) * 0.6, y + (rnd(seed, 2) - 0.5) * 0.6, z + h];
  limb(out, [x, y, z - 0.3], [mix(x, c[0], 0.5), mix(y, c[1], 0.5), z + h * 0.5], 0.3, 0.2, { base: 0.66 }, [9, 2]);
  limb(out, [mix(x, c[0], 0.5), mix(y, c[1], 0.5), z + h * 0.5], c, 0.2, 0.21, { base: 0.66 }, [9, 2]);
  const n = 34;
  for (const k of range(n)) {
    const up = mix(1.35, -1.1, Math.pow((k + 0.5) / n, 0.85));
    const a = k * 2.39996 + rnd(seed, 3) * 6;
    const d = [Math.cos(up) * Math.cos(a), Math.cos(up) * Math.sin(a), Math.sin(up)];
    const side = [-Math.sin(a), Math.cos(a), 0];
    const lift = I.cross(d, side);
    const hub = I.add(c, I.mul(d, 1.05 + 0.2 * rnd(seed * 7 + k, 4)));
    limb(out, c, hub, 0.035, 0.025, leaf, [4, 1]);
    const R = 1.05 + 0.25 * rnd(seed * 7 + k, 5);
    out.push(tag(I.patch({ at: (u, v) => {
      const b = mix(-1.95, 1.95, u);
      const fold = 0.05 * Math.sin(u * 60) * v;
      return I.add(hub, I.add(I.add(I.mul(d, R * v * Math.cos(b)), I.mul(side, R * v * Math.sin(b))), I.mul(lift, fold - 0.22 * v * v * (1 - Math.cos(b)))));
    }, nu: 18, nv: 3, mask: (u, v) => v < 0.62 || (u * 17) % 1 < 1.15 - 0.95 * v }), leaf, [34, 5]));
  }
};

/** A thicket of screwpine (thazhai): stilt roots, crooked stems and whorls of long sword leaves bent at the tip. */
export const screwpine = (out, x, y, z, size, seed) => {
  const stems = 3 + Math.floor(3 * rnd(seed, 1));
  for (const j of range(stems)) {
    const a = (j / stems) * I.TAU + rnd(seed, 2) * 6;
    const foot = [x + 0.5 * size * Math.cos(a), y + 0.5 * size * Math.sin(a), z];
    const c = [x + size * (0.5 + 0.6 * rnd(seed + j, 3)) * Math.cos(a), y + size * (0.5 + 0.6 * rnd(seed + j, 3)) * Math.sin(a), z + size * (0.55 + 0.7 * rnd(seed + j, 4))];
    limb(out, foot, c, 0.07 * size, 0.06 * size, bark, [6, 2]);
    for (const k of range(3)) limb(out, I.add(foot, [0.4 * size * Math.cos(a + k * 2.1), 0.4 * size * Math.sin(a + k * 2.1), -0.1]), mix3(foot, c, 0.45), 0.025 * size, 0.025 * size, bark, [4, 1]);
    for (const k of range(18)) {
      const b = k * 2.4 + j;
      const up = mix(1.3, 0.05, k / 17);
      const L = size * (0.95 + 0.35 * rnd(seed * 3 + k, 5));
      const w = 0.06 * size;
      out.push(tag(I.patch({ at: (u, v) => {
        const r = L * v * Math.cos(up * (1 - 0.35 * v));
        const q = (u - 0.5) * 2 * w * (1 - Math.pow(v, 3));
        return [c[0] + r * Math.cos(b) - q * Math.sin(b), c[1] + r * Math.sin(b) + q * Math.cos(b), c[2] + L * (v * Math.sin(up) - 0.75 * Math.pow(Math.max(0, v - 0.45), 1.6))];
      }, nu: 1, nv: 6 }), { ...leaf, base: 0.6 }, [2, 6]));
    }
  }
};
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Shadow casters at a coarse version of each solid's own mesh: a crowd at the kit's 96 segments a limb would not fit. */
export const castersOf = (solids) => {
  const tris = [];
  for (const s of solids) {
    if (s.normal) {
      for (const t of s.triangles()) tris.push(t);
      continue;
    }
    const small = (n) => (n > 60 || s.mask || s.exact ? n : Math.max(Math.min(n, 5), Math.ceil(n * 0.6)));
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


/**
 * A broad tree: a trunk that forks into boughs, each carrying its own clumps of fine leaf, with sky between them. `spread`
 * is the crown's radius, `clear` the share of the height that is bare trunk; `near` is fuller, `far` a few coarse clumps.
 */
export const tree = (out, x, y, z, h, spread, seed, { near = false, far = false, clear = 0.3 } = {}) => {
  const r = (k) => rnd(seed, k);
  const fork = [x + (r(1) - 0.5) * h * 0.08, y + (r(2) - 0.5) * h * 0.08, z + h * clear];
  limb(out, [x, y, z - 0.5], fork, h * 0.034, h * 0.026, bark, [9, 2]);
  const boughs = far ? 5 : 6 + Math.floor(3 * r(3));
  let id = 0;
  for (const b of range(boughs)) {
    const a = (b / boughs) * I.TAU + r(4) * 6 + 0.7 * (r(20 + b) - 0.5);
    const reach = b === 0 ? 0.1 : 0.38 + 0.34 * r(30 + b);
    const rise = b === 0 ? 0.86 : mix(0.9, clear + 0.2, Math.pow(reach / 0.72, 1.5)) - 0.08 * r(40 + b);
    const end = [x + spread * reach * Math.cos(a), y + spread * reach * Math.sin(a), z + h * rise];
    const elbow = I.add(mix3(fork, end, 0.5), [0, 0, h * 0.03]);
    limb(out, fork, elbow, h * 0.013, h * 0.009, bark, [6, 2]);
    limb(out, elbow, end, h * 0.009, h * 0.004, bark, [5, 2]);
    const clumps = near ? 18 : far ? 3 : 11;
    for (const k of range(clumps)) {
      const t = id++;
      const q = k * 2.4 + b;
      const m = Math.sqrt((k + 0.3) / clumps) * spread * 0.4;
      const c = [end[0] + m * Math.cos(q), end[1] + m * Math.sin(q), end[2] + h * 0.2 * (rnd(seed * 5 + t, 6) - 0.6) - 0.1 * m];
      const R = spread * ((far ? 0.24 : 0.13) + 0.1 * rnd(seed * 5 + t, 7));
      if (k % 3 === 1) limb(out, elbow, c, h * 0.005, h * 0.003, bark, [4, 1]);
      // Leaves are the holes: each clump is a ragged ball cut to lace by noise, so light and sky come through it.
      out.push(tag(I.patch({ at: (u, v) => {
        const th = u * I.TAU;
        const ph = mix(-0.46, 0.5, v) * Math.PI;
        const d = [Math.cos(ph) * Math.cos(th), Math.cos(ph) * Math.sin(th), Math.sin(ph)];
        const k2 = R * (0.45 + 1.15 * M.noise(d[0] * 3.1 + t * 7 + 40, d[1] * 3.1 + d[2] * 3.7 + 40, seed + t));
        return [c[0] + d[0] * k2, c[1] + d[1] * k2, c[2] + d[2] * k2 * 0.72];
      }, nu: 18, nv: 11, mask: (u, v) => M.noise(u * 26 + t * 5, v * 14, seed + t) > 0.47 }), foliage, far ? [12, 7] : [30, 18]));
    }
  }
};

// The light

const gridOf = (lamps, size) => {
  const cells = new Map();
  for (const l of lamps) {
    const k = `${Math.floor(l[0] / size)},${Math.floor(l[1] / size)}`;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(l);
  }
  return (p) => {
    const a = Math.floor(p[0] / size);
    const b = Math.floor(p[1] / size);
    const out = [];
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) out.push(...(cells.get(`${a + i},${b + j}`) ?? []));
    return out;
  };
};

const GRIT = {
  stucco: (p) => 0.1 * (M.fbm(p[1] * 1.6, p[2] * 0.5 + p[0], { octaves: 3, seed: 2 }) - 0.5),
  stone: (p) => 0.1 * (M.hash(Math.floor((p[0] + p[1]) / 1.3), Math.floor(p[2] / 0.6), 3) - 0.5) + 0.14 * (M.fbm(p[0] * 2 + p[1] * 2, p[2] * 2, { octaves: 2, seed: 5 }) - 0.5),
  earth: (p) => 0.3 * (M.fbm(p[0] * 0.5, p[1] * 0.8, { octaves: 4, seed: 11 }) - 0.5) + 0.16 * (M.noise(p[0] * 5, p[1] * 5, 13) - 0.5) + (M.hash(Math.floor(p[0] * 7), Math.floor(p[1] * 7), 16) > 0.985 ? 0.25 : 0),
  brick: (p) => {
    const row = Math.floor(p[2] / 0.14);
    const s = (p[0] + p[1]) / 0.42 + (row & 1) * 0.5;
    const joint = p[2] / 0.14 - row < 0.16 || s - Math.floor(s) < 0.07 ? 0.2 : 0;
    return joint + 0.2 * (M.hash(Math.floor(s), row, 4) - 0.5) + 0.2 * (M.fbm(p[0] + p[1], p[2], { octaves: 3, seed: 6 }) - 0.5);
  },
  paving: (p) => {
    const row = Math.floor(p[0] / 1.5);
    const s = p[1] / 2.1 + 0.37 * (row % 3);
    const joint = p[0] / 1.5 - row < 0.045 || s - Math.floor(s) < 0.035 ? 0.3 : 0;
    return joint + 0.16 * (M.hash(Math.floor(s), row, 17) - 0.5) + 0.2 * (M.fbm(p[0] * 0.7, p[1] * 0.7, { octaves: 4, seed: 19 }) - 0.5);
  },
  // Half-round roof tiles laid in courses down a slope.
  tile: (p) => 0.2 * Math.abs(Math.sin((p[0] + p[1]) * 9)) - 0.1 + ((p[2] / 0.22) % 1 < 0.2 ? 0.16 : 0) + 0.14 * (M.hash(Math.floor((p[0] + p[1]) * 2.86), Math.floor(p[2] / 0.22), 41) - 0.5),
  thatch: (p) => 0.34 * (M.noise(p[0] * 7 + p[1] * 7, p[2] * 1.4, 35) - 0.5) + 0.1 * Math.sin(p[2] * 9),
  plank: (p) => 0.2 * (M.noise(p[0] * 1.2 + p[1] * 1.2, p[2] * 12, 25) - 0.5) + ((p[2] / 0.24) % 1 < 0.12 ? 0.2 : 0),
  leaf: (p) => 0.4 * (M.noise(p[0] * 2.2 + p[2] * 1.7, p[1] * 2.2 + p[2] * 2.3, 37) - 0.5) + 0.3 * (M.noise(p[0] * 5, p[1] * 5 + p[2] * 5, 38) - 0.5),
  wood: (p) => 0.22 * (M.noise(p[0] * 1.2 + p[1] * 1.2, p[2] * 12, 25) - 0.5),
  hide: (p) => 0.16 * (M.fbm(p[1] * 5, p[2] * 9, { octaves: 3, seed: 27 }) - 0.5),
  cloth: (p) => 0.07 * (M.noise(p[0] * 9 + p[1] * 9, p[2] * 2, 29) - 0.5),
  stripe: (p) => (Math.floor((p[0] + p[1]) / 0.42) & 1 ? 0.48 : 0),
  // Risers painted in upright bands of red ochre and lime.
  bands: (p) => ((Math.abs(p[0] + p[1]) / 0.62) % 1 < 0.5 ? 0.34 : -0.1) + 0.12 * (M.fbm(p[0] + p[1], p[2], { octaves: 2, seed: 39 }) - 0.5),
  brocade: (p) => 0.34 * ((Math.floor((p[0] + p[1]) / 0.2) + Math.floor(p[2] / 0.2)) & 1) - 0.1,
  grain: (p) => 0.2 * (M.noise(p[0] * 26, p[1] * 26 + p[2] * 20, 31) - 0.5),
};

/**
 * Everything the hour doesn't change, for what one G-buffer sees: albedo, how much sky each cell has, the mist in front
 * of it, the lamplight on it, and for the sky its direction and cloud. `mirror` views the world in the level water at
 * that height; `need` limits the work to some cells. A material's `relief(s, z)` (metres along the wall and up it) is
 * carved into the surface: it turns the normal, so a raking sun picks it out, and darkens the hollows.
 */
const expose = (S, { mirror = null, need = null } = {}) => {
  const { cam, res, solids, fog, focal, lamps, reach, cloud } = S;
  const eye = cam.eye;
  const water = (s) => s.mat.water;
  const seen = mirror === null ? solids : solids.map((s) => (water(s) ? s : Object.assign(M.mirrored(s, mirror), { mat: s.mat, mesh: s.mesh })));
  const flat = (s) => {
    if (!s.normal || s.mat.thin) return false;
    return I.dot(I.sub(eye, s.point(0.5, 0.5)[0]), s.normal) <= 0;
  };
  const G = M.gbuffer(seen, cam, { res, mesh: (s) => ((mirror !== null && water(s)) || flat(s) ? [0, 0] : s.mesh) });
  const N = G.w * G.h;
  const B = { G, through: new Float32Array(N).fill(1), albedo: new Float32Array(N), skylit: new Float32Array(N), glow: new Float32Array(N), cloud: new Float32Array(N), dir: new Float32Array(N * 3) };
  const list = [];
  const skies = [];
  const near = gridOf(lamps, reach);
  const at = (buf, i) => [buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]];
  for (let i = 0; i < N; i++) {
    if (need && !need[i]) continue;
    const X = i % G.w;
    const Y = (i - X) / G.w;
    const k = G.id[i];
    if (k < 0) {
      const d = M.ray(cam, G.res, X + 0.5, Y + 0.5);
      if (mirror !== null) d[2] = Math.abs(d[2]);
      B.dir.set(d, i * 3);
      B.cloud[i] = cloud(d);
      skies.push(i);
      continue;
    }
    const s = solids[k];
    const m = s.mat;
    const seenAt = at(G.p, i);
    const n = at(G.n, i);
    const dist = Math.hypot(seenAt[0] - eye[0], seenAt[1] - eye[1], seenAt[2] - eye[2]);
    if (m.thin && I.dot(n, I.sub(eye, seenAt)) < 0) for (let c = 0; c < 3; c++) n[c] *= -1;
    const p = mirror === null ? seenAt : [seenAt[0], seenAt[1], 2 * mirror - seenAt[2]];
    const bank = 0.4 + 1.2 * M.fbm(p[0] / 26, p[1] / 14 + p[2] / 9, { octaves: 3, seed: 41 });
    const t = fog.through(p, bank);
    B.through[i] = t;
    if (water(s)) continue;
    // Ambient occlusion: how much of the sky the nearest surroundings shut out, from the G-buffer itself.
    const R = m.reach ?? 1.7;
    const px = Math.min(46, (R * focal * res) / dist);
    const spin = M.hash(X, Y, 51) * I.TAU;
    let occ = 0;
    for (let q = 0; q < 14; q++) {
      const a = spin + q * 2.4;
      const rr = px * Math.sqrt((q + 0.5) / 14);
      const qx = Math.round(X + rr * Math.cos(a));
      const qy = Math.round(Y + rr * Math.sin(a));
      if (qx < 0 || qy < 0 || qx >= G.w || qy >= G.h) continue;
      const j = qy * G.w + qx;
      if (G.id[j] < 0) continue;
      const v = [G.p[j * 3] - seenAt[0], G.p[j * 3 + 1] - seenAt[1], G.p[j * 3 + 2] - seenAt[2]];
      const L = Math.hypot(...v) + 1e-6;
      if (L > R * 1.6) continue;
      occ += Math.max(0, I.dot(v, n) / L - 0.12) * (1 - L / (R * 1.6));
    }
    if (mirror !== null) n[2] *= -1;
    let hollow = 1;
    if (m.relief) {
      const along = Math.hypot(n[0], n[1]) > 0.2 ? I.unit([-n[1], n[0], 0]) : [1, 0, 0];
      const up = I.cross(n, along);
      const a = I.dot(p, along);
      const e = Math.max(0.012, (0.55 * dist) / (focal * res));
      const h = m.relief(a, p[2]);
      const ga = (m.relief(a + e, p[2]) - m.relief(a - e, p[2])) / (2 * e);
      const gz = (m.relief(a, p[2] + e) - m.relief(a, p[2] - e)) / (2 * e);
      const turned = I.unit(I.sub(n, I.add(I.mul(along, I.clamp01(Math.abs(ga) / 3) * 3 * Math.sign(ga)), I.mul(up, I.clamp01(Math.abs(gz) / 3) * 3 * Math.sign(gz)))));
      for (let c = 0; c < 3; c++) n[c] = turned[c];
      hollow = mix(0.34, 1, I.clamp01(h / (m.depth ?? 0.08)));
    }
    B.albedo[i] = 1 - Math.min(0.94, Math.max(0, m.base + (m.tex ? GRIT[m.tex](p) : 0)));
    B.skylit[i] = Math.max(0.1, 1 - (2.7 * occ) / 14) * (0.72 + 0.28 * n[2]) * hollow * (S.shelter ? S.shelter(p, m) : 1);
    let glow = 0;
    for (const l of near(p)) {
      const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]];
      const q = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      if (q > reach * reach) continue;
      const D = Math.sqrt(q) + 1e-6;
      glow += (l[3] * (0.25 + 0.75 * Math.max(0, I.dot(d, n) / D)) * Math.pow(1 - D / reach, 2)) / (q + 0.25);
    }
    B.glow[i] = glow * hollow;
    G.p.set(p, i * 3);
    G.n.set(n, i * 3);
    if (t > 0.01) list.push(i);
  }
  return { ...B, list: Int32Array.from(list), skies: Int32Array.from(skies) };
};

const TAPS = [-1, -0.45, 0, 0.45, 1];

/**
 * Build a scene for `lit`: `solids` (tagged), the `casters` among them, a perspective `cam` and its `focal` length in px,
 * the `fog`, `lamps` as [x, y, z, power] reaching `reach` metres, `cloud(dir)` for the sky's fixed pattern, and `shelter(p, mat)`
 * for rooms that shut the sky out. Solids whose material has `water: true` mirror the rest, `level` being their height,
 * broken by `ripple(x, y)` -> slopes [sx, sy]. `mirror` is how much it reflects straight down and how much more at a glance,
 * `streak` the metres-free spread in cells over which it draws a light out toward the eye.
 */
export const stage = ({ solids, casters = solids, cam, focal, res = 2, fog, lamps = [], reach = 6, cloud = () => 0, shelter, level = 0, ripple = () => [0, 0], mirror = [0.16, 0.8], streak = 10, grain = { seed: 4, clump: 0.25, size: 2 } }) => {
  const S = { solids, cam, focal, res, fog, lamps, reach, cloud, shelter };
  S.front = expose(S);
  S.G = S.front.G;
  const { G } = S;
  if (solids.some((s) => s.mat.water)) {
    const cells = [];
    const look = [];
    const need = new Uint8Array(G.w * G.h);
    const fresnel = [];
    const slopes = [];
    for (let i = 0; i < G.w * G.h; i++) {
      if (G.id[i] < 0 || !solids[G.id[i]].mat.water) continue;
      const p = [G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]];
      const [sx, sy] = ripple(p[0], p[1]);
      const d = I.unit(I.sub(p, cam.eye));
      const side = sx * cam.right[0] + sy * cam.right[1];
      const deep = -(sx * cam.view[0] + sy * cam.view[1]);
      const X = i % G.w;
      const Y = (i - X) / G.w;
      // A slope toward or away from the eye throws the reflection far up or down, one across it only a little aside.
      const qx = Math.max(0, Math.min(G.w - 1, Math.round(X + side * focal * res * 0.5)));
      const qy = Math.max(0, Math.min(G.h - 1, Math.round(Y + deep * focal * res * 2)));
      cells.push(i);
      for (const k of TAPS) {
        const j = Math.max(0, Math.min(G.h - 1, qy + Math.round(k * streak))) * G.w + qx;
        need[j] = 1;
        look.push(j);
      }
      fresnel.push(mirror[0] + mirror[1] * Math.pow(1 + d[2], 4));
      slopes.push(sx, sy);
    }
    S.back = expose(S, { mirror: level, need });
    S.water = { cells: Int32Array.from(cells), look: Int32Array.from(look), fresnel: Float32Array.from(fresnel), slopes: Float32Array.from(slopes) };
  }
  S.tris = castersOf(casters);
  S.threshold = M.grain(G.w, G.h, grain);
  return S;
};

const shade = (S, B, env, shadow) => {
  const { G } = B;
  const { light, sun, ambient, lamp, fog, sky } = env;
  const tone = new Float32Array(G.w * G.h);
  for (const i of B.skies) tone[i] = sky([B.dir[i * 3], B.dir[i * 3 + 1], B.dir[i * 3 + 2]], B.cloud[i]);
  const bounce = 0.2 * sun * Math.max(0, light[2]);
  const hl = Math.hypot(light[0], light[1]) + 1e-6;
  const p = [0, 0, 0];
  const n = [0, 0, 0];
  for (const i of B.list) {
    for (let c = 0; c < 3; c++) {
      p[c] = G.p[i * 3 + c];
      n[c] = G.n[i * 3 + c];
    }
    const m = S.solids[G.id[i]].mat;
    const l = I.dot(n, light);
    let s = 0;
    if (shadow) {
      if (l > 0) s = l * shadow.lit(p, n);
      else if (m.thin) s = -l * m.thin * shadow.lit(p, I.mul(n, -1));
    }
    let level = B.skylit[i] * (ambient * (0.8 + (0.5 * (n[0] * light[0] + n[1] * light[1])) / hl) + bounce * (1 - 0.6 * n[2])) + 0.86 * sun * s + lamp * B.glow[i];
    if (m.gloss && l > 0) level += sun * m.gloss * Math.pow(l, 6);
    level = Math.min(1.06, level) * B.albedo[i] + (m.glow ?? 0) * lamp;
    let t = Math.min(1, Math.max(0, 1 - Math.pow(level, 0.8)));
    t = mix(t, t * t * (3 - 2 * t), 0.75);
    tone[i] = t * B.through[i] + fog * (1 - B.through[i]);
  }
  return tone;
};

/**
 * The tone of every cell under `env`, 0 paper to 1 ink: `light` (unit, toward the sun), `sun` and `ambient` strengths, `lamp` 0..1,
 * `fog` the mist's tone, `sky(dir, cloud)` the sky's, `deep` the water's own, `glitter` the sun on it, `bloom` the halation.
 */
export const lit = (S, env, { size = 3072 } = {}) => {
  const { G } = S;
  const shadow = env.sun > 0.004 ? I.shadowMap(null, env.light, { size, tris: S.tris, soft: 1.2 }) : null;
  const tone = shade(S, S.front, env, shadow);
  if (S.water) {
    const image = shade(S, S.back, env, shadow);
    const { cells, look, fresnel, slopes } = S.water;
    const { deep = 0.8, glitter = 0 } = env;
    for (let q = 0; q < cells.length; q++) {
      const i = cells[q];
      let seen = 0;
      for (let k = 0; k < TAPS.length; k++) seen += image[look[q * TAPS.length + k]] / TAPS.length;
      let t = mix(deep, seen, fresnel[q]);
      if (glitter) {
        const p = [G.p[i * 3], G.p[i * 3 + 1], G.p[i * 3 + 2]];
        const d = I.unit(I.sub(p, S.cam.eye));
        const n = I.unit([-slopes[q * 2] * 3, -slopes[q * 2 + 1] * 3, 1]);
        const r = I.sub(d, I.mul(n, 2 * I.dot(d, n)));
        t -= glitter * Math.pow(Math.max(0, I.dot(r, env.light)), 90) * (shadow ? shadow.lit(p, [0, 0, 1]) : 1);
      }
      const k = S.front.through[i];
      tone[i] = Math.max(0, t) * k + env.fog * (1 - k);
    }
  }
  return M.bloom(tone, G.w, G.h, { threshold: 0.82, r: 7 * (G.res / 2), strength: 0.16, ...env.bloom });
};

/** A tone field printed through the grain. A negative plate inks the light. */
export const printed = (S, tone, { negative = false, amount = 0.36 } = {}) => M.film(negative ? tone.map((x) => 1 - x) : tone, S.threshold, { amount });
