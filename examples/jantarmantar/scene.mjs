import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The Brihat Samrat Yantra, the great equinoctial sundial of Jai Singh's observatory at Jaipur, new in 1734, seen from an
// imagined height to the south. World units are metres: x east, y north, z up from the paving; the court is sunk 3.5 m.
//
// Documented: the latitude, 26.92 N; the gnomon, a right triangle standing in the meridian, its sloping edge 50.1 m long
// and 22.6 m high in all, 3.5 m of that below ground, so that the edge points at the celestial pole; the two quadrants of
// 15.15 m radius in the plane of the equator, each struck about its own edge of the gnomon; the stair between the edges;
// the little chhatri on the summit (with it the whole is usually given as 27 m). The arched openings through the wall, the
// marble on the edges and scales, the plastered walls under the arcs and the stepped piers at their ends follow
// photographs of the monument as it stands, repaired in 1901.
// Inferred: the width of the gnomon (3.3 m) and of the scales (2.7 m), and the height at which the arcs are set (their feet
// half a metre over the court's floor), all read by eye from photographs; where each opening falls; the plan of the sunk
// court; the boundary wall; the people. The scale is cut here in hours, quarters and five minutes, to be read at this
// size; the real one goes down to two seconds. The observatory's other instruments stand to the west, out of the
// picture. The seven-storeyed Chandra Mahal and the ridge of Nahargarh to the north are outlines only, roughly placed.
//
// The truth it tells: the sun goes round the pole at 15 degrees an hour, so the shadow of an edge that points at the pole
// goes round the arc at 15 degrees an hour too, 3.97 m of marble, whatever the season. Before noon the west edge throws it
// on the west quadrant, down from the tip at six to the foot at noon; after noon the east edge throws it up the east one.
// The hour on the slider is what the dial reads: local apparent solar time.

const { range, mix, rnd, tag, block, turned, limb, ball } = K;

export const WIDTH = 760;
export const HEIGHT = 590;
export const LATITUDE = 26.92;
const DECLINATION = -9;
const EYE = [13, -60, 15.5];
const LOOK = [-0.6, 34];
const FOCAL = 1215;
const HORIZON = 222;

const PHI = LATITUDE * I.deg;
const FLOOR = -3.5;
const EDGE = 50.1;
const WIDE = 3.3;
const HALF = WIDE / 2;
const REACH = EDGE * Math.cos(PHI);
const TOP = FLOOR + EDGE * Math.sin(PHI);
export const RADIUS = 15.15;
export const BROAD = 2.7;
// Along the edge, toward the pole; and square to it in the meridian, up and to the south.
const POLE = [0, Math.cos(PHI), Math.sin(PHI)];
const OVER = [0, -Math.sin(PHI), Math.cos(PHI)];
const edgeZ = (y) => FLOOR + y * Math.tan(PHI);
// The point of the edge the arcs are struck from: their feet come half a metre over the floor.
const CZ = FLOOR + 0.5 + BROAD * 0.5 * Math.sin(PHI) + RADIUS * Math.cos(PHI);
const CY = (CZ - FLOOR) / Math.tan(PHI);

/** The hour angle in degrees: the sun's turn round the pole since noon. The shadow lies at the same angle on the arc. */
export const hourAngle = (hours) => (hours - 12) * 15;

/** A point of a quadrant's scale at an hour, `s` metres along the pole from its middle line; before noon it is the west one. */
export const onScale = (hours, s = 0, g = hours < 12 ? -1 : 1, r = RADIUS) => {
  const h = hourAngle(hours) * I.deg;
  return [g * HALF + r * Math.sin(h), CY - r * Math.cos(h) * OVER[1] + s * POLE[1], CZ - r * Math.cos(h) * OVER[2] + s * POLE[2]];
};

const plaster = { base: 0.2, tex: "stucco" };
const plasterDeep = { base: 0.24, tex: "stucco" };
const marble = { base: 0.0, tex: "cloth" };
const scale = { base: 0.0 };
const sandstone = { base: 0.34, tex: "stone" };
const tread = { base: 0.2, tex: "stone" };
const paving = { base: 0.36, tex: "paving" };
const courtFloor = { base: 0.3, tex: "paving" };
const grass = { base: 0.52, tex: "earth" };
const niche = { base: 0.5, tex: "stucco" };
const hill = { base: 0.4 };

/** The triangles of a pierced patch, its solid cells merged up each column. */
const strips = (s) => {
  const [nu, nv] = s.mesh;
  const tris = [];
  for (const i of range(nu)) {
    for (let j = 0; j < nv; j++) {
      const solid = (k) => k < nv && s.mask((i + 0.5) / nu, (k + 0.5) / nv);
      if (!solid(j)) continue;
      let k = j;
      while (solid(k)) k++;
      const [a, b, c, d] = [[i, j], [i + 1, j], [i + 1, k], [i, k]].map(([u, v]) => s.point(u / nu, v / nv)[0]);
      tris.push([a, b, c], [a, c, d]);
      j = k;
    }
  }
  return tris;
};

