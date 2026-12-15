import * as I from "../../kit/intaglio.mjs";
import * as M from "../../kit/mezzotint.mjs";
import * as K from "../../kit/scenery.mjs";

// The Golden Lotus Tank of the Meenakshi temple, Madurai, about 1705, imagined on the night of Karthigai, the feast of
// lamps at the full moon of November or December. The eye is on the steps at the tank's north side, looking south. World
// units are metres: x points north, toward the eye, y west, z up from the water. The tank is 49 m from east to west and
// 33 m across, as it is mapped today, and the south gopuram stands 22 m beyond it, its middle 20 m west of the tank's: 52 m
// high, nine storeys crowded with stucco figures under a barrel vault. The striped steps, the low eave and the plain wall
// set back over it follow Linnaeus Tripe's photograph of 1858. The gilded lamp pillar and the golden lotus that stand in
// the water now are not in it, so they are left out. Lamps are reported round this tank at Karthigai in our day; that they
// were set here in 1705 is a guess. In this season the sun goes down south of west, behind the tower, whose north face it
// never lights; the full moon, rising as it sets, does.

const { range, mix, rnd, tag, block, turned } = K;

export const WIDTH = 760;
export const HEIGHT = 620;
const LATITUDE = 9.92;
const DECLINATION = -20;
const EYE = [75.4, 1, 5.9];
const FOCAL = 540;
const HORIZON = 446;
const CENTRE = 392;

// The water's south edge, its width from south to north, and half its length from east to west.
const SOUTH = 36;
const ACROSS = 33.4;
const HALF = 24.5;
// The middle of the gopuram, and how far the east and west sides run back past the eye.
const TOWER = [SOUTH - 33, 20];
const NEAR = SOUTH + ACROSS + 4;
const STEPS = 9;
const RISE = 0.46;
const RUN = 0.62;
const DECK = STEPS * RISE;
const BACK = STEPS * RUN;

const plaster = { base: 0.1, tex: "stucco" };
const stone = { base: 0.2, tex: "stone" };
const dark = { base: 0.5, tex: "stone" };
const gloom = { base: 0.78 };
const lime = { base: 0.2, tex: "stucco" };
const redAndWhite = { base: 0.2, tex: "bands" };
const petal = { base: 0.02, thin: 0.3 };
const pad = { base: 0.56 };
const water = { base: 0.5, water: true };


