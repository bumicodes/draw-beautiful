import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// Rani ki Vav, the queen's stepwell at Patan in Gujarat, about the end of the eleventh century, seen from a little above
// the plain at its eastern entrance, looking west. World units are metres: x runs west from the entrance, y south, z up
// from the plain. Its date is disputed: a chronicle of about 1304 is read as 1063 and twenty years after, others put it
// at 1032. From the monument as it stands: some 65 m long, 20 m wide and 28 m deep to the bottom of the shaft; seven
// levels; a stepped corridor entered from the east, narrowing by a ledge at every storey, with buttresses where the
// pavilions cross it; gods in niches between pillarets over friezes of small figures and patterned bands, under a top
// storey of plain ashlar; a tank 9.5 m square 23 m down, and a round shaft 10 m across at the west end. Inferred here:
// the even storey of 3.3 m, where each flight and floor begins, the count of pillars, and which god stands where. Most of
// the pavilions' upper storeys are lost. Their missing pillars, beams, slabs and seat-backs are restored plainly, and only
// part of the way: the first pavilion is below the frame, the second is left without its roof, and the third stops two
// storeys up, since raised to the plain, as they may once have been, they would hide the well. The trees and the people
// are invented. The corridor lies along the sun's path in April, so morning light comes in over the entrance, catches the
// well first and works its way down and back along the stairs.

const { range, mix, rnd, tag, block, turned } = K;

export const WIDTH = 760;
export const HEIGHT = 640;
const LATITUDE = 23.86;
const DECLINATION = 11;
const EYE = [1.2, 1.0, 6.3];
const FOCAL = 486;
const HORIZON = 96;
const CENTRE = 372;

// One storey, and how the corridor is laid out going down: a flight, a floor, and again, then the tank and the well.
const H = 3.3;
const FLOORS = [[0, 5, 0, -H], [5, 8.5, -H, -H], [8.5, 17.5, -H, -3 * H], [17.5, 21.5, -3 * H, -3 * H], [21.5, 30.5, -3 * H, -5 * H], [30.5, 34.5, -5 * H, -5 * H], [34.5, 42, -5 * H, -6.6 * H]];
const TANK = [42, 51.5];
const WATER = -7 * H + 0.6;
const WELL = { x: 60, r: 5 };
const END = 55;
// Half the corridor's width at the foot of storey k, counted from the top; it narrows by a ledge at every storey, and
// again by a buttress wherever a pavilion stands.
const half = (k) => 10 - 0.62 * k;
const BUTTRESS = 1.25;
const floorAt = (x) => {
  if (x < 0) return 0;
  for (const [a, b, p, q] of FLOORS) if (x < b) return mix(p, q, (x - a) / (b - a));
  return x < TANK[1] ? WATER : -7 * H;
};

const bump = (x, z, a, b) => Math.max(0, 1 - (x / a) ** 2 - (z / b) ** 2);
const cell = (s, w) => s - w * Math.round(s / w);

const sand = { base: 0.26, tex: "stone" };
const sandPale = { base: 0.2, tex: "stone" };
const sandDark = { base: 0.42, tex: "stone" };
// Dressed blocks in courses: fine open joints, each course a little proud of or behind its neighbours.
const ashlar = { base: 0.24, tex: "stone", depth: 0.05, relief: (s, z) => {
  const row = Math.floor(z / 0.55);
  const x = s / 1.15 + 0.47 * (row & 1);
  const fz = z / 0.55 - row;
  const fx = x - Math.floor(x);
  return (fz < 0.035 || fz > 0.985 || fx < 0.014 || fx > 0.993 ? 0.018 : 0.04) + 0.01 * M.hash(Math.floor(x), row, 9);
} };
const hollow = { base: 0.74 };
const stepMat = { base: 0.2, tex: "stone" };
const STEPS = [0.22, 0.27, 0.33].map((base) => ({ base, tex: "stone" }));
const groove = { base: 0.6 };
const floorMat = { base: 0.19, tex: "paving" };
const rubble = { base: 0.3, tex: "brick" };
// The tank lies behind the third pavilion from this eye, so its water needs no reflections.
const water = { base: 0.8 };
// Carving as relief, heights in metres: a frieze of little figures, scrolls, beads, and the pierced-cloth lozenges.
const figures = { base: 0.2, depth: 0.07, relief: (s, z) => {
  const t = z - H * Math.floor(z / H);
  const k = Math.round(s / 0.26);
  const x = s - k * 0.26;
  const lean = 0.35 * (M.hash(k, 3, 7) - 0.5);
  return 0.075 * Math.sqrt(Math.max(bump(x - lean * (t - 0.3), t - 0.42, 0.07, 0.15), bump(x - lean * 0.3, t - 0.6, 0.045, 0.045)));
} };
const lozenge = { base: 0.2, depth: 0.07, relief: (s, z) => {
  const a = Math.abs(cell(s + z, 0.34));
  const b = Math.abs(cell(s - z, 0.34));
  const frame = Math.abs(cell(s, 1.36)) > 0.6;
  return frame ? 0.07 : Math.min(a, b) < 0.05 ? 0.06 : 0.008;
} };
const beads = { base: 0.16, depth: 0.06, relief: (s) => 0.06 * Math.abs(Math.cos(s * 11)) };
const leafy = { base: 0.2, depth: 0.06, relief: (s, z) => 0.06 * Math.max(0, Math.sin(s * 25 + Math.sin(z * 30) * 1.2) * Math.cos(z * 24)) + 0.02 };

