import { define } from './define.mjs?v=a1a1';
import { walk, standing, mountFeet } from './walk.mjs?v=a1a1';
import { lerp } from '../drill-motion.mjs?v=advanced1';

const reps = [2, 11, 20, 29].map((start, i) => ({
  start,
  side: i % 2 ? 77 : 363,
  hit: start + 4,
  end: start + 8,
}));
const completed = (t) => reps.filter((r) => r.end <= t).length;
// The same shoes support the walk and both shadow strokes. Work in the
// 512-unit pose canvas, with independent grip, shoulder and waist pivots.
// The racket follows the hand around the shoulder before the wrist turns.
const back = {
  pose: 19, waist: [334, 313], shoulder: [280, 248], grip: [191, 301],
  arm: 'M0 217H242L273 244L295 259L288 284L274 301L228 323L187 323V348H0Z',
  racket: 'M0 220H189V343H0Z',
  // seconds from rehearsal, torso lean, shoulder sweep, racket angle, weight shift
  keys: [
    [-0.88, 11, -116, 87, 16],
    [-0.73, 11, -112, 87, 16],
    [-0.49, -3, 10, 14, -5],
    [-0.19, -6, -8, -13, -9],
    [0, 0, 0, 0, 0],
    [0.32, 9, -107, 62, 12],
    [0.55, 10, -189, 92, 12],
    [0.62, 10, -189, 92, 12],
    [0.8, 6, -142, 135, 14],
    [0.99, 11, -116, 87, 16],
    [1.06, 11, -116, 87, 16],
  ],
};
const front = {
  pose: 1, waist: [201, 321], shoulder: [283, 264], grip: [371, 277],
  arm: 'M285 231L266 256L277 303H512V210H305Z',
  racket: 'M370 209H512V316H370Z',
  keys: [
    [-0.86, -7, 81, -72, -10],
    [-0.75, -7, 81, -72, -10],
    [-0.48, 6, -26, -33, 6],
    [-0.16, 5, 15, 17, 8],
    [0, 0, 0, 0, 0],
    [0.26, -8, -65, -84, -8],
    [0.48, -10, -82, -105, -12],
    [0.57, -10, -82, -105, -12],
    [0.74, -6, -41, -80, -8],
    [0.97, -7, 81, -72, -10],
    [1.06, -7, 81, -72, -10],
  ],
};

function swing(u, stroke) {
  // Match the ready racket at both ends. One solid silhouette throughout.
  if (u < -0.825 || u > 1.04) return standing();
  // Local placement replaces the generic sprite (p19 has no default anchor).
  return { ...standing(stroke.pose), placement: () => 'translate(0 0)', stroke, u };
}

function mountMovement(parent, id, add, attrs) {
  const feet = mountFeet(parent, id, add, attrs);
  const rig = add(parent, 'g');
  const use = (layer, pose, label, path) => {
    const key = label + '-' + pose;
    const mask = add(layer, 'clipPath', { id: key });
    add(mask, 'path', { d: path, 'clip-rule': 'evenodd' });
    return add(layer, 'use', { href: '#drill-p' + pose, 'clip-path': 'url(#' + key + ')' });
  };
  const stance = use(rig, 0, 'stance', 'M0 321H512V512H0Z');
  const actions = [back, front].map((stroke) => {
    const { pose, grip, waist, shoulder, arm, racket, keys } = stroke;
    const layer = add(rig, 'g');
    const base = pose === 19 ? 'M0 0H512V324H189V350H0Z' : 'M0 0H512V333H0Z';
    const balance = pose === 1 ? 'M0 218H139L155 248L168 294L120 330H0Z' : '';
    const torso = use(layer, pose, 'torso', base + arm + balance);
    const elbow = pose === 19 && use(layer, 0, 'elbow', 'M184 237L217 241L222 285L218 306L195 310Z');
    const free = pose === 1 && use(layer, pose, 'balance', balance);
    const reach = add(layer, 'g');
    use(reach, pose, 'grip', arm + racket);
    const strings = use(reach, pose, 'arms', racket);
    // Keep the near elbow in view while both hands cross behind the shirt.
    if (pose === 19) layer.append(torso);
    const tracks = [1, 2, 3, 4].map(i => keys.map(k => [k[0], k[i]]));
    return (state) => {
      const shown = state.stroke === stroke;
      attrs(layer, { display: shown ? 'inline' : 'none' });
      if (!shown) return;
      const [lean, sweep, angle, shift] = tracks.map(track => lerp(state.u, track));
      const settle = pose === 19 ? lerp(state.u, [[-0.8, 10], [-0.47, 0], [0.85, 0], [1.01, 10]]) : 0;
      attrs(layer, {
        transform: 'translate(' + (255 + shift) + ' ' + (316 + settle) + ') rotate(' + lean + ') translate(' + -waist[0] + ' ' + -waist[1] + ')',
      });
      if (elbow) attrs(elbow, { opacity: lerp(sweep, [[-85, 1], [-30, 0]]), transform: 'translate(70 12) rotate(-17 214 270)' });
      if (free) attrs(free, { transform: 'rotate(' + lerp(state.u, [[-0.8, -47], [-0.3, -13], [0, 0], [0.55, -15], [1, -47]]) + ' 155 258)' });
      const across = pose === 19 ? lerp(sweep, [[-180, 34], [-120, 20], [-40, 0]]) : 0;
      // Bend the elbow back into guard before changing to the ready sprite.
      const bend = pose === 19 ? lerp(sweep, [[-142, 0], [-116, -28], [-60, 0]]) :
        lerp(sweep, [[28, 0], [81, -29]]);
      attrs(reach, { transform: 'translate(' + across + ' ' + bend + ') rotate(' + sweep + ' ' + shoulder.join(' ') + ')' });
      attrs(strings, { transform: 'rotate(' + (angle - sweep) + ' ' + grip.join(' ') + ')' });
    };
  });
  // The racket passes in front of the player, behind the shorts in this rear view.
  rig.append(stance);
  return (state, body, x, y) => {
    feet(state, body, x, y);
    attrs(rig, { display: state.stroke ? 'inline' : 'none' });
    if (!state.stroke) return;
    attrs(body, { display: 'none' });
    attrs(rig, { transform: 'translate(' + x + ' ' + y + ') scale(0.22932) translate(-269 -506)' });
    for (const draw of actions) draw(state);
  };
}
function action(t) {
  const r = reps.find((a) => t >= a.start && t < a.end);
  if (!r) return { x: 220, state: standing() };
  const u = t - r.hit;
  if (Math.abs(u) <= 1.1)
    return {
      x: r.side,
      state: swing(u, r.side > 220 ? front : back),
    };
  const out = u < 0;
  const step = out ? walk(220, r.side, (t - r.start) / 2.9) : walk(r.side, 220, (u - 1.1) / 2.9);
  return { x: step.x, state: { ...standing(), step } };
}