/** The four-centred arch of the Rajput masons, half width `a`, its foot at z0, its point at z1: the height at x from the middle. */
const archTop = (x, a, z0, z1) => {
  const rise = Math.min(a * 1.15, (z1 - z0) * 0.5);
  const q = Math.min(1, Math.abs(x) / a);
  return z1 - rise + rise * (0.82 * Math.sqrt(1 - Math.pow(q, 2.4)) + 0.18 * (1 - q));
};
const archOutline = (a, z0, z1, n = 18) => [[-a, z0], ...range(n + 1).map((i) => { const x = -a * Math.cos((i / n) * Math.PI); return [x, archTop(x, a, z0, z1)]; }), [a, z0]];

// The openings through the gnomon: middle (y), half width, foot and point.
const OPENINGS = [
  [36.2, 1.15, 1.2, 4.9], [36.2, 1.15, 5.9, 9.3], [36.2, 1.15, 10.3, 13.4],
  [30.2, 1.0, 1.2, 4.6], [30.2, 1.0, 5.5, 8.3], [30.2, 0.95, 9.0, 10.5],
  [25.2, 0.95, 5.0, 7.0],
  [19.6, 0.95, 0.6, 3.1], [19.6, 0.85, 3.8, 5.05],
  [14.0, 0.85, -0.6, 1.9],
];
const open = (y, z) => OPENINGS.some(([m, a, z0, z1]) => Math.abs(y - m) < a && z > z0 && z < archTop(y - m, a, z0, z1));

/** A blind arch sunk in a wall that faces `out`: its hollow is painted a little deeper, with a shadowed reveal along the top. */
const blind = (solids, [x, y], [ox, oy], a, z0, z1) => {
  const at = (q, z, f) => [x + ox * f - oy * q, y + oy * f + ox * q, z];
  const line = archOutline(a, z0, z1);
  solids.push(tag(I.face({ points: line.map(([q, z]) => at(q, z, 0.03)), outward: [ox, oy, 0], along: [-oy, ox, 0] }), plasterDeep));
  // The reveal: a lip standing out round the arch, so the hollow takes a true shadow.
  solids.push(tag(I.patch({ at: (u, v) => {
    const k = Math.min(line.length - 1.001, u * (line.length - 1));
    const i = Math.floor(k);
    const q = mix(line[i][0], line[i + 1][0], k - i);
    const z = mix(line[i][1], line[i + 1][1], k - i);
    return at(q, z, mix(0.03, 0.3, v));
  }, side: -1, nu: 20, nv: 1 }), { ...plaster, thin: 0.001 }, [40, 1]));
};

/** A wall x in [x0, x1], seen from the south and pierced or hollowed by arches [middle, half width, foot, point], set back `deep`. */
const southWall = (solids, x0, x1, y, z0, z1, arches, mat, deep = 0.35) => {
  const inside = (x, z) => arches.some(([m, a, b, t]) => Math.abs(x - m) < a && z > b && z < archTop(x - m, a, b, t));
  solids.push(tag(I.patch({ at: (u, v) => [mix(x0, x1, u), y, mix(z0, z1, v)], nu: 1, nv: 1, mask: (u, v) => !inside(mix(x0, x1, u), mix(z0, z1, v)) }), mat, [Math.min(260, Math.ceil((x1 - x0) / 0.18)), Math.min(80, Math.ceil((z1 - z0) / 0.18))]));
  solids[solids.length - 1].pierced = true;
  for (const [m, a, b, t] of arches) {
    const line = archOutline(a, b, t);
    solids.push(tag(I.face({ points: line.map(([q, z]) => [m + q * 1.02, y + deep, z]), outward: [0, -1, 0], along: [1, 0, 0] }), niche));
    solids.push(tag(I.patch({ at: (u, v) => {
      const k = Math.min(line.length - 1.001, u * (line.length - 1));
      const i = Math.floor(k);
      return [m + mix(line[i][0], line[i + 1][0], k - i), y + deep * v, mix(line[i][1], line[i + 1][1], k - i)];
    }, side: 1, nu: 20, nv: 1 }), { ...mat, thin: 0.001 }, [40, 1]));
    solids.push(tag(I.face({ points: [[m - a, y, b], [m + a, y, b], [m + a, y + deep, b], [m - a, y + deep, b]], outward: [0, 0, 1], along: [1, 0, 0] }), mat));
  }
};

