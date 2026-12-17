import { define } from './define.mjs?v=a1a1';
import { pos, clip, mix, ease, lerp } from '../drill-motion.mjs?v=advanced1';
import { walk, standing, mountFeet } from './walk.mjs?v=a1a1';

// Region follows the perspective of the singles line and the service T.
const edge = (y) => 106 - ((y - 96) * 29) / 366;
export function inTarget(x, y, ad) {
  const local = ad ? 440 - x : x;
  return y >= 181 && y <= 279 && local >= edge(y) && local <= (edge(y) + 220) / 2;
}
const contact = [(318 - 208) * 0.19 * 1.17, (503 - 42) * 0.19 * 1.17 + 6];
const step = (t) => walk(260, 157, (t - 26.7) / 3.3, 7);
const attempts = [
  [125, 207],
  [186, 215],
  [143, 226],
  [133, 166],
  [117, 219],
  [307, 210],
  [318, 225],
  [266, 217],
  [323, 203],
  [296, 213],
].map(([x, y], i) => {
  const ad = i >= 5,
    time = +(3 + i * 5.2 + (ad ? 4 : 0)).toFixed(2);
  return { time, ad, x, y, land: time + 1.26, hit: inTarget(x, y, ad) };
});
const adSide = (t) => t >= 28.35;
const round = (t) => attempts.filter((a) => a.ad === adSide(t) && a.land <= t);
const recent = (t) => attempts.findLast((a) => a.time - 1.2 <= t);
const hits = attempts.flatMap(({ time, x, y, ad }) => [
  [time, 'A', 0.7, 'serve', 20, null, { contact }],
  [time + 1.8, '', x + (ad ? 25 : -25), y - 58, 'Dead ball'],
]);

