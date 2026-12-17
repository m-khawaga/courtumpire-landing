import { define } from './define.mjs?v=a1a1';
import { stroke } from './strokes.mjs?v=advanced1';
import { walk, mountFeet } from './walk.mjs?v=a1a1';
import { ease, mix, pos } from '../drill-motion.mjs?v=advanced1';

// Landmarks are in the same 512-unit space as the approved stroke library.
// The string centre drives both ends of each leg of the rally.
function block(base, anchor, hit, scale, sole, plant, strings) {
  return stroke({
    base,
    anchor,
    hit,
    soles: { [base]: sole, [hit]: plant },
    strings,
    scales: { [hit]: scale },
    transitions: [
      [-0.26, 0.14, hit],
      [0.32, 0.19, base],
    ],
    tilt: [
      [-0.66, 0],
      [-0.35, base === 0 || base === 30 ? 4 : -4],
      [-0.04, 0],
      [0.07, 0],
      [0.32, base === 0 || base === 30 ? -3 : 3],
      [0.62, 0],
    ],
    height: [
      [-0.65, 1],
      [-0.34, 0.965],
      [0, 1],
      [0.3, 0.99],
      [0.62, 1],
    ],
    reach: [0.8, 0.85],
  });
}
const blue = block(3, undefined, 26, 0.162, [196, 489], [185, 494], [139, 281]);
const first = {
  A: block(0, undefined, 25, 0.196, [365, 506], [266, 494], [365, 284]),
  B: blue,
  C: block(10, [240, 471, 0.163], 12, 0.16, [130, 471], [150, 486], [110, 94]),
};
const next = {
  A: block(28, [257, 497, 0.16], 29, 0.16, [111, 497], [123, 497], [51, 158]),
  B: blue,
  C: block(30, [256, 500, 0.17], 31, 0.17, [397, 500], [416, 497], [432, 102]),
};
// Feed is separate from the four strokes of a cycle. The last ball is
// deliberately short. No one reaches through the net to play it.
const rallies = [
  [3, 8],
  [19, 2],
  [26.5, 4],
  [44, 4],
].map(([start, length], i) => {
  const changed = i === 3;
  const order = changed ? 'CACBC' : 'ABACABACA';
  const actions = changed ? next : first;
  const events = [...order.slice(0, length + 1)].map((id, j) => [
    +(start + 1.35 * j).toFixed(2),
    id,
    j === length ? 1 : 0,
    j ? null : 'feed',
    j === length ? 20 : 14,
    null,
    actions[id],
  ]);
  const end = +(events.at(-1)[0] + 1.4).toFixed(2);
  return {
    start,
    end,
    events,
    cycles: events.filter((_, k) => k > 0 && k % 4 === 0).map((e) => e[0]),
    miss: [end, '', i === 1 ? 252 : 191, 233, 'Bounce'],
  };
});
const hits = rallies.flatMap((r) => [...r.events, r.miss]);
// The new round starts when the identity chart changes. Footwork still
// starts 1.6 seconds before contact, independently of the score reset.
const change = 38.6;
const restart = 41.6;
const current = (t) => rallies.findLast((r) => t >= r.start - 1.6) ?? rallies[0];
const count = (r, t) => r.cycles.filter((at) => at <= t).length;
const rotating = (t) => t >= 34.6 && t < restart;
const home = { A: [187, 359], B: [154, 198], C: [314, 198] };
const swapped = { A: home.B, B: home.C, C: home.A };
function adjustment(t, id) {
  const r = current(t);
  if (rotating(t) || t > r.end || id !== r.events[0][1]) return;
  const touches = r.events.filter((e) => e[1] === id);
  const i = touches.filter(([at]) => t > at + 0.7).length;
  const side = (j) => (j % 2 ? 17 : -14);
  const from = i ? side(i - 1) : 0,
    to = i === touches.length ? 0 : side(i);
  const start = i ? touches[i - 1][0] + 0.7 : r.start - 1.6;
  const end = i === touches.length ? r.end : touches[i][0] - 0.7;
  const phase = (t - start) / (end - start);
  return phase < 1 ? walk(from, to, phase, 2) : { x: to };
}
function locate(t) {
  return Object.fromEntries(
    [...'ABC'].map((id) => {
      // The rotation is a positional key, not a walk through the net.
      const [x, y] = (t < change ? home : swapped)[id];
      return [id, [x + (adjustment(t, id)?.x ?? 0), y, y > 300 ? [-54, -40] : [51, -42]]];
    }),
  );
}