const gnomon = (solids) => {
  // The two faces, pierced by the openings, up to the marble of the edges.
  for (const g of [-1, 1]) {
    const at = (u, v) => [g * HALF, u * REACH, mix(FLOOR, edgeZ(u * REACH), v)];
    solids.push(tag(I.patch({ at, side: g, nu: 1, nv: 1, mask: (u, v) => { const [, y, z] = at(u, v); return !open(y, z); } }), plaster, [300, 150]));
    solids[solids.length - 1].pierced = true;
    // The edge: a marble coping, its outer arris the line that casts the hour.
    const rail = (x0, x1, drop, mat, up) => solids.push(tag(I.face({ points: [[g * x0, 0, FLOOR - drop], [g * x1, 0, FLOOR - drop], [g * x1, REACH, TOP - drop], [g * x0, REACH, TOP - drop]], outward: up, along: POLE }), mat));
    rail(HALF - 0.52, HALF, 0, marble, OVER);
    const x = g * (HALF - 0.52);
    solids.push(tag(I.face({ points: [[x, 0, FLOOR], [x, REACH, TOP], [x, REACH, TOP - 0.95], [x, 0, FLOOR - 0.95]], outward: [-g, 0, 0], along: POLE }), plaster));
    const o = g * (HALF + 0.012);
    solids.push(tag(I.face({ points: [[o, 0, FLOOR], [o, REACH, TOP], [o, REACH, TOP - 0.34], [o, 0.6, FLOOR]], outward: [g, 0, 0], along: POLE }), marble));
  }
  // The north end, and the jambs and vaults of the openings.
  solids.push(tag(I.face({ points: [[-HALF, REACH, FLOOR], [HALF, REACH, FLOOR], [HALF, REACH, TOP], [-HALF, REACH, TOP]], outward: [0, 1, 0], along: [1, 0, 0] }), plaster));
  for (const [m, a, z0, z1] of OPENINGS) {
    const line = archOutline(a, z0, z1);
    solids.push(tag(I.patch({ at: (u, v) => {
      const k = Math.min(line.length - 1.001, u * (line.length - 1));
      const i = Math.floor(k);
      return [mix(-HALF, HALF, v), m + mix(line[i][0], line[i + 1][0], k - i), mix(line[i][1], line[i + 1][1], k - i)];
    }, side: -1, nu: 20, nv: 1 }), plasterDeep, [40, 1]));
    solids.push(tag(I.face({ points: [[-HALF, m - a, z0], [HALF, m - a, z0], [HALF, m + a, z0], [-HALF, m + a, z0]], outward: [0, 0, 1], along: [1, 0, 0] }), plasterDeep));
  }
  // The stair, climbing between the edges a little below them.
  const n = 112;
  const run = REACH / n;
  const rise = run * Math.tan(PHI);
  const w = HALF - 0.52;
  for (const k of range(Math.floor((REACH - 3.0) / run))) {
    const y = k * run;
    const z = FLOOR + k * rise - 0.42;
    solids.push(tag(I.face({ points: [[-w, y, z], [w, y, z], [w, y, z + rise], [-w, y, z + rise]], outward: [0, -1, 0], along: [1, 0, 0] }), plasterDeep));
    solids[solids.length - 1].step = true;
    solids.push(tag(I.face({ points: [[-w, y, z + rise], [w, y, z + rise], [w, y + run, z + rise], [-w, y + run, z + rise]], outward: [0, 0, 1], along: [1, 0, 0] }), tread));
  }
};

/** The kiosk on the summit: four pillars standing on the edges, a broad sloping eave, a lotus band and a ribbed dome, 4.4 m in all. */
const chhatri = (solids) => {
  const y0 = REACH - 3.0;
  const y1 = REACH - 0.28;
  const zf = edgeZ(y0) - 0.3;
  block(solids, -HALF + 0.5, HALF - 0.5, y0 - 0.1, REACH, zf - 1.2, zf, tread);
  const spring = TOP + 2.0;
  const x = HALF - 0.26;
  for (const a of [-x, x]) for (const y of [y0, y1]) {
    const z = edgeZ(y);
    block(solids, a - 0.2, a + 0.2, y - 0.2, y + 0.2, z - 0.15, z + 0.28, marble);
    turned(solids, [a, y, z + 0.28], [[0, 0.17, 1], [0.12, 0.13], [(spring - z) * 0.5, 0.135], [spring - z - 0.5, 0.11], [spring - z - 0.42, 0.18, 1], [spring - z - 0.28, 0.18, 1]], marble, [12, 8]);
  }
  // Cusped arches between the pillars: a thin wall cut away below.
  const cm = (y0 + y1) / 2;
  const web = (at, side) => solids.push(tag(I.patch({ at, side, nu: 1, nv: 1, mask: (u, v) => v > 0.12 + 0.62 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u - 0.5) * 2, 2))) - 0.05 * Math.abs(Math.sin(u * Math.PI * 5)) }), { ...marble, thin: 0.001 }, [24, 8]));
  for (const g of [-1, 1]) {
    web((u, v) => [mix(-x, x, u), g < 0 ? y0 : y1, mix(spring - 0.85, spring, v)], 1);
    web((u, v) => [g * x, mix(y0, y1, u), mix(spring - 0.85, spring, v)], g);
  }
  const square = (a, b) => [[-a, cm - b], [a, cm - b], [a, cm + b], [-a, cm + b]];
  const skin = (rows, mat) => rows.slice(1).forEach(([a1, b1, z1], i) => {
    const [a0, b0, z0] = rows[i];
    const lo = square(a0, b0);
    const hi = square(a1, b1);
    for (const k of range(4)) {
      const j = (k + 1) % 4;
      const out = [[0, -1], [1, 0], [0, 1], [-1, 0]][k];
      solids.push(tag(I.face({ points: [[...lo[k], z0], [...lo[j], z0], [...hi[j], z1], [...hi[k], z1]], outward: [out[0], out[1], a1 < a0 ? 0.6 : -0.6], along: [-out[1], out[0], 0] }), mat));
    }
  });
  const a = x + 0.2;
  const b = (y1 - y0) / 2 + 0.2;
  skin([[a, b, spring], [a + 0.75, b + 0.75, spring - 0.12]], plasterDeep);
  skin([[a + 0.75, b + 0.75, spring - 0.12], [a + 0.76, b + 0.76, spring - 0.04], [a, b, spring + 0.42]], sandstone);
  skin([[a, b, spring + 0.42], [a, b, spring + 0.62], [a + 0.07, b + 0.07, spring + 0.66], [a + 0.05, b + 0.05, spring + 0.74]], marble);
  // The dome, square below and round above, ribbed.
  const dz = spring + 0.72;
  solids.push(tag(I.patch({ at: (u, v) => {
    const t = u * I.TAU;
    const p = mix(7, 2.2, v);
    const c = Math.cos(t);
    const s = Math.sin(t);
    const r = Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.5))) * (1 + 0.015 * Math.cos(t * 24)) / Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), 1 / p);
    return [(a + 0.02) * r * c, cm + (b + 0.02) * r * s, dz + 1.02 * v];
  }, nu: 64, nv: 16 }), sandstone, [96, 18]));
  for (const g of [-0.42, 0.42]) turned(solids, [0, cm + g, dz + 0.94], [[0, 0.3, 1], [0.06, 0.24], [0.12, 0.08], [0.2, 0.14], [0.3, 0.05], [0.38, 0.08], [0.62, 0, 1]], K.gold, [12, 10]);
};