const runOf = (a, b) => ({ L: Math.hypot(b[0] - a[0], b[1] - a[1]), t: I.unit([b[0] - a[0], b[1] - a[1], 0]) });

/**
 * One storey of wall from a to b (plan points), facing `d`, its foot at z: a figured plinth, gods in niches between pairs
 * of pillarets with smaller figures beside them, a patterned band and a leaning eave. `plain` leaves dressed ashlar.
 */
const storey = (out, a, b, d, z, { plain = false, seed = 1, bay = 1.75, ledge = 0.62, body = true, e0 = 0, e1 = 0 } = {}) => {
  const { L, t } = runOf(a, b);
  // Mouldings are mitred at a buttress's corners: each runs on past the end by as much as it stands out.
  const go = (profile, mat) => {
    const n = profile.length - 1;
    const run = (u, v) => {
      const k = Math.min(n - 1e-6, Math.max(0, v * n));
      const i = Math.floor(k);
      const o = mix(profile[i][0], profile[i + 1][0], k - i);
      const f = mix(-e0 * o, L + e1 * o, u);
      return [a[0] + t[0] * f + d[0] * o, a[1] + t[1] * f + d[1] * o, z + mix(profile[i][1], profile[i + 1][1], k - i)];
    };
    const side = I.dot(I.cross(t, [0, 0, 1]), [...d, 0]) > 0 ? 1 : -1;
    out.push(tag(I.patch({ at: run, side, nu: 1, nv: n }), mat, [1, n]));
  };
  const at = (f, o) => [a[0] + t[0] * f + d[0] * o, a[1] + t[1] * f + d[1] * o];
  if (plain) {
    go([[0, 0], [0, H - 0.5]], ashlar);
    go([[0, H - 0.5], [0.22, H - 0.46]], hollow);
    go([[0.22, H - 0.46], [0.26, H - 0.2], [0.1, H], [-ledge, H]], sandPale);
    return;
  }
  go([[0.34, 0], [0.34, 0.2], [0.22, 0.24]], sandPale);
  go([[0.2, 0.24], [0.2, 0.68]], figures);
  go([[0.2, 0.68], [0.32, 0.74], [0.32, 0.84]], beads);
  go([[0.32, 0.84], [0.08, 0.9], [-0.13, 0.91]], sand);
  go([[-0.12, 0.88], [-0.12, 2.38], [0.2, 2.38]], sandDark);
  const n = Math.max(1, Math.round(L / bay));
  const w = L / n;
  const yaw = Math.atan2(d[1], d[0]);
  for (const k of range(n)) {
    const m = (k + 0.5) * w;
    // The niche: two pillarets, a dark back and an arch over the god.
    const quad = (f0, f1, o, z0, z1, mat) => out.push(tag(I.face({ points: [[...at(f0, o), z + z0], [...at(f1, o), z + z0], [...at(f1, o), z + z1], [...at(f0, o), z + z1]], outward: [d[0], d[1], 0], along: t }), mat));
    quad(m - 0.36, m + 0.36, -0.08, 0.95, 2.3, hollow);
    for (const g of [-1, 1]) {
      const p = at(m + g * 0.44, 0.06);
      turned(out, [p[0], p[1], z + 0.9], [[0, 0.12, 1], [0.14, 0.12, 1], [0.2, 0.075], [0.5, 0.085], [0.55, 0.11], [0.6, 0.075], [0.95, 0.08], [1.0, 0.11], [1.08, 0.08], [1.2, 0.14, 1], [1.46, 0.15, 1]], sandPale, [7, 10]);
    }
    const g0 = at(m, 0.06);
    K.statue(out, g0[0], g0[1], z + 0.94, 1.18, seed + k, { yaw, mats: [sandPale, sand] });
    if (w > 1.3) for (const g of [-1]) {
      const p = at(m + (g * w) / 2, 0.0);
      K.statue(out, p[0], p[1], z + 0.92, 1.0, seed + k * 3 + 400, { yaw, mats: [sand, sandPale] });
    }
  }
  go([[0.2, 2.36], [0.2, 2.62]], leafy);
  go([[0.2, 2.62], [0.55, 2.54]], hollow);
  go([[0.55, 2.54], [0.58, 2.64], [0.3, 2.8], [0.12, 2.84]], sandPale);
  go([[0.12, 2.82], [0.12, 3.18]], lozenge);
  go([[0.12, 3.18], [0.24, 3.2], [0.24, H], [-ledge - 0.1, H]], sandPale);
};

