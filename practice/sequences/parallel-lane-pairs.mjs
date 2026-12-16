import { define } from './define.mjs?v=advanced1';
import { stroke } from './strokes.mjs?v=lanes1';
import { mix, pos } from '../drill-motion.mjs?v=advanced1';

// All four play grounded strokes. String centres and supporting soles use
// the 512-unit sprite canvas. The same registration drives placement and flight.
function drive(base, hit, anchor, support, plant, strings, scale, turn) {
  return stroke({
    base,
    hit,
    anchor,
    soles: { [base]: support, [hit]: plant },
    strings,
    scales: { [hit]: scale },
    transitions: [
      [-0.215, 0.095, hit],
      [0.31, 0.105, base],
    ],
    tilt: [
      [-1.05, 0],
      [-0.4, 3.8 * turn],
      [-0.04, 0],
      [0.06, 0],
      [0.29, -3.3 * turn],
      [0.86, 0],
    ],
    height: [
      [-0.82, 1],
      [-0.35, 0.948],
      [-0.04, 1],
      [0.06, 1],
      [0.28, 1.016],
      [0.84, 1],
    ],
    reach: [1, 1],
  });
}
const strokes = {
  A: drive(0, 1, undefined, [149, 506], [66, 506], [436, 268], 0.196, 1),
  B: drive(9, 18, [235, 470, 0.18], [344, 470], [308, 496], [422, 286], 0.19697, 1),
  C: drive(3, 4, undefined, [382, 490], [367, 490], [62, 228], 0.16, -1),
  D: drive(10, 13, [240, 471, 0.163], [379, 471], [409, 486], [78, 240], 0.159, -1),
};
const feed = (t, id, k, arc) => [t, id, k, 'drop', arc, null, strokes[id]];
const hit = (t, id, k, arc) => [t, id, k, null, arc, null, strokes[id]];
const dead = (t, x, y) => [t, '', x, y, 'Ball dead'];
const left = [
  feed(2.5, 'A', 0.69, 30),
  hit(4.64, 'C', 0.71, 31),
  hit(6.94, 'A', 0.67, 28),
  hit(9.12, 'C', 0.72, 32),
  hit(11.31, 'A', 0.68, 29),
  hit(13.43, 'C', 0.7, 30),
  hit(15.65, 'A', 0.67, 31),
  dead(17.85, 154, 121),
  feed(22.8, 'C', 0.71, 32),
  hit(25.25, 'A', 0.68, 32),
  dead(27.95, 257, 154),
  feed(34.4, 'A', 0.68, 29),
  hit(36.57, 'C', 0.69, 31),
  dead(38.85, 154, 428),
  feed(48.9, 'D', 0.71, 31),
  hit(51.12, 'A', 0.67, 28),
  hit(53.3, 'D', 0.72, 31),
  dead(55.48, 156, 430),
];
const right = [
  feed(2.5, 'B', 0.72, 33),
  hit(4.86, 'D', 0.69, 29),
  hit(7.1, 'B', 0.7, 33),
  hit(9.5, 'D', 0.73, 30),
  hit(11.73, 'B', 0.71, 32),
  hit(14.13, 'D', 0.68, 29),
  hit(16.51, 'B', 0.66, 31),
  dead(18.76, 295, 119),
  feed(23.03, 'D', 0.68, 30),
  hit(25.25, 'B', 0.71, 31),
  dead(28.04, 293, 148),
  feed(34.53, 'B', 0.71, 31),
  hit(36.88, 'D', 0.7, 32),
  dead(39.19, 315, 432),
  feed(49.03, 'C', 0.69, 30),
  hit(51.4, 'B', 0.72, 32),
  hit(53.68, 'C', 0.69, 29),
  dead(55.94, 304, 432),
];

