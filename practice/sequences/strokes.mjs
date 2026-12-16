// Special shots are loaded only by sequences that select them. Sole and
// string landmarks use the 512-unit SVG canvas. Time zero is racket contact.
import { ease, lerp } from '../drill-motion.mjs?v=advanced1';

const ready = { 0: [269, 506, 0.196], 3: [264, 489, 0.16] };
export function stroke({ base, anchor = ready[base], hit, soles, strings, scales, transitions, tilt, height, reach, poseTurn = {} }) {
  const [x, y, z] = anchor;
  const unit = (id) => 1.17 * (id === base ? z : scales[id]);
  const rx = (soles[base][0] - x) * unit(base),
    ry = (soles[base][1] - y) * unit(base);
  // One shoe registration, shared by placement and flight. Do not also
  // apply the centre-of-stance offsets from the artwork manifest.
  const [sx, sy] = soles[hit];
  return {
    contact: [rx + (strings[0] - sx) * unit(hit), (sy - strings[1]) * unit(hit) - ry],
    sample(t, lean, stretch) {
      let pose = base,
        previous,
        alpha = 1;
      // A local transition list lets one action include extra intermediates.
      for (const [mid, width, id] of transitions) {
        if (t < mid - width / 2) break;
        previous = pose;
        pose = id;
        alpha = ease((t - mid) / width + 0.5);
      }
      return {
        pose,
        previous,
        alpha,
        flip: 1,
        tilt: 0,
        stretch: 1,
        lift: 0,
        placement(id) {
          const [px, py] = soles[id];
          const calibrated = tilt && t >= tilt[0][0];
          const a = calibrated ? lerp(t, tilt) * (id === hit ? reach[0] : (poseTurn[id] ?? 1)) : lean;
          const h = calibrated ? 1 + (lerp(t, height) - 1) * (id === hit ? reach[1] : 1) : stretch;
          const foot = 'translate(' + rx + ' ' + ry + ') ';
          const turn = 'rotate(' + a + ') scale(1 ' + h + ') ';
          return (
            (calibrated ? foot + turn : turn + foot) +
            'scale(' +
            unit(id) +
            ') translate(' +
            -px +
            ' ' +
            -py +
            ')'
          );
        },
      };
    },
  };
}

export const tealBackhand = stroke({
  base: 0,
  hit: 19,
  soles: { 0: [149, 506], 19: [200, 496] },
  strings: [115, 295],
  scales: { 19: 0.19681 },
  transitions: [
    [-0.325, 0.068, 19],
    [0.405, 0.083, 0],
  ],
  tilt: [
    [-2.05, 0],
    [-1.39, -2.7],
    [-0.82, -1.9],
    [-0.36, -4.7],
    [-0.02, 0],
    [0.08, 0],
    [0.4, -2.4],
    [0.78, 0],
    [1.25, 1.1],
    [1.96, 0],
  ],
  height: [
    [-1.16, 1],
    [-0.4, 0.956],
    [-0.01, 1],
    [0.11, 1],
    [0.47, 0.973],
    [0.89, 1],
  ],
  reach: [0.57, 0.48],
});

export const blueBackhand = stroke({
  base: 3,
  hit: 20,
  soles: { 3: [382, 490], 20: [336, 496] },
  strings: [402, 260],
  scales: { 20: 0.16112 },
  transitions: [
    [-0.215, 0.13, 20],
    [0.31, 0.13, 3],
  ],
});

export const tealOverhead = stroke({
  base: 0,
  hit: 22,
  soles: { 0: [148, 506], 21: [160, 496], 22: [154, 496] },
  strings: [349, 55],
  scales: { 21: 0.21657, 22: 0.21685 },
  transitions: [
    [-0.9, 0.13, 21],
    [-0.18, 0.13, 22],
    [0.455, 0.091, 0],
  ],
  tilt: [
    [0, 0],
    [0.09, 0],
    [0.44, -4.5],
    [0.86, 0],
  ],
  height: [
    [0, 1],
    [0.09, 1],
    [0.46, 0.953],
    [0.86, 1],
  ],
  reach: [1, 0.94],
});

export const tealSlice = stroke({
  base: 0,
  hit: 23,
  soles: { 0: [363, 506], 23: [260, 496] },
  strings: [446, 408],
  scales: { 23: 0.21035 },
  transitions: [
    [-0.315, 0.085, 23],
    [0.495, 0.105, 0],
  ],
  tilt: [
    [-2.05, 0],
    [-1.14, 1.6],
    [-0.72, 1],
    [-0.34, 4.6],
    [-0.01, 0],
    [0.11, 0],
    [0.505, 4.4],
    [0.97, 0],
    [1.37, -0.7],
    [1.96, 0],
  ],
  height: [
    [-0.95, 1],
    [-0.33, 0.948],
    [-0.03, 1],
    [0.12, 1],
    [0.53, 0.947],
    [0.99, 1],
  ],
  reach: [0.47, 0.2],
});

export const blueSlice = stroke({
  base: 3,
  hit: 24,
  // p27 is the same non-striking half-lunge on the way in and out.
  soles: { 3: [145, 490], 24: [212, 496], 27: [140, 495] },
  strings: [64, 406],
  scales: { 24: 0.20552, 27: 0.18 },
  // The half-lunge is already inclined. A smaller rotation keeps the
  // trailing shoe down without moving the support or changing p24.
  poseTurn: { 27: 0.18 },
  transitions: [
    [-0.43, 0.082, 27],
    [-0.235, 0.077, 24],
    [0.33, 0.087, 27],
    [0.535, 0.094, 3],
  ],
  tilt: [
    [-1.95, 0],
    [-1.14, -1.7],
    [-0.85, -1.4],
    [-0.35, -5.7],
    [-0.04, 0],
    [0.09, 0],
    [0.45, -5.1],
    [1, 0],
    [1.39, 0.6],
    [1.95, 0],
  ],
  height: [
    [-1.36, 1],
    [-0.85, 0.985],
    [-0.335, 0.943],
    [-0.03, 1],
    [0.11, 1],
    [0.46, 0.946],
    [1, 1],
  ],
  reach: [0.27, 0.12],
});