/** One quadrant: the marble scale, the plastered wall that carries it, dropping sheer from either lip, and the pier at its end. */
const quadrant = (solids, g) => {
  const hours = (u) => (g < 0 ? 6 + 6 * u : 18 - 6 * u);
  const b = BROAD / 2;
  solids.push(tag(I.patch({ at: (u, v) => onScale(hours(u), mix(-b, b, v), g), side: g < 0 ? 1 : -1, nu: 180, nv: 1 }), scale, [180, 1]));
  // The walls below the lips, with the doors and loops of the passage inside.
  for (const e of [-1, 1]) {
    const lip = (u) => onScale(hours(u), e * b, g);
    const hole = (u, v) => {
      const p = lip(u);
      const x = Math.abs(p[0]) - HALF;
      const z = mix(FLOOR, p[2], v);
      return e < 0 && [[10.1, 0.62, FLOOR, -1.5], [12.9, 0.42, FLOOR, -1.3], [13.2, 0.16, 0.6, 2.2], [13.6, 0.15, 3.4, 4.8]].some(([m, a, z0, z1]) => Math.abs(x - m) < a && z > z0 - 0.1 && z < archTop(x - m, a, z0, z1));
    };
    solids.push(tag(I.patch({ at: (u, v) => { const p = lip(u); return [p[0], p[1], mix(FLOOR, p[2], v)]; }, side: g * e > 0 ? -1 : 1, nu: 90, nv: 1, mask: (u, v) => !hole(u, v) }), plaster, [120, 60]));
    solids[solids.length - 1].pierced = true;
    solids.push(tag(I.patch({ at: (u, v) => { const p = lip(u); return [p[0], p[1] - e * 0.5, mix(FLOOR, Math.max(FLOOR, p[2] - 0.2), v)]; }, side: g * e > 0 ? -1 : 1, nu: 60, nv: 1 }), K.gloom, [60, 1]));
  }
  // The pier: a ledge at the scale's tip, the higher block behind, and the buttress that carries its stair.
  const X = (d) => g * (HALF + RADIUS + d);
  const tip = CZ + b * Math.sin(PHI);
  const y0 = CY - b * Math.cos(PHI);
  const y1 = CY + b * Math.cos(PHI);
  block(solids, X(0), X(0.75), y0, y1, FLOOR, tip + 0.12, plaster);
  block(solids, X(0.75), X(4.4), y0 - 0.1, y1 + 0.1, FLOOR, tip + 2.1, plaster);
  block(solids, X(0.68), X(4.47), y0 - 0.17, y1 + 0.17, tip + 2.1, tip + 2.28, marble);
  blind(solids, [X(2.6), y0 - 0.1], [0, -1], 1.05, CZ - 1.2, CZ + 1.9);
  // The buttress, its outer flank hollowed by blind arches, a stair up its back.
  const s0 = y0 - 6.2;
  const s1 = y0 - 0.1;
  block(solids, X(1.5), X(4.4), s0, s1 - 2.4, FLOOR, CZ - 1.8, plaster);
  block(solids, X(1.43), X(4.47), s0 - 0.07, s1 - 2.33, CZ - 1.8, CZ - 1.64, marble);
  for (const k of range(14)) block(solids, X(1.5), X(4.4), s1 - 2.4, s1 - 2.4 * ((k + 1) / 15), CZ - 1.8 - (14 - k) * 0.0 + k * 0.0 - 0.28 * (k + 1), CZ - 1.8 - 0.28 * k, tread);
  for (const [z0, z1] of [[0.6, 3.6], [4.6, 7.4]]) {
    blind(solids, [X(2.95), s0], [0, -1], 0.85, z0, z1);
    for (const y of [s0 + 1.9]) blind(solids, [X(1.5), y], [-g, 0], 0.85, z0, z1);
  }
};