/** A carved pillar: a stepped square foot, a moulded shaft, and a bracket capital reaching under the beams. */
const pillar = (out, x, y, z, h, w = 0.3) => {
  const b = (k, z0, z1, mat = sandPale) => block(out, x - w * k, x + w * k, y - w * k, y + w * k, z + z0, z + z1, mat);
  b(1.25, 0, 0.16);
  b(1.05, 0.16, 0.5, sand);
  b(0.86, 0.5, 1.05);
  const r = w * 0.86;
  const s = h - 1.05 - 0.62;
  turned(out, [x, y, z + 1.05], [[0, r, 1], [s * 0.3, r * 0.96, 1], [s * 0.34, r * 1.16], [s * 0.42, r * 0.9, 1], [s * 0.62, r * 0.86, 1], [s * 0.67, r * 1.18], [s * 0.74, r * 0.84], [s * 0.86, r * 1.0], [s * 0.92, r * 1.35], [s, r * 1.2, 1]], sandPale, [10, 14]);
  b(1.2, h - 0.62, h - 0.46);
  block(out, x - w * 2.1, x + w * 2.1, y - w * 0.7, y + w * 0.7, z + h - 0.46, z + h - 0.28, sand);
  block(out, x - w * 0.7, x + w * 0.7, y - w * 2.3, y + w * 2.3, z + h - 0.46, z + h - 0.28, sand);
};