export default define({
  roleMap: { A: 'near', B: 'far', C: 'receiver' },
  locate,
  art: [0, 3, 10, 12, 25, 26, 28, 29, 30, 31],
  hits,
  duration: 54,
  mountFeet: (group, id, ...args) => (id !== 'B' ? mountFeet(group, id, ...args) : null),
  poseAt(t, id) {
    const action = (t < change ? first : next)[id];
    const at = hits.find(([when, p]) => id === p && Math.abs(when - t) < 0.68);
    const state = action.sample(at ? t - at[0] : -1, 0, 1);
    const step = adjustment(t, id);
    if (step?.rise !== undefined) state.step = step;
    return state;
  },
  position(list, i, t) {
    const [start, id, [x, y, h], , type] = list[i];
    if (id && type === 'feed' && t < start) {
      const u = ease((t - start + 1.1) / 1.1);
      return { x: mix(locate(t)[id][0] + 23, x, u), y, h: mix(59, h, u) };
    }
    return pos(list, i, t);
  },
  metrics: [
    ['CYCLES', (t) => count(t >= change ? rallies[3] : current(t), t)],
    ['BEST', (t) => Math.max(...rallies.map((r) => count(r, t)))],
  ],
  status: (t) =>
    rotating(t)
      ? 'Dead ball'
      : t >= restart
        ? 'Next round'
        : 'Exchange ' + (rallies.indexOf(current(t)) + 1) + ' / 3',
  result(t) {
    if (rotating(t)) return 'ROTATE';
    if (t >= restart && t < 44) return 'C FEEDS';
    const r = current(t);
    if (t >= r.end) return 'BOUNCE · STOP';
    if (t < r.start) return 'A FEEDS';
    return r === rallies[3] ? 'A · C · B · C' : 'B · A · C · A';
  },
  mountGuides(svg, add, attrs) {
    const panel = add(svg, 'g');
    add(panel, 'rect', { x: 0, y: 62, width: 440, height: 421, fill: '#10254a', class: 'roster' });
    // Off-court position chart. Arrows trace the two outside routes.
    for (const d of [
      'M142 355H65Q34 355 34 325V213Q34 178 74 178H96m-11 -9 11 9 -11 9',
      'M232 151H266m-12 -9 12 9 -12 9',
      'M349 193H385Q405 193 405 213V335Q405 356 385 356H248m11 -9 -11 9 11 9',
    ]) {
      add(panel, 'path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-dasharray': '7 3' });
    }
    const mappings = add(panel, 'g');
    ['A → B', 'B → C', 'C → A'].forEach((text, i) => {
      add(mappings, 'text', {
        x: 101 + i * 119, y: 254, 'text-anchor': 'middle', 'font-size': 23, fill: '#fff',
      }).textContent = text;
    });
    const label = add(panel, 'text', {
      x: 220,
      y: 248,
      'text-anchor': 'middle',
      'font-size': 21,
      fill: '#fff',
    });
    const help = add(panel, 'text', {
      x: 220,
      y: 423,
      'text-anchor': 'middle',
      'font-size': 17,
      fill: '#fff',
    });
    const arrows = panel.querySelectorAll('path');
    return (t) => {
      attrs(panel, { display: rotating(t) ? 'inline' : 'none' });
      if (rotating(t)) {
        const before = t < change;
        if (label.dataset.before !== String(before)) {
          label.dataset.before = String(before);
          attrs(mappings, { display: before ? 'inline' : 'none' });
          label.textContent = before ? '' : 'C feeds to A next';
          help.textContent = before ? 'Dashed routes · Walk around posts' : 'Volley order · A, C, B, C';
          for (const arrow of arrows) attrs(arrow, { display: before ? 'inline' : 'none' });
        }
      }
    };
  },
  summary: 'One feeds, two return. Keep the ball in the air. Change roles after three exchanges.',
  printKey: 'Solid = ball     /     Dashes = walk     /     Ring = bounce',
  panels: [
    [
      0,
      'Face the pair',
      'Stand just inside each service line. B and C cover opposite halves. Keep rackets ready.',
    ],
    [3, 'Feed to B', 'A sends a gentle ball to B. The feed starts the exchange but is outside the cycle.'],
    [
      4.35,
      'B back to A',
      'Volley before the bounce. Recover the racket in front. Keep the ball within reach.',
    ],
    [5.7, 'A across to C', 'C volleys back to A. Count a cycle when A volleys again. Continue B, A, C, A.'],
    [
      21.7,
      'Short exchange',
      'A bounce, miss, out ball or broken pattern ends play. Restart the count. Keep the best.',
    ],
    [
      36,
      'Rotate on three',
      'Take the places shown. C feeds to A. Count A, C, B, C as one cycle. Exclude the feed.',
    ],
  ],
  cues: [
    [
      0,
      'Three ready rackets',
      'Stand just inside both service lines. B and C take opposite halves.',
      null,
      'Setup',
    ],
    [
      2,
      'A feeds gently to B',
      'Keep it within reach. The feed starts the exchange, outside the cycle.',
      null,
      'Feed',
    ],
    [4.35, 'B back to A', 'Take the ball before it bounces. Recover the racket in front.', null, 'Cycle'],
    [5.7, 'A redirects to C', 'C volleys back to A. A adjusts to receive the next ball.'],
    [
      8.4,
      'One cycle · B, A, C, A',
      'Count at A’s second volley. Keep alternating partners without a bounce.',
    ],
    [12.4, 'C to A again', 'Stay balanced. A’s next volley completes cycle two.'],
    [
      15.2,
      'Bounce ends exchange one',
      'Stop on a bounce, miss, out ball or broken pattern. Keep the best count.',
      null,
      'Reset',
    ],
    [17.4, 'Second exchange', 'Clear the ball. Restart from zero with a gentle feed to B.'],
    [20.35, 'B volleys back', 'A looks to C. Watch what happens before C can reach the ball.'],
    [23.1, 'Short still counts', 'Zero cycles, but two exchanges played. Keep the best of two cycles.'],
    [24.9, 'Third exchange', 'A feeds again. Count B, A, C, A from the beginning.', null, 'Third'],
    [30.55, 'C returns to A', 'A volleys to complete one cycle. Stop if the next ball bounces.'],
    [33.3, 'Three exchanges complete', 'The ball is dead. Keep the best and change positions.'],
    [
      34.6,
      'Rotate around the posts',
      'A takes B’s place, B takes C’s, and C moves to A’s end.',
      null,
      'Rotate',
    ],
    [38.6, 'New positions', 'C now faces A and B. Keep your letter as you change jobs.'],
    [restart, 'C feeds to A', 'Leave the feed out. Count A, C, B, C.', null, 'Restart'],
    [47.9, 'B volleys back to C', 'Count one when C redirects to A. Continue until the exchange ends.'],
    [
      50.8,
      'One cycle before the bounce',
      'Finish the current exchange when time runs out. Replay starts with A.',
    ],
  ],
});