/** A man of the Jaipur court about 1734: a long coat full in the skirt, a sash, tight trousers and a wound turban. */
const courtier = (out, x, y, z, yaw, seed, { point = false } = {}) => {
  const T = K.placed([x, y, z], yaw, 0.98 + 0.08 * rnd(seed, 1));
  const coat = K.CLOTHS[Math.floor(rnd(seed, 2) * 4)];
  const sash = K.CLOTHS[3 + Math.floor(rnd(seed, 3) * 4)];
  const head = K.CLOTHS[rnd(seed, 4) > 0.5 ? 1 : 5];
  const sway = 0.05 * (rnd(seed, 5) - 0.5);
  for (const s of [-1, 1]) {
    limb(out, T([0.05 * s, s * 0.09, 0.45]), T([0.07 * s, s * 0.1, 0.05]), 0.06, 0.045, K.CLOTHS[1], [6, 3]);
    limb(out, T([0.07 * s - 0.03, s * 0.1, 0.04]), T([0.07 * s + 0.17, s * 0.1, 0.04]), 0.045, 0.02, K.woodDark, [5, 3]);
  }
  K.loft(out, T, [[sway, 0, 0.26, 0.27, 0.31], [sway * 0.6, 0, 0.5, 0.22, 0.26], [0, 0, 0.8, 0.15, 0.19], [0, 0, 0.98, 0.115, 0.15], [0, 0, 1.2, 0.125, 0.18], [0, 0, 1.36, 0.11, 0.19], [0, 0, 1.46, 0.05, 0.06]], coat, { mesh: [14, 14] });
  K.loft(out, T, [[0, 0, 0.94, 0.12, 0.155], [0, 0, 0.99, 0.135, 0.17], [0, 0, 1.05, 0.12, 0.155]], sash, { mesh: [12, 4] });
  limb(out, T([0.12, 0.03, 0.98]), T([0.17, 0.04, 0.62]), 0.035, 0.045, sash, [5, 3]);
  ball(out, T([0.02, 0, 1.56]), 0.1, K.skin, [9, 7]);
  K.loft(out, T, [[0, 0, 1.58, 0.1, 0.1], [0, 0, 1.63, 0.135, 0.125], [-0.02, 0, 1.69, 0.13, 0.12], [-0.05, 0, 1.75, 0.06, 0.06], [-0.05, 0, 1.77, 0, 0]], head, { mesh: [10, 6] });
  for (const s of [-1, 1]) {
    const up = point && s > 0;
    const el = T(up ? [0.28, s * 0.2, 1.36] : [0.0, s * 0.27, 1.1]);
    limb(out, T([0, s * 0.18, 1.36]), el, 0.055, 0.045, coat, [6, 4]);
    limb(out, el, T(up ? [0.56, s * 0.14, 1.5] : [0.12, s * 0.2, 0.92]), 0.042, 0.03, coat, [6, 4]);
  }
};

const ridge = (a) => 52 + 96 * I.smoothstep(-4, -15, a) * I.smoothstep(-44, -22, a) + 40 * M.fbm(a * 0.2 + 9, 2.5, { octaves: 4, seed: 23 }) - 30 * I.smoothstep(-2, 12, a);