// Small adjustments happen between returns. Arrive before the swing, hold
// the supporting shoe through contact, then ease back towards the ready spot.
function steps(x, y, visits) {
  const keys = [[0, x, y]];
  for (const [at, dx, dy] of visits)
    keys.push([at - 1.5, x, y], [at - 0.63, x + dx, y + dy], [at + 0.61, x + dx, y + dy], [at + 1.54, x, y]);
  return keys;
}
const paths = {
  A: steps(110, 396, [
    [6.94, -4, 3],
    [11.31, 2, -4],
    [15.65, -4, 1],
    [25.25, -3, -4],
    [51.12, 6, -3],
  ]),
  B: steps(260, 396, [
    [7.1, 7, -4],
    [11.73, -5, 2],
    [16.51, 4, -3],
    [25.25, 4, 0],
    [51.4, -5, 2],
  ]),
  C: [
    ...steps(177, 164, [
      [4.64, 2, -3],
      [9.12, -6, 3],
      [13.43, 2, 2],
      [36.57, -5, 4],
    ]),
    [43.25, 177, 164],
    [45.57, 329, 164],
    [52.1, 329, 164],
    [53.03, 335, 168],
    [54.32, 335, 168],
    [55.2, 329, 164],
  ],
  D: [
    ...steps(329, 164, [
      [4.86, -4, 4],
      [9.5, 4, -1],
      [14.13, -6, 2],
    ]),
    // D stays in the right lane until both balls are dead, then collects.
    [29.55, 329, 164],
    [30.65, 322, 158],
    [31.68, 283, 162],
    [33.05, 329, 164],
    [35.34, 329, 164],
    [36.2, 334, 161],
    [37.51, 334, 161],
    [38.5, 329, 164],
    // Two different depths keep the partners apart during the dead-ball change.
    [42.25, 329, 164],
    [43.26, 329, 251],
    [45.53, 177, 251],
    [46.65, 177, 164],
    [51.65, 177, 164],
    [52.67, 173, 167],
    [53.92, 173, 167],
    [55.05, 177, 164],
  ],
};
const common = { duration: 57.6, paths, badges: { A: [0, 29], B: [0, 29], C: [44, -65], D: [45, -65] } };
// Compile both lanes with the same feet, poses and geometry. Shared lessons follow below.
const build = (hits) => define({ ...common, hits, cues: [] });
const a = build(left),
  b = build(right);

// Resolve the stop from the actual curved-time path, including horizontal
// deceleration. No frame history or independent timers survive a seek.
const fault = a.shots.findIndex(([t]) => t === 25.25);
let low = a.shots[fault][0],
  high = a.shots[fault + 1][0];