export default define({
  roleMap: { A: 'near' },
  art: [0, 1, 19],
  ballFree: true,
  hits: [],
  duration: 42,
  locate(t) {
    const x = action(t).x;
    // Move the badge into the open lane during the walk, clear of the high finish.
    const left = lerp(x, [[80, 1], [190, 0]]);
    return { A: [x, 477, [55 * left, -120 + 66 * left]] };
  },
  poseAt: (t) => action(t).state,
  mountFeet: mountMovement,
  moves: reps.flatMap(({ start, side, end }, i) => [
    [i ? start : 0, start + 4.96, 220, 323, side, 323],
    [start + 4.96, end, side, 323, 220, 323],
  ]),
  metrics: [
    ['RETURNS', (t) => completed(t) + ' / 4'],
    ['REST', () => '20 s'],
  ],
  status: (t) => (t < 2 ? 'No ball' : t >= 37 ? 'Set complete' : completed(t) % 2 ? 'Backhand' : 'Forehand'),
  result(t) {
    const r = reps[completed(t)];
    if (!r) return 'REST 20 s';
    if (t >= r.end - 3) return 'WALK BACK';
    if (t >= r.hit - 0.85) return 'SWING';
    return r.side > 220 ? 'WALK RIGHT' : 'WALK LEFT';
  },
  summary:
    'Walk to a singles sideline, rehearse a swing and return to centre. Four trips, then rest for 20 seconds.',
  printKey: 'Dashes show the walk     /     No ball or partner needed',
  panels: [
    [
      0,
      'Begin at centre',
      'Start behind the baseline at the centre mark. Use your racket only. Leave room to swing.',
    ],
    [6, 'Right · forehand', 'Walk to the right singles sideline. Turn and rehearse a controlled forehand.'],
    [7.6, 'Recover', 'Finish in balance. Walk back to the centre mark. Count one on arrival.'],
    [15, 'Left · backhand', 'Go to the left singles sideline. Prepare early and shadow a backhand.'],
    [
      24.45,
      'Repeat both sides',
      'Return to centre before changing direction. Repeat right and left at a comfortable pace.',
    ],
    [
      38,
      'Rest for 20 seconds',
      'After four returns, take the full rest. Repeat. Finish your current movement when time ends.',
    ],
  ],
  cues: [
    [
      0,
      'Racket only · no ball',
      'Start behind the centre mark. Use the singles sidelines as guides.',
      null,
      'Setup',
    ],
    [2, 'Walk to your right', 'Move at a comfortable pace. Leave space for the racket.', null, 'Forehand'],
    [4.85, 'Shadow a forehand', 'Turn, swing through and finish in balance.'],
    [7, 'Walk back to centre', 'Count one return only when you reach the centre mark.', null, 'Recover'],
    [
      10,
      'One return · now left',
      'Walk towards the left singles sideline. Prepare for a backhand.',
      null,
      'Backhand',
    ],
    [13.9, 'Shadow a backhand', 'Turn your shoulders. Finish the swing before you walk back.'],
    [16, 'Recover to centre', 'Return to the same starting mark. Keep a comfortable rhythm.'],
    [
      19,
      'Two returns · repeat right',
      'Walk out, shadow a forehand and return. This is not a race.',
      null,
      'Repeat',
    ],
    [25, 'Finish in balance', 'Walk back to the centre mark for return three.'],
    [28, 'Three returns · last trip', 'Walk left and shadow a backhand.', null, 'Fourth'],
    [34, 'Back to the mark', 'Complete the fourth return before resting.'],
    [
      37,
      'Rest for 20 seconds',
      'The pause is shortened here. Take the full rest before repeating.',
      null,
      'Rest',
    ],
    [39.6, 'Repeat within your time', 'When time is up, finish the movement you started.'],
  ],
});