const beyond = (solids) => {
  // The boundary wall with its blind arcade and merlons.
  const Y = 78;
  const bays = range(26).map((k) => [-46 + k * 4.1, 1.25, 0.9, 4.1]);
  southWall(solids, -62, 66, Y, -0.2, 5.1, bays, plaster, 0.45);
  block(solids, -62, 66, Y - 0.15, Y + 1, 5.1, 5.35, marble);
  for (const k of range(112)) {
    const x = -61 + k * 1.13;
    solids.push(tag(I.face({ points: [[x - 0.42, Y + 0.1, 5.35], [x + 0.42, Y + 0.1, 5.35], [x + 0.42, Y + 0.1, 5.8], [x, Y + 0.1, 6.35], [x - 0.42, Y + 0.1, 5.8]], outward: [0, -1, 0], along: [1, 0, 0] }), plaster));
  }
  for (const [x, y, h, w, q] of [[-33, 88, 13, 7, 1], [-22, 93, 11, 6, 2], [13, 90, 12, 6.5, 3], [23, 96, 15, 8, 4], [31, 88, 11, 6, 5], [-47, 92, 14, 7.5, 6], [39, 94, 13, 7, 8]]) K.tree(solids, x, y, 0, h, w, q * 13, { clear: 0.25 });
  // The Chandra Mahal, storey set back on storey, kiosks at its corners: an outline in the haze.
  const P = [84, 620];
  let z = 0;
  for (const [w, h] of [[44, 8], [43, 5.6], [27, 5.4], [26, 5], [25, 5], [13, 4.8], [7, 3.8]]) {
    southWall(solids, P[0] - w, P[0] + w, P[1] - w * 0.5, z, z + h, range(Math.round(w * 0.4)).map((k) => [P[0] - w + ((k + 0.5) * 2 * w) / Math.round(w * 0.4), 1.3, z + 0.9, z + h - 1.0]), plaster, 0.8);
    block(solids, P[0] - w, P[0] + w, P[1] - w * 0.5 + 1, P[1] + 10, z, z + h, plasterDeep);
    block(solids, P[0] - w - 0.8, P[0] + w + 0.8, P[1] - w * 0.5 - 0.8, P[1] + 10, z + h - 0.25, z + h, marble);
    z += h;
    for (const g of [-1, 1]) {
      const x = P[0] + g * (w - 1.4);
      const y = P[1] - w * 0.5 + 1.2;
      for (const a of [-0.9, 0.9]) block(solids, x + a - 0.14, x + a + 0.14, y - 0.2, y + 0.2, z, z + 1.9, marble);
      turned(solids, [x, y, z + 1.9], [[0, 1.7, 1], [0.15, 1.1, 1], [0.6, 1.12], [1.2, 0.7], [1.6, 0.1], [2.3, 0, 1]], plaster, [14, 9]);
    }
  }
  turned(solids, [P[0], P[1] - 1, z], [[0, 4.4, 1], [0.2, 3.1, 1], [1.2, 3.0], [2.2, 1.9], [2.9, 0.3], [4.4, 0, 1]], plaster, [20, 10]);
  // Low roofs of the new city's palace quarter.
  for (const k of range(34)) {
    const x = mix(-105, 110, rnd(k, 501));
    const y = mix(130, 330, rnd(k, 502));
    const w = 6 + 9 * rnd(k, 503);
    const h = 5 + 6 * rnd(k, 504);
    southWall(solids, x - w, x + w, y, 0, h, range(Math.round(w * 0.7)).map((q) => [x - w + ((q + 0.5) * 2 * w) / Math.round(w * 0.7), 0.7, h - 3.4, h - 1]), plaster, 0.7);
    block(solids, x - w, x + w, y + 0.8, y + 9, 0, h, plaster);
  }
  // The ridge of Nahargarh, its wall along the crest.
  const at = (u, v) => {
    const a = mix(-40, 36, u);
    const d = mix(1150, 2100, v);
    const z = ridge(a) * Math.pow(Math.sin(Math.PI * 0.5 * v), 0.8) * (1 + 0.9 * (M.fbm(a * 0.55, v * 1.6 + a * 0.12, { octaves: 5, seed: 33 }) - 0.5) * Math.sin(Math.PI * v));
    return [d * Math.sin(a * I.deg), d * Math.cos(a * I.deg), z];
  };
  solids.push(tag(I.patch({ at, side: -1, nu: 160, nv: 30 }), hill, [220, 40]));
  solids.push(tag(I.patch({ at: (u, v) => {
    const a = mix(-27, -9, u);
    return [2096 * Math.sin(a * I.deg), 2096 * Math.cos(a * I.deg), ridge(a) - 4 + v * 17];
  }, side: -1, nu: 200, nv: 1, mask: (u, v) => v < 0.75 || (u * 90) % 1 < 0.6 }), { base: 0.05 }, [400, 4]));
};