export default define({
  roleMap: { A: 'near' },
  art: [0, 7, 2, 8],
  duration: 59,
  hits,
  customTarget: true,
  locate: (t) => ({ A: [step(t).x, 476, [-52, -43]] }),
  mountFeet,
  poseAt(t) {
    if (t < 1.8) return standing(7);
    if (t > 26.7 && t < 30) return { ...standing(), step: step(t) };
    const a = attempts.find((a) => t >= a.time - 1.58 && t <= a.time + 0.96);
    if (!a) return standing();
    const u = t - a.time;
    const [at, previous, id, w] = [
      [-1.46, 0, 7, 0.21],
      [-0.16, 7, 2, 0.14],
      [0.175, 2, 8, 0.16],
      [0.73, 8, 0, 0.2],
    ].findLast(([mid, , , width]) => u >= mid - width / 2) ?? [-2, 0, 0, 0.1];
    return {
      ...standing(id),
      previous,
      alpha: ease((u - at) / w + 0.5),
      lift: lerp(u, [
        [-0.27, 0],
        [0, 6],
        [0.26, 0],
      ]),
      stretch: lerp(u, [
        [-1, 1],
        [-0.4, 0.94],
        [0, 1],
        [0.48, 0.98],
        [0.9, 1],
      ]),
      tilt: lerp(u, [
        [-1, 0],
        [-0.36, 3],
        [0, 0],
        [0.35, -4],
        [0.88, 0],
      ]),
    };
  },
  position(list, i, t) {
    const [start, id, [cx, cy, h]] = list[i];
    if (!id) return pos(list, i, t);
    const dt = t - start;
    if (dt < 0) {
      const u = clip(1 + dt / 1.2);
      return { x: mix(cx - contact[0] - 12, cx, u), y: cy, h: mix(87, h, u) + 4 * 33 * u * (1 - u) };
    }
    const { x, y } = attempts[i / 2],
      after = dt > 1.26;
    const u = clip(after ? (dt - 1.26) / 0.54 : dt / 1.26);
    const [, , [dx, dy]] = list[i + 1];
    if (after) return { x: mix(x, dx, u), y: mix(y, dy, u), h: 4 * 21 * u * (1 - u) };
    return { x: mix(cx, x, u), y: mix(cy, y, u), h: h * (1 - u) + 4 * 20 * u * (1 - u) };
  },
  mountGuides(svg, add, attrs) {
    const group = add(svg, 'g');
    const strip =
      'M' +
      edge(181) +
      ' 181H' +
      (edge(181) + 220) / 2 +
      'L' +
      (edge(278) + 220) / 2 +
      ' 278H' +
      edge(278) +
      'Z';
    add(group, 'path', { d: strip, fill: '#83f6d7', opacity: 0.38 });
    add(group, 'path', { d: strip, fill: 'url(#drill-hatch)', stroke: '#fff', 'stroke-width': 2 });
    const label = add(svg, 'text', { y: 163, fill: '#fff', 'font-size': 21, 'text-anchor': 'middle' });
    label.textContent = 'WIDE';
    return (t) => {
      attrs(group, { transform: adSide(t) ? 'translate(440 0) scale(-1 1)' : 'translate(0 0)' });
      // Keep the landing, run-out and printed second-bounce ring clear of the target name.
      const serve = recent(t);
      const opacity = serve ? lerp(t - serve.time, [[-0.25, 1], [0, 0], [1.95, 0], [2.25, 1]]) : 1;
      attrs(label, { x: adSide(t) ? 312 : 128, opacity });
    };
  },
  metrics: [
    ['ATTEMPTS', (t) => round(t).length + ' / 5'],
    ['HITS', (t) => round(t).filter((a) => a.hit).length],
  ],
  status: (t) =>
    t >= 56.6 ? 'Round over' : t >= 26.7 && t < 30 ? 'Change side' : adSide(t) ? 'Ad side' : 'Deuce side',
  result(t) {
    const a = recent(t);
    if (t >= 56.6) return 'DEUCE 3 · AD 4';
    if (t >= 26.7 && t < 30) return 'WALK ACROSS';
    if (!a || t < a.time) return 'AIM WIDE';
    if (t < a.land) return 'IN FLIGHT';
    if (t < a.land + 0.98) return a.hit ? 'TARGET +1' : 'MISS · 0';
    return 'CLEAR COURT';
  },
  summary: 'Aim diagonally at the shaded wide half. Count the first bounce. Five serves on each side.',
  printKey: 'WIDE = shaded half     /     First ring = landing     /     Second = dead ball',
  panels: [
    [
      0,
      'Choose the target',
      'Start behind the deuce baseline. Use one ball. Aim for the shaded half opposite.',
    ],
    [2.4, 'Toss', 'Lift the ball with the free hand. Set the racket for an upward swing.'],
    [3, 'Reach and serve', 'Aim over the net. The first bounce in the shaded strip earns one point.'],
    [
      8.2,
      'Inside but narrow',
      'A serve inside the box can miss the wide half. Record zero. Wait for the ball to stop.',
    ],
    [33, 'Switch sides', 'After five tries, move to ad. Keep the same racket hand and mirror the target.'],
    [
      53.8,
      'Finish the round',
      'Keep a separate total for each side. Repeat in rounds of five while time allows.',
    ],
  ],
  cues: [
    [
      0,
      'Find the wide half',
      'Stand behind the deuce baseline. Aim diagonally into the shaded half marked WIDE.',
      null,
      'Setup',
    ],
    [1.8, 'Toss and reach', 'Lift the ball, reach up with the racket and finish in balance.', null, 'Serve'],
    [
      4.26,
      'One point for hitting wide',
      'Only the first bounce counts. Let the ball stop before retrieving.',
      null,
      'Hit',
    ],
    [
      6.9,
      'Watch the second serve',
      'See where the first bounce lands relative to the shaded strip.',
      null,
      'Target scoring',
    ],
    [9.46, 'In the box, outside the target', 'Count the try, but no point. Retrieval pauses are shortened here.'],
    [12, 'Keep the same target', 'Use one ball at a time. Retrieve only when the court is clear.'],
    [18.8, 'Depth matters too', 'A first bounce beyond the service line also scores zero.'],
    [22.45, 'Fifth deuce serve', 'Finish this side and record your hits out of five.'],
    [26.4, 'Deuce complete · 3 of 5', 'With the ball dead, walk across behind the baseline.', null, 'Switch'],
    [
      30,
      'Mirror the target',
      'Serve from ad towards the opposite wide half. Keep the same racket hand.',
      null,
      'Ad side',
    ],
    [
      36,
      'Five tries from ad',
      'Count a point only for a first bounce in the wide half. Clear the ball after every attempt.',
    ],
    [44.66, 'Too close to the middle', 'That still counts as a try. Aim wider on the next serve.'],
    [47, 'Complete the round', 'Stay behind the baseline. Follow through and recover after each serve.'],
    [
      56.4,
      'Deuce 3 of 5 · Ad 4 of 5',
      'Repeat five at a time. Finish the last serve when time runs out.',
      null,
      'Totals',
    ],
  ],
});