/** A pavilion across the corridor from x0 to x1: `n` storeys of pillars on the floor at z, each under beams and a slab. */
const pavilion = (out, x0, x1, z, n, { open = false, rows = 2 } = {}) => {
  for (const k of range(n)) {
    const foot = z + k * H;
    const level = Math.round(-foot / H) - 1;
    const W = half(level) - BUTTRESS;
    const cols = [0.16, 0.5, 0.86].flatMap((f) => [-f * W, f * W]);
    const top = foot + H;
    const beam = 0.34;
    for (const r of range(rows)) {
      const x = mix(x0 + 0.45, x1 - 0.45, r / (rows - 1));
      for (const y of cols) pillar(out, x, y, foot, H - beam);
      block(out, x - 0.26, x + 0.26, -W, W, top - beam - 0.28, top - 0.02, sand);
      out.push(tag(I.face({ points: [[x - 0.27, -W, top - beam - 0.24], [x - 0.27, W, top - beam - 0.24], [x - 0.27, W, top - 0.04], [x - 0.27, -W, top - 0.04]], outward: [-1, 0, 0], along: [0, 1, 0] }), leafy));
    }
    if (!open) for (const y of cols) block(out, x0 + 0.3, x1 - 0.3, y - 0.22, y + 0.22, top - beam - 0.26, top - 0.04, sand);
    if (open && k === n - 1) continue;
    // The floor of the storey above: a slab, its eave toward the stairs, and a leaning seat-back (kakshasana) along the edge.
    block(out, x0, x1, -W - 0.1, W + 0.1, top - 0.06, top + 0.14, floorMat);
    for (const [x, g] of [[x0, -1], [x1, 1]]) {
      K.sweep(out, [x, -W, top], [x, W, top], [g, 0], [[0.5, -0.34], [0.54, -0.24], [0.2, -0.02], [0, 0.04]], sandPale);
      out.push(tag(I.face({ points: [[x + g * 0.5, -W, top - 0.34], [x + g * 0.5, W, top - 0.34], [x, W, top - 0.2], [x, -W, top - 0.2]], outward: [0, 0, -1], along: [0, 1, 0] }), hollow));
      const lean = [[0, 0.1], [0.02, 0.3], [0.2, 0.78]];
      K.sweep(out, [x, -W, top], [x, W, top], [g, 0], lean, figuresAt(top + 0.1));
      K.sweep(out, [x, -W, top], [x, W, top], [g, 0], [[0.2, 0.78], [0.1, 0.84], [0.02, 0.8], [-0.12, 0.3], [-0.12, 0.1]], sandDark);
    }
  }
};
const figuresAt = (z0) => ({ base: 0.18, depth: 0.06, relief: (s, z) => 0.065 * Math.sqrt(Math.max(bump(cell(s, 0.3), z - z0 - 0.3, 0.085, 0.2), bump(cell(s, 0.3), z - z0 - 0.54, 0.05, 0.05))) });