for (let step = 0; step < 32; step++) {
  const t = (low + high) / 2;
  if (pos(a.shots, fault, t).x < 220) low = t;
  else high = t;
}
const stop = high;
const rotation = 40.5;
const starts = [
  [0, 1],
  [20.6, 2],
  [32.8, 3],
  [rotation, 5],
  [47, 6],
];
const startAt = (t) => starts.findLast(([at]) => at <= t);
function lane(key, label, shots, outline, collected) {
  // Credit each legal reply on its in-lane landing, never the drop-feed,
  // the fault or the other ball still in flight at the shared stop.
  const credits = [];
  for (const [i, [at, id, , k, kind]] of shots.entries()) {
    if (!id || kind) continue;
    const time = mix(at, shots[i + 1][0], k);
    if (time >= stop && time < 32.8) continue;
    credits.push(time);
  }
  return {
    key,
    label,
    shots,
    // Both near-side feeds drop from the inside of the racket. The original
    // motion helper assumes only A feeds from the near service line.
    position(list, i, t) {
      const p = pos(list, i, t);
      const [at, id, contact, , type] = list[i];
      if (id === 'B' && type === 'drop' && t < at)
        p.x = contact[0] - 23 * Math.min(1, (at - t) / 1.2);
      return p;
    },
    outline,
    hold: (at) => (at > stop && at < 29.55 ? collected - at : 0.94),
    count(t) {
      const [since] = startAt(t);
      return credits.filter((at) => at >= since && at <= t).length;
    },
  };
}
const ballTracks = [
  lane('left', 'LEFT LANE', a.shots, '#243d1d', 31.68),
  lane('right', 'RIGHT LANE', b.shots, '#143774', 30.65),
];
const won = (t) => ballTracks.every((track) => track.count(t) >= 6);
const cues = [
  [
    0,
    'Two lanes · two balls',
    'A faces C on the left. B faces D on the right. Start near the service lines.',
    'A–C  /  B–D',
    'Set up',
  ],
  [2.5, 'Start together', 'A and B drop-feed gently. Neither feed counts.', 'TWO FEEDS', 'Feed'],
  [
    4.64,
    'One bounce per return',
    'Rally straight. Let the ball bounce once before hitting back.',
    'PLAY STRAIGHT',
    'Rally',
  ],
  [8.6, 'Find your own rhythm', 'Stay in your half. The lanes can count at different speeds.', 'ONE BOUNCE'],
  [
    13.4,
    'Six in each lane',
    'Count consecutive returns from this shared start. Both lanes must reach six.',
    'COUNT RETURNS',
    'Count',
  ],
  [18, 'Both lanes reach six', 'One shared success. Let both balls stop before collecting.', 'BOTH AT SIX'],
  [20.6, 'Change feeders', 'C and D now drop-feed. Begin both counts again.', 'C + D FEED', 'Restart'],
  [
    24,
    'Watch the centre line',
    'A’s next return drifts right. Nobody plays a ball from the other lane.',
    'WATCH CENTRE',
  ],
  [
    stop,
    'Stop both rallies',
    'The left ball crosses centre. All four stop. No chasing or hitting.',
    'NO CHASING',
    'Stop',
  ],
  [
    29.55,
    'Both balls are dead',
    'Only now collect the two balls. Stay clear of the other pair.',
    'SAFE RETRIEVAL',
  ],
  [32.8, 'Restart together', 'Alternate again. A and B feed when all four are ready.', 'A + B FEED', 'Reset'],
  [
    36.5,
    'Keep the same partners',
    'One bounce, straight back. Change partners only after five shared starts.',
    'A–C  /  B–D',
  ],
  [
    40.5,
    'Later · five starts complete',
    'Starts four and five are now over. Change partners with both balls dead.',
    'BALLS DEAD',
    'Switch',
  ],
  [43.25, 'C and D change sides', 'A now faces D on the left. B faces C on the right.', 'A–D  /  B–C'],
  [
    47,
    'New pairs · same lanes',
    'D and C feed after the fifth start. Reset both counts.',
    'D + C FEED',
    'Repeat',
  ],
  [
    51,
    'One bounce, then return',
    'A and B return straight to their new partners. Stop together if a ball strays.',
    'A–D  /  B–C',
  ],
  [
    55.95,
    'Finish both rallies',
    'At time, finish both rallies. Replay starts again with A–C and B–D.',
    'A–D  /  B–C',
  ],
];
export default {
  ...a,
  ballTracks,
  goal: 6,
  stop,
  // The merged list drives player preparation only. Each ball samples its own neighbours.
  shots: [...a.shots, ...b.shots].sort((x, y) => x[0] - y[0]),
  art: [...new Set([...a.art, ...b.art])],
  lessons: cues,
  chapters: cues.filter((c) => c[4]).map((c) => [c[0], c[4]]),
  phase(t) {
    return this.chapters.filter(([at]) => at <= t).length + ' of ' + this.chapters.length;
  },
  stopped: (t) => t >= stop && t < 29.55,
  status(t) {
    return t >= rotation && t < 47 ? 'AFTER 5 STARTS' : 'START ' + startAt(t)[1];
  },
  score(t) {
    return won(t) ? 'BOTH AT SIX' : cues.findLast((c) => c[0] <= t)[3];
  },
  printKey: 'Solid = left ball     /     Dashed = right ball     /     Ring = bounce',
  summary: 'Two straight rallies, one ball per lane. Both pairs stop if either ball strays.',
  panels: [
    [0, 'Own your lane', 'A faces C on the left, B faces D on the right. Start near the service lines.'],
    [2.5, 'Two feeds', 'A and B drop-feed together. Neither feed counts.'],
    [13.82, 'Rally straight', 'Bounce once before each hit. Keep separate rhythms and counts.'],
    [18.77, 'Six each', 'Both lanes reach six in the same start. The challenge is shared.'],
    [stop + 0.18, 'Both stop', 'Call stop at the crossing. No chasing. Collect only after both balls stop.'],
    [49.1, 'New partners', 'After five starts, switch with both balls dead. D feeds A and C feeds B.'],
  ],
};