export const scene = ({ res = 2 } = {}) => {
  const cam = I.perspective({ eye: EYE, target: [0, EYE[1], EYE[2]], scale: FOCAL / EYE[0], offset: [CENTRE, HORIZON], width: WIDTH, height: HEIGHT });
  const fog = M.heightFog({ eye: EYE, density: 0.0035, height: 6, haze: 0.0011, start: 40 });
  const lamps = [];
  const solids = [];
  const lampAt = (x, y, z, power = 1, r = 0.085) => {
    K.turned(solids, [x, y, z], [[0, r * 0.7, 1], [r * 0.8, r * 1.5, 1]], K.clay, [8, 2]);
    K.turned(solids, [x, y, z + r * 0.8], [[0, r * 0.5, 1], [r * 0.9, r * 0.95], [r * 2, r * 0.5], [r * 3.4, 0, 1]], K.flame, [8, 6]);
    lamps.push([x, y, z + r * 2.5, power]);
  };

  // The south gopuram, its north face toward the tank, and a lamp in the window of each storey.
  const tower = K.gopuram({ storeys: 9, base: 10.5, cx: 0, first: 5.35, ratio: 0.905, wide: [16.2, 8.3], deep: [10.6, 4.8], bend: 0.82, crowd: true, sides: true, finial: 1.5 });
  for (const s of K.moved(tower, [TOWER[0], TOWER[1], DECK])) solids.push(s);
  for (let i = 0, z = 10.5, h = 5.35; i < 9; i++, z += h, h *= 0.905) lampAt(TOWER[0] + mix(10.6, 4.8, Math.pow((z - 10.5) / 33.4, 0.82)) + 1.3, TOWER[1], DECK + z + 0.45, 2.6, 0.16);

  // The colonnade round the tank: three sides of it, stone piers with bracket capitals under a deep lintel and parapet.
  const TOP = DECK + 4.5;
  const pier = (x, y, along) => {
    const w = 0.3;
    const r = (a, b, k) => block(solids, x - w * k, x + w * k, y - w * k, y + w * k, DECK + a, DECK + b, stone);
    r(0, 0.7, 1.15);
    r(0.7, 1.6, 0.85);
    r(1.6, 2.1, 1.1);
    r(2.1, 3.0, 0.82);
    r(3.0, 3.4, 1.12);
    r(3.4, 3.7, 0.8);
    const b = along === "y" ? [0.42, 1.15] : [1.15, 0.42];
    block(solids, x - b[0], x + b[0], y - b[1], y + b[1], DECK + 3.95, TOP, stone);
    block(solids, x - b[0] * 0.8, x + b[0] * 0.8, y - b[1] * 0.6, y + b[1] * 0.6, DECK + 3.7, DECK + 3.95, stone);
  };
  const yE = HALF + BACK;
  const xS = SOUTH - BACK;
  const parapet = (x0, x1, y0, y1) => {
    block(solids, x0, x1, y0, y1, TOP, TOP + 0.45, dark);
    block(solids, x0, x1, y0, y1, TOP + 0.45, TOP + 0.8, plaster);
  };
  // South side.
  const bays = 21;
  for (const k of range(bays + 1)) {
    const y = mix(-yE - 0.6, yE + 0.6, k / bays);
    pier(xS - 0.6, y, "y");
    block(solids, xS - 4.3, xS - 3.8, y - 0.25, y + 0.25, DECK, TOP, dark);
  }
  block(solids, xS - 8.4, xS, -yE - 9, yE + 9, DECK - 0.3, DECK, stone);
  block(solids, xS - 8.4, xS - 8, -yE - 9, yE + 9, DECK, TOP, dark);
  parapet(xS - 9, xS - 0.2, -yE - 9, yE + 9);
  K.sweep(solids, [xS - 0.2, -yE, TOP + 0.35], [xS - 0.2, yE, TOP + 0.35], [1, 0], [[1.0, -0.42], [1.02, -0.3], [0.55, -0.08], [0, 0.12]], dark);
  solids.push(tag(I.face({ points: [[xS + 0.8, -yE, TOP - 0.07], [xS + 0.8, yE, TOP - 0.07], [xS - 0.3, yE, TOP + 0.02], [xS - 0.3, -yE, TOP + 0.02]], outward: [0, 0, -1], along: [0, 1, 0] }), gloom));
  // A plain high wall set back behind the colonnade's roof.
  block(solids, xS - 7.6, xS - 7, -yE - 9, yE + 9, TOP, TOP + 2.1, lime);
  block(solids, xS - 7.75, xS - 6.85, -yE - 9, yE + 9, TOP + 2.1, TOP + 2.3, plaster);
  // East and west sides, running back past the eye.
  for (const g of [-1, 1]) {
    const Y = (d) => g * (yE + d);
    for (const k of range(16)) {
      const x = xS + 1.8 + k * 3.1;
      pier(x, Y(0.6), "x");
      block(solids, x - 0.25, x + 0.25, Y(3.8), Y(4.3), DECK, TOP, dark);
    }
    block(solids, xS, NEAR, Y(0), Y(8.4), DECK - 0.3, DECK, stone);
    block(solids, xS, NEAR, Y(8), Y(8.4), DECK, TOP, dark);
    parapet(xS, NEAR, Y(0.2), Y(9));
    K.sweep(solids, [xS, Y(0.2), TOP + 0.35], [NEAR, Y(0.2), TOP + 0.35], [0, -g], [[1.0, -0.42], [1.02, -0.3], [0.55, -0.08], [0, 0.12]], dark);
  }

  // The steps, risers striped in lime white and red ochre, down to the water and below it.
  for (const k of range(STEPS)) {
    const z = k * RISE;
    const d = k * RUN;
    const riser = (points, outward, along) => solids.push(tag(I.face({ points, outward, along }), redAndWhite));
    riser([[SOUTH - d, -HALF - d, z], [SOUTH - d, HALF + d, z], [SOUTH - d, HALF + d, z + RISE], [SOUTH - d, -HALF - d, z + RISE]], [1, 0, 0], [0, 1, 0]);
    solids.push(tag(I.face({ points: [[SOUTH - d - RUN, -HALF - d - RUN, z + RISE], [SOUTH - d - RUN, HALF + d + RUN, z + RISE], [SOUTH - d, HALF + d, z + RISE], [SOUTH - d, -HALF - d, z + RISE]], outward: [0, 0, 1], along: [0, 1, 0] }), stone));
    for (const g of [-1, 1]) {
      const y = g * (HALF + d);
      riser([[SOUTH - d, y, z], [NEAR, y, z], [NEAR, y, z + RISE], [SOUTH - d, y, z + RISE]], [0, -g, 0], [1, 0, 0]);
      solids.push(tag(I.face({ points: [[SOUTH - d, y, z + RISE], [NEAR, y, z + RISE], [NEAR, y + g * RUN, z + RISE], [SOUTH - d - RUN, y + g * RUN, z + RISE]], outward: [0, 0, 1], along: [1, 0, 0] }), stone));
    }
  }

  // Lamps in rows: on every third step, along the edge of the floor, and under the colonnade's eaves.
  for (const k of [1, 4, 7]) {
    const d = k * RUN + 0.3;
    const z = (k + 1) * RISE;
    for (let y = -HALF - d + 0.6; y < HALF + d; y += 1.25) if (rnd(Math.round(y * 9), k) > 0.1) lampAt(SOUTH - d, y, z, 1);
    for (const g of [-1, 1]) for (let x = SOUTH + 1; x < SOUTH + ACROSS; x += 1.4) if (rnd(Math.round(x * 9), k + g) > 0.12) lampAt(x, g * (HALF + d), z, 1);
  }
  for (const k of range(bays)) lampAt(xS - 1.6, mix(-yE, yE, (k + 0.5) / bays), DECK + 3.35, 7, 0.13);
  for (const g of [-1, 1]) for (const k of range(16)) lampAt(xS + 3.4 + k * 3.1, g * (yE + 1.6), DECK + 3.35, 7, 0.13);

  const lotus = (x, y, z, s, mat) => {
    for (const [n, open, len] of [[10, 1.12, 1], [9, 0.72, 0.98], [7, 0.34, 0.86]]) for (const k of range(n)) {
      const a = ((k + (n % 2) * 0.5) / n) * I.TAU;
      const c = [Math.cos(a), Math.sin(a)];
      solids.push(tag(I.patch({ at: (u, v) => {
        const w = 0.27 * Math.sin(Math.PI * Math.pow(v, 0.75)) * (u - 0.5) * 2;
        const th = open * (0.5 + 0.6 * v);
        const r = 0.16 + len * v * Math.sin(th);
        const h = len * v * Math.cos(th) + 0.25 * w * w;
        return [x + s * (c[0] * r - c[1] * w), y + s * (c[1] * r + c[0] * w), z + s * h];
      }, nu: 4, nv: 6 }), mat, [5, 7]));
    }
  };
  // Lotus leaves and flowers on the water, gathered in drifts, and clay lamps set afloat among them.
  let leaves = 0;
  for (let k = 0; leaves < 250 && k < 4000; k++) {
    const x = mix(SOUTH + 0.6, SOUTH + 27, rnd(k, 601));
    const y = mix(-23.9, 23.9, rnd(k, 602));
    if (M.fbm(x / 7, y / 7, { octaves: 2, seed: 81 }) < 0.55) continue;
    leaves++;
    const r = 0.28 + 0.28 * rnd(k, 603);
    const a0 = rnd(k, 604) * I.TAU;
    solids.push(tag(I.face({ points: range(15).map((i) => {
      const a = a0 + mix(0.2, I.TAU - 0.2, i / 14);
      return [x + r * Math.cos(a), y + r * Math.sin(a), 0.03 + 0.02 * rnd(k, 605)];
    }).concat([[x, y, 0.03]]), outward: [0, 0, 1], along: [1, 0, 0] }), pad));
    if (rnd(k, 606) > 0.8) lotus(x + r * 0.5, y, 0.12, 0.34, petal);
  }
  for (const k of range(46)) {
    const x = mix(SOUTH + 2, SOUTH + 25, rnd(k, 611));
    lampAt(x, mix(-21, 21, rnd(k, 612)), 0.05, 1.6, 0.1);
  }

  // People: bathers and worshippers on the steps, a crowd behind the pillars, some sitting by the water.
  const on = (x, y, yaw, seed, z) => K.person(solids, x, y, yaw, seed, { z, near: x > 34 });
  for (const k of range(84)) {
    const s = Math.floor(rnd(k, 620) * STEPS);
    on(SOUTH - s * RUN - 0.3, mix(-HALF, HALF, rnd(k, 621)), (rnd(k, 622) - 0.5) * 2, 4000 + k, (s + 1) * RISE);
  }
  for (const k of range(60)) on(xS - 1.2 - 5 * rnd(k, 630), mix(-yE, yE, rnd(k, 631)), rnd(k, 632) * 6.28, 4200 + k, DECK);
  for (const g of [-1, 1]) for (const k of range(30)) {
    const s = Math.floor(rnd(k, 640 + g) * (STEPS + 3));
    on(SOUTH + 1 + 28 * rnd(k, 641 + g), g * (HALF + s * RUN + 0.3), -g * Math.PI * 0.5 + (rnd(k, 642 + g) - 0.5) * 1.4, 4400 + k * 2 + g, Math.min(STEPS, s + 1) * RISE);
  }

  // Neem, pipal and tamarind in the gardens beyond the court, standing apart, with coconut palms and a palmyra.
  for (const [x, y, h, w, q, clear] of [[-6, -34, 19, 5.6, 3, 0.42], [4, -21, 16.5, 4.4, 5, 0.46], [-16, -10, 19, 5, 7, 0.44], [-4, 47, 18, 5, 9, 0.45]]) K.tree(solids, x, y, DECK, h, w, q * 19, { clear, near: true });
  for (const [x, y, h] of [[2, -27.5, 18], [8, -8.5, 15.5], [-12, -2, 20]]) {
    const one = [];
    K.palm(one, 0, 0, h, Math.round(x * 3 + y + 260));
    solids.push(...K.moved(one, [x, y, DECK]));
  }
  K.palmyra(solids, -3, -14.5, 17.5, 41, DECK);
  K.palmyra(solids, 1, 42.5, 16, 43, DECK);
  // The outer wall the gateway stands in.
  for (const [a, b] of [[-70, TOWER[1] - 15.5], [TOWER[1] + 15.5, 90]]) block(solids, TOWER[0] - 4, TOWER[0] - 1, a, b, DECK, DECK + 7.5, dark);

  const casters = solids.filter((s) => s.mat !== K.flame && s.mat !== K.clay);
  solids.push(tag(I.face({ points: [[SOUTH - 0.2, -HALF - 0.2, 0], [SOUTH + ACROSS, -HALF - 0.2, 0], [SOUTH + ACROSS, HALF + 0.2, 0], [SOUTH - 0.2, HALF + 0.2, 0]], outward: [0, 0, 1], along: [0, 1, 0] }), water));
  return K.stage({
    solids, casters, cam, focal: FOCAL, res, fog, lamps, reach: 4.2, mirror: [0.36, 0.62], streak: 13,
    cloud: (d) => {
      const span = 1 / Math.max(0.05, d[2] + 0.05);
      return I.smoothstep(0.45, 0.78, M.fbm(d[1] * span * 1.1 + 5, span * 1.7 + 2, { octaves: 5, seed: 47 }));
    },
    shelter: (p, m) => {
      if (m === K.flame || p[2] > TOP || p[2] < DECK - 0.1) return 1;
      const inside = Math.max(xS - 0.6 - p[0], Math.abs(p[1]) - yE - 0.6);
      return p[0] < xS - 10 || inside <= 0 ? 1 : Math.max(0.22, Math.exp(-inside / 2.2));
    },
    ripple: (x, y) => {
      const far = I.smoothstep(SOUTH + 30, SOUTH + 4, x);
      return [0.011 * mix(1, 0.75, far) * (M.fbm(x * 2.1, y * 0.8, { octaves: 3, seed: 91 }) - 0.5) * 2, 0.005 * (M.fbm(x * 1.4, y * 1.2, { octaves: 2, seed: 92 }) - 0.5) * 2];
    },
  });
};