export const scene = ({ res = 2 } = {}) => {
  const cam = I.perspective({ eye: EYE, target: [60, EYE[1], EYE[2]], scale: FOCAL / (60 - EYE[0]), offset: [CENTRE, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0035, height: 9, floor: -20, haze: 0.0026, start: 26 });
  const solids = [];

  // The side walls, stepping in storey by storey and at each pavilion, only where they stand clear of the stairs.
  const plan = [[-1, 4.6, 0], [4.6, 8.9, 1], [8.9, 17.1, 0], [17.1, 21.9, 1], [21.9, 30.1, 0], [30.1, 34.9, 1], [34.9, 51, 0], [51, END, 1]];
  for (const k of range(7)) {
    const z = -(k + 1) * H;
    const w = half(k);
    for (const [i, [a, b, pier]] of plan.entries()) {
      if (z + H < floorAt(b) + 0.2) continue;
      const W = w - (pier ? BUTTRESS : 0);
      const o = { plain: k === 0, ledge: 0.64 };
      for (const g of [-1, 1]) {
        const seed = k * 300 + i * 40 + (g > 0 ? 17 : 0);
        storey(solids, [a, g * W], [b, g * W], [0, -g], z, { ...o, seed, e0: pier, e1: pier });
        // The buttress's end toward the entrance, and the one toward the well for its shadow.
        if (pier) {
          storey(solids, [a, g * (w + 0.1)], [a, g * W], [-1, 0], z, { ...o, seed: seed + 9, bay: 1.3, e1: 1, ledge: 0 });
          block(solids, b - 0.05, b, g * W, g * (w + 0.7), z, z + H, sandPale);
          block(solids, a, b, g * (W + 0.02), g * (w + 0.7), z + H - 0.06, z + H - 0.001, sand);
        }
      }
    }
  }

  // The stairs and the floors between them.
  for (const [a, b, p, q] of FLOORS) {
    const W = half(Math.max(0, Math.floor(-q / H - 0.01))) + 2.2;
    if (p === q) {
      block(solids, a, b, -W, W, p - 0.5, p, floorMat);
      continue;
    }
    const n = Math.round((p - q) / 0.22);
    for (const k of range(n)) {
      const x = mix(a, b, k / n);
      const z = mix(p, q, (k + 1) / n);
      const e = mix(a, b, (k + 1) / n);
      block(solids, x, e + 0.02, -W, W, z - 0.5, z, STEPS[Math.floor(3 * rnd(k, 77 + a))]);
      // A groove cut along each nosing; from above and behind, a riser hides the back of the tread but never this.
      solids.push(tag(I.face({ points: [[e - 0.08, -W, z + 0.004], [e - 0.02, -W, z + 0.004], [e - 0.02, W, z + 0.004], [e - 0.08, W, z + 0.004]], outward: [0, 0, 1], along: [0, 1, 0] }), groove));
    }
  }
  // Round the tank a narrow walk and three stone kerbs.
  for (const k of range(3)) for (const g of [-1, 1]) block(solids, TANK[0] - 0.2, TANK[1], g * (4.7 + k * 0.5), g * 8, -7 * H, -6.6 * H - (2 - k) * 0.3, stepMat);

  pavilion(solids, 17.5, 21.5, -3 * H, 1, { open: true });
  pavilion(solids, 30.5, 34.5, -5 * H, 2);
  pavilion(solids, 51.5, 54.8, -7 * H, 5);

  // The end wall, and the well beyond it: a round shaft open toward the stairs, carved in rings to its foot.
  for (const g of [-1, 1]) for (const k of range(7)) storey(solids, [END, g * 10.6], [END, g * 4.2], [-1, 0], -(k + 1) * H, { plain: k < 2, seed: 5000 + k * 20 + g, ledge: 0 });
  const facets = 15;
  const angle = (i) => mix(-2.15, 2.15, i / facets);
  for (const k of range(6)) for (const i of range(facets)) {
    const r = WELL.r + 0.25 - 0.12 * k;
    const p = (a) => [WELL.x + r * Math.cos(a), r * Math.sin(a)];
    const m = angle(i + 0.5);
    storey(solids, p(angle(i)), p(angle(i + 1)), [-Math.cos(m), -Math.sin(m)], -(k + 1) * H, { plain: k === 0, seed: 6000 + k * 40 + i, ledge: 0.12, bay: 1.5 });
  }

  // The paving that closes the corners between the round shaft and its square setting.
  solids.push(tag(I.patch({ at: (u, v) => {
    const a = mix(-2.16, 2.16, u);
    const c = Math.cos(a);
    const q = Math.sin(a);
    const o = mix(WELL.r + 0.3, Math.min((c > 0 ? 5.4 : 5) / Math.max(1e-3, Math.abs(c)), 10.5 / Math.max(1e-3, Math.abs(q))), v);
    return [WELL.x + o * c, o * q, 0.06];
  }, side: -1, nu: 60, nv: 3 }), sand, [90, 4]));
  for (const g of [-1, 1]) block(solids, END, WELL.x - 2.8, g * 4.3, g * 5.4, -0.4, 0.06, sand);

  // The plain round the cutting, a low stone kerb behind the shaft, and trees out toward the river.
  const soil = { base: 0.3, tex: "earth" };
  const ground = (x0, x1, y0, y1, mesh) => solids.push(tag(I.patch({ at: (u, v) => [mix(x0, x1, u), mix(y0, y1, v), -0.015], nu: 4, nv: 4 }), soil, mesh));
  for (const g of [-1, 1]) {
    // Earth behind the masonry, so no chink between two courses shows the sky.
    solids.push(tag(I.face({ points: [[-1, g * 11.2, -24], [66, g * 11.2, -24], [66, g * 11.2, -0.1], [-1, g * 11.2, -0.1]], outward: [0, -g, 0], along: [1, 0, 0] }), hollow));
    ground(-1, 700, g > 0 ? 10.6 : -500, g > 0 ? 500 : -10.6, [60, 40]);
  }
  ground(65.6, 2500, -900, 900, [60, 40]);
  block(solids, 65.3, 66, -10.9, 10.9, -0.2, 0.42, sandPale);
  block(solids, END, 66, 5.3, 10.5, -0.5, 0.05, sand);
  block(solids, END, 66, -10.5, -5.3, -0.5, 0.05, sand);

  for (const [x, y, h, w, q] of [[44, 23, 9.5, 5, 13], [40, -25.5, 11, 5.6, 14], [26, 33, 9, 5, 15], [78, 15, 10, 5, 1], [90, -15, 13, 7, 2], [98, -22, 11, 6, 3], [104, 30, 13, 7, 4], [116, -40, 12, 7, 5], [128, 8, 11, 6.5, 6], [60, 27, 9, 4.6, 8], [66, -29, 10, 5, 9], [134, -14, 13, 7, 10], [140, 46, 13, 7, 11], [150, -58, 14, 8, 12]]) K.tree(solids, x, y, 0, h, w, q * 23, { clear: 0.28, near: x < 50, far: x > 125 });

  for (const k of range(34)) K.tree(solids, mix(230, 430, rnd(k, 731)), mix(-330, 330, (k + rnd(k, 732)) / 34), 0, mix(9, 14, rnd(k, 733)), mix(7, 11, rnd(k, 734)), 400 + k, { clear: 0.12, far: true });

  // Women come down for water, and a few who sit and talk on the floors.
  const put = (x, y, yaw, seed, o = {}) => K.person(solids, x, y, yaw, seed, { z: floorAt(x) - (o.step ? 0.11 : 0), near: x < 30, laden: 0.6, ...o });
  // Seeds whose person, by the kit's own rules, is a woman with a water pot on her head; every third is anyone, unladen.
  const pots = range(900).filter((k) => rnd(k, 2) > 0.55 && rnd(k, 3) < 0.6 && rnd(k, 12) > 0.4);
  for (const k of range(34)) {
    const x = mix(9, 41, Math.pow(rnd(k, 701), 0.9));
    const y = mix(-6.2, 6.2, rnd(k, 702)) * mix(1, 0.75, x / 42);
    put(x, y, (rnd(k, 703) > 0.45 ? 0 : Math.PI) + (rnd(k, 704) - 0.5) * 0.7, k % 3 === 2 ? 800 + k : pots[k * 5], { step: true, carry: k % 3 === 2 ? "" : "offering" });
  }
  for (const k of range(14)) K.person(solids, mix(24, 63, rnd(k, 711)), (k % 2 ? 1 : -1) * mix(11.6, 16, rnd(k, 712)), rnd(k, 713) * 6.28, k % 3 ? 900 + k : pots[k * 4 + 2], { z: 0, near: false, laden: 0.6, carry: k % 3 ? "" : "offering" });

  // Close to the eye a cell's (u, v) can round to just outside the surface; hold it inside.
  for (const s of solids) {
    const { point } = s;
    s.point = (u, v) => point(I.clamp01(u), I.clamp01(v));
  }
  // What is too far off or too small to throw a shadow anyone could see is left out of the shadow map: the trees on the
  // horizon, and the figures and pillarets at the far end.
  const casters = solids.filter((s) => {
    const x = s.point(0.5, 0.5)[0][0];
    return s.normal || (x < 200 && (x < 38 || x > 66 || s.mesh[0] > 8 || s.mesh[1] === 1));
  });
  solids.push(tag(I.face({ points: [[TANK[0] - 0.2, -8, WATER], [END, -8, WATER], [END, 8, WATER], [TANK[0] - 0.2, 8, WATER]], outward: [0, 0, 1], along: [0, 1, 0] }), water));
  return K.stage({
    solids, casters, cam, focal: FOCAL, res, fog,
    cloud: (d) => {
      const span = 1 / Math.max(0.06, d[2] + 0.06);
      return I.smoothstep(0.46, 0.8, M.fbm(d[1] * span * 0.8 + 3, span * 0.9 + 9, { octaves: 5, seed: 35 }));
    },
    // Deep in the cutting only a strip of sky is seen.
    shelter: (p) => (p[2] >= -0.2 ? 1 : mix(1, 0.5, I.smoothstep(0, -20, p[2]))),
  });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { altitude, light: l } = K.sunAt(hours, LATITUDE, DECLINATION);
  // x runs west and y south.
  const light = [-l[0], -l[1], l[2]];
  const low = I.smoothstep(24, 2, altitude);
  return K.lit(S, {
    light,
    sun: mix(0.88, 1.02, I.smoothstep(60, 35, altitude)) * I.smoothstep(-0.5, 7, altitude),
    ambient: mix(0.34, 0.27, low),
    lamp: 0,
    fog: mix(0.2, 0.26, low),
    sky: (d, cloud) => {
      const toward = Math.max(0, d[0] * light[0] + d[1] * light[1]);
      return mix(0.12, mix(0.5, 0.6, low), I.smoothstep(0, 0.22, d[2])) - 0.13 * cloud - 0.08 * toward * low;
    },
  }, { size });
};

export const printed = K.printed;