export const scene = ({ res = 2 } = {}) => {
  const back = I.unit([EYE[0] - LOOK[0], EYE[1] - LOOK[1], 0]);
  const D = Math.hypot(EYE[0] - LOOK[0], EYE[1] - LOOK[1]);
  const cam = I.perspective({ eye: EYE, target: [EYE[0] - back[0] * D, EYE[1] - back[1] * D, EYE[2]], scale: FOCAL / D, offset: [WIDTH * 0.5, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0026, height: 14, haze: 0.0006, start: 105 });
  const solids = [];
  gnomon(solids);
  chhatri(solids);
  const walls = solids.length;
  quadrant(solids, -1);
  quadrant(solids, 1);
  const dial = solids.length;

  // The sunk court, its retaining walls, kerb and corner stairs, and the paving round it.
  const [x0, x1, yS, yN] = [-24.5, 24.5, -5, 40];
  block(solids, x0, x1, yS, yN, FLOOR - 0.3, FLOOR, courtFloor);
  // Stairs down into it along either side.
  const wall = (a, b, out) => solids.push(tag(I.face({ points: [[...a, FLOOR], [...b, FLOOR], [...b, 0], [...a, 0]], outward: [...out, 0], along: [b[0] - a[0], b[1] - a[1], 0] }), plasterDeep));
  wall([x0, yS], [x0, yN], [1, 0]);
  wall([x1, yS], [x1, yN], [-1, 0]);
  wall([x0, yS], [x1, yS], [0, 1]);
  for (const g of [-1, 1]) {
    const a = g < 0 ? x0 : HALF;
    const b = g < 0 ? -HALF : x1;
    southWall(solids, a, b, yN, FLOOR, 0, range(5).map((k) => [mix(a, b, (k + 0.5) / 5), 1.1, FLOOR + 0.5, -0.6]), plaster, 0.4);
    block(solids, a, b, yN, yN + 0.5, 0, 0.5, marble);
    block(solids, g < 0 ? x0 - 0.5 : x1, g < 0 ? x0 : x1 + 0.5, yS, yN, 0, 0.5, marble);
    for (const k of range(14)) block(solids, g < 0 ? x0 : x1 - 2, g < 0 ? x0 + 2 : x1, 14 + k * 0.42, 14 + (k + 1) * 0.42, FLOOR, FLOOR + (k + 1) * 0.25, tread);
  }
  block(solids, x0 - 0.5, x1 + 0.5, yS - 0.5, yS, 0, 0.22, marble);

  // Astronomers and attendants: some reading the scale by the shadow's edge, some on the stair, some crossing the court.
  const put = (x, y, z, yaw, seed, o) => courtier(solids, x, y, z, yaw, seed, o);
  const steps = (y) => edgeZ(y) - 0.42 + 0.2;
  put(0.35, 9.0, steps(9.0), Math.PI * 0.5, 11);
  put(-0.5, 10.3, steps(10.3), Math.PI * 0.5, 12);
  put(0.2, 24.2, steps(24.2), -Math.PI * 0.5, 13);
  put(-0.3, 33.4, steps(33.4), Math.PI * 0.5, 14);
  for (const [x, y, yaw, o] of [[-9.6, 25.6, 1.4, 1], [-8.4, 24.9, 1.9], [-10.8, 24.4, 1.1], [-5.2, 13.5, 0.9], [-6.2, 14.2, -0.4], [8.8, 25.4, 1.9, 1], [7.6, 24.6, 1.3], [5.6, 10.5, 2.6], [6.6, 11.2, 3.4], [12.5, 15.5, 2.3], [-14.5, 8.5, 0.7], [-15.6, 7.8, 0.5], [3.4, 1.5, 2.4], [-3.4, 2.2, 0.9], [-12.2, 18.8, 1.2], [16, 6, 2.7]]) put(x, y, FLOOR, yaw, Math.round(100 + x * 7 + y * 3), { point: !!o });
  for (const k of range(20)) {
    const x = mix(-34, 34, rnd(k, 701));
    const y = mix(43, 70, rnd(k, 702));
    put(x, y, 0, rnd(k, 703) * 6.28, 300 + k);
  }

  const near = solids.length;
  beyond(solids);
  // Only what stands near can shade the dial; leaving out the far walls and trees keeps the shadow map fine. A pierced
  // wall casts through upright strips as tall as its solid parts, not through thousands of little squares.
  const casters = solids.slice(0, near).map((s) => (s.pierced ? { normal: [1, 0, 0], triangles: () => strips(s) } : s));

  const quad = (a, b, c, d, z, mat) => solids.push(tag(I.face({ points: [[a, c, z], [b, c, z], [b, d, z], [a, d, z]], outward: [0, 0, 1], along: [1, 0, 0] }), mat));
  quad(x0 - 22, x0, yS - 14, yN + 12, 0, paving);
  quad(x1, x1 + 22, yS - 14, yN + 12, 0, paving);
  quad(x0, x1, yN, yN + 12, 0, paving);
  quad(x0, x1, yS - 14, yS, 0, paving);
  quad(-140, 140, yN + 12, 78, -0.02, grass);
  quad(-400, 400, 78, 1180, -0.06, grass);
  quad(-140, x0 - 22, -30, yN + 12, -0.02, grass);
  quad(x1 + 22, 140, -30, yN + 12, -0.02, grass);

  const S = K.stage({
    solids, casters, cam, focal: FOCAL, res, fog,
    cloud: (d) => {
      const span = 1 / Math.max(0.07, d[2] + 0.07);
      return I.smoothstep(0.42, 0.78, M.fbm(d[0] * span * 0.75 + 7, span * 1.5 + 2, { octaves: 5, seed: 57 }));
    },
  });
  // The dial is lit afresh for every frame (dialAt), by the solids that can shade it: one slab for the hundred steps of
  // the stair, which keep the sun from falling into the wall and out through its openings, and nothing below the scales.
  const w = HALF - 0.52;
  S.shade = K.castersOf([
    ...casters.slice(0, dial).filter((s, k) => !solids[k].step && ![scale, K.gloom, tread].includes(solids[k].mat) && !(solids[k].pierced && k > walls)),
    tag(I.face({ points: [[-w, 0, FLOOR - 0.45], [w, 0, FLOOR - 0.45], [w, REACH, TOP - 0.45], [-w, REACH, TOP - 0.45]], outward: OVER, along: POLE }), tread),
  ]);
  engrave(S);
  return S;
};

/** Cut the scale into the marble: hours right across, quarters and five minutes along both lips, and the joints of the slabs. */
const engrave = (S) => {
  const { G } = S;
  const dial = [];
  S.hour = new Float32Array(G.w * G.h);
  S.across = new Float32Array(G.w * G.h);
  for (let i = 0; i < G.w * G.h; i++) {
    const k = G.id[i];
    if (k < 0 || S.solids[k].mat !== scale) continue;
    const g = G.p[i * 3] < 0 ? -1 : 1;
    const q = [G.p[i * 3] - g * HALF, G.p[i * 3 + 1] - CY, G.p[i * 3 + 2] - CZ];
    const s = I.dot(q, POLE) / BROAD + 0.5;
    const t = 12 + Math.atan2(q[0], -I.dot(q, OVER)) / I.deg / 15;
    dial.push(i);
    S.hour[i] = t;
    S.across[i] = s;
    // The width of one cell in hours, so a fine line greys instead of breaking up.
    const e = (j) => (j >= 0 && j < G.w * G.h && G.id[j] === k ? Math.abs(12 + Math.atan2(G.p[j * 3] - g * HALF, -I.dot([0, G.p[j * 3 + 1] - CY, G.p[j * 3 + 2] - CZ], OVER)) / I.deg / 15 - t) : 0);
    const cell = Math.max(0.004, Math.hypot(Math.max(e(i + 1), e(i - 1)), Math.max(e(i + G.w), e(i - G.w))));
    const line = (every, half) => {
      const d = Math.abs(t - every * Math.round(t / every));
      return I.clamp01((half + cell / 2 - d) / cell) * Math.min(1, (2 * half) / cell);
    };
    const lip = Math.min(s, 1 - s);
    let ink = 0.9 * line(1, 0.014);
    if (lip < 0.3) ink = Math.max(ink, 0.8 * line(0.25, 0.009));
    if (lip < 0.15) ink = Math.max(ink, 0.6 * line(1 / 12, 0.006));
    if (Math.abs(lip - 0.15) < 0.012) ink = Math.max(ink, 0.4);
    S.front.albedo[i] *= 1 - 0.85 * ink;
  }
  S.dial = Int32Array.from(dial);
};

export const light = (hours) => K.sunAt(hours, LATITUDE, DECLINATION);

const day = (hours) => {
  const { light: l, altitude } = light(hours);
  const low = I.smoothstep(26, 2, altitude);
  return { l, low, sun: mix(1.08, 0.86, low) * I.smoothstep(-0.5, 5, altitude), ambient: mix(0.3, 0.25, low), fog: mix(0.3, 0.2, low) };
};

/**
 * Light the two scales alone at exactly this hour, over a tone field drawn for hours near it: a shadow's edge may soften
 * on the paving between two keys, but on the marble it is the reading. The same light as the rest of the plate gets.
 */
export const dialAt = (S, tone, hours, { size = 2048 } = {}) => {
  const { l, sun, ambient, fog } = day(hours);
  const { p: P, n: N } = S.G;
  const shadow = I.shadowMap(null, l, { size, tris: S.shade, soft: 1.2 });
  const flat = Math.hypot(l[0], l[1]);
  for (const i of S.dial) {
    const n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]];
    const f = I.dot(n, l);
    const s = f > 0 ? f * shadow.lit([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], n) : 0;
    const sky = S.front.skylit[i] * (ambient * (0.8 + (0.5 * (n[0] * l[0] + n[1] * l[1])) / flat) + 0.2 * sun * l[2] * (1 - 0.6 * n[2]));
    // Marble takes the light at a glance as well as full on, so the lit side stays bright up the steep end of the arc.
    const level = Math.min(1.06, sky + 0.86 * sun * (s > 0 ? (s / f) * Math.pow(f, 0.6) : 0)) * S.front.albedo[i];
    let t = I.clamp01(1 - Math.pow(level, 0.8));
    t = mix(t, t * t * (3 - 2 * t), 0.75);
    const k = S.front.through[i];
    tone[i] = t * k + fog * (1 - k);
  }
  return tone;
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size, dial } = {}) => {
  const { l, low, sun, ambient, fog } = day(hours);
  const tone = K.lit(S, {
    light: l,
    sun,
    ambient,
    lamp: 0,
    fog,
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * l[0] + d[1] * l[1]);
      return mix(0.14, mix(0.72, 0.78, low), I.smoothstep(0.02, 0.2, d[2])) - 0.26 * cloud * I.smoothstep(0.02, 0.1, d[2]) - 0.1 * toward * low;
    },
  }, { size });
  return dialAt(S, tone, hours, { size: dial });
};