/** The tone of the plate at a solar time, before the grain. */
export const toneAt = (S, hours, { size } = {}) => {
  const { altitude, light: l } = K.sunAt(hours, LATITUDE, DECLINATION);
  // Below the horizon the sun hands over to the full moon, which stands opposite it all night.
  const moon = K.sunAt(hours - 12, LATITUDE, -DECLINATION);
  const byMoon = altitude < -3;
  const m = byMoon ? moon.light : l;
  const light = [m[1], -m[0], m[2]];
  const day = I.smoothstep(-11, 7, altitude);
  const dusk = I.smoothstep(22, 2, altitude);
  const lamp = I.smoothstep(5, -7, altitude);
  return K.lit(S, {
    light,
    sun: byMoon ? 0.5 * I.smoothstep(-3, -10, altitude) * I.smoothstep(1, 14, moon.altitude) : 1.1 * I.smoothstep(-0.6, 7, altitude),
    ambient: mix(0.13, mix(0.72, 0.5, dusk), day),
    lamp: 0.95 * lamp,
    fog: mix(0.8, mix(0.08, 0.16, dusk), day),
    deep: mix(0.96, 0.72, day),
    sky: (d, cloud) => {
      // The sun goes down at the right, behind the tower; the light drains out of the sky from the left and the zenith.
      const west = I.smoothstep(-0.5, 0.55, d[1]);
      const high = I.smoothstep(0, 0.42, d[2]);
      const lightSky = mix(mix(0.12, 0.02, west * dusk), mix(0.56, 0.6, dusk), high) - 0.15 * cloud * (1 - 0.4 * high);
      const night = mix(0.74, 0.9, high) - 0.3 * west * west * (1 - high);
      let t = mix(night, lightSky, I.smoothstep(-14, 3, altitude));
      // Stars, once it is dark enough for them.
      const a = Math.floor((d[1] / -d[0]) * 1180);
      const b = Math.floor((d[2] / -d[0]) * 1180);
      if (altitude < -6 && M.hash(a, b, 88) > 0.99935) t -= 0.95 * M.hash(b, a, 89) * I.smoothstep(-6, -14, altitude) * I.smoothstep(0.04, 0.2, d[2]);
      return t;
    },
    bloom: { threshold: 0.78, r: 8, strength: 0.16 + 0.3 * lamp },
  }, { size });
};

export const printed = K.printed;