/** Where the shadow's edge lies on the plate, read off the finished tone between the hour marks: the hour it shows. */
export const reading = (S, tone, hours) => {
  const bins = new Map();
  const step = 1 / 120;
  for (const i of S.dial) {
    const t = S.hour[i];
    if ((hours < 12) !== (t < 12) || S.across[i] < 0.4 || S.across[i] > 0.6 || Math.abs(t - Math.round(t)) < 0.04 || Math.abs(t - hours) > 0.5) continue;
    const b = Math.round(t / step);
    const q = bins.get(b) ?? [0, 0];
    q[0] += tone[i];
    q[1]++;
    bins.set(b, q);
  }
  const row = [...bins].map(([b, [a, n]]) => [b * step, a / n]).sort((a, b) => a[0] - b[0]);
  // The edge halves the step from light to shade: the area under the row fixes it to a fraction of a bin.
  const ends = [row.slice(0, 8), row.slice(-8)].map((r) => r.reduce((a, q) => a + q[1], 0) / r.length);
  const mid = (ends[0] + ends[1]) / 2;
  const up = ends[1] > ends[0];
  for (let k = 1; k < row.length; k++) if ((row[k][1] > mid) === up) return row[k - 1][0] + ((mid - row[k - 1][1]) / (row[k][1] - row[k - 1][1])) * (row[k][0] - row[k - 1][0]);
  return NaN;
};

export const printed = K.printed;
