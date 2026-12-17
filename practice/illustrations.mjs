// Stills are captured at t=0 from the approved player. The same frame is the no-motion fallback in every view.
export const illustrations = new Map([
  ['crosscourt-rally', 'A prepares to drop-feed across the diagonal to B'],
  ['doubles-serve-return', 'A prepares to serve diagonally to C with B and D at the net'],
  ['mini-court-depth-ladder', 'A and B start near opposite service lines for a six-return mini-court rally.'],
  ['serve-return-target', 'A serves from the deuce side to B with the deep singles return target highlighted.'],
  ['crosscourt-change-line', 'A drop-feeds from the near right corner to B at the opposite diagonal corner.'],
  ['team-consistency', 'A and B face C and D at the baselines, with A feeding gently to C.'],
  ['net-baseline-teams', 'C feeds from the far baseline to A, with A and B just inside their service line.'],
  ['doubles-partner-rotation', 'A serves with B at net against C receiving and D at net in round one.'],
  [
    'approach-and-first-volley',
    'B prepares a short feed to A with the first-volley target in the far central backcourt.',
  ],
  ['serve-plus-one-decision', 'A serves diagonally to B, with the opposite far half marked for A’s next shot.'],
  [
    'paired-approach-transition',
    'C prepares a short feed to A while B covers the other near half and D defends deep.',
  ],
  [
    'doubles-lob-switch-point',
    'C prepares to lob over A at near-left net while B covers from the right baseline.',
  ],
  [
    'middle-then-wide-doubles',
    'Both pairs cover the baselines with narrow deep targets on either side of the centre line.',
  ],
  [
    'pressure-point-team-budget',
    'A and B plan a bonus point before A serves from deuce to C with D covering the net.',
  ],
  ['forehand-backhand-eight','A starts behind the near right baseline to feed diagonally to B, who returns straight.'],
  ['controlled-overhead-feed','B prepares to lob to A near the service line, away from the shaded far right target.'],
  ['slice-low-lane','A and B face each other across the net in the left singles half with the far lane shaded.'],
  ['parallel-lane-pairs','A faces C on the left and B faces D on the right, with a ball for each straight rally.'],
  ['solo-serve-targets','A starts behind the deuce baseline facing the wide half of the far left service box.'],
  ['three-player-volley','Teal A faces Blue B and Pink C just inside the service lines, ready to feed to B.'],
  ['shadow-recovery','A waits with a racket behind the centre mark. A dashed arrow points towards the right singles sideline.'],
  ['serve-placement-ladder', 'A prepares to serve wide to T1 from deuce. T2 is the centre half.'],
  ['cooperative-volley', 'A and B face each other just inside the service lines for a volley rally.'],
  ['down-the-line-target', 'A and B share the left singles lane with both deep targets shaded.'],
  ['self-feed-drive-recovery', 'A starts centrally behind the baseline, facing the shaded deep middle third.'],
  ['defensive-lob-and-recover', 'B faces A across the court with the deep lob target behind B.'],
  ['drop-shot-recover', 'A waits for a short feed from B with the far left service box shaded.'],
  ['serve-toss-and-catch', 'A sets the tossing hand above the deuce baseline. The racket stays quiet.'],
  ['racket-bounce-control', 'A holds the racket low in the near service box for upward taps.'],
  ['approach-split-step-rehearsal', 'A starts a ball-free approach from behind the centre mark.'],
  ['self-feed-high-clearance-lob', 'A sets up near the service line facing the shaded deep lob target.'],
  ['wall-consistency', 'A faces a practice wall with a broad shaded target above a white line.'],
  ['wall-soft-volley-control', 'A stands closer to the marked wall for soft volleys without a bounce.'],
  ['two-against-one', 'A faces B and C with the doubles alleys highlighted at their end.'],
  ['challenger-singles', 'A faces B in singles with C outside the sideline keeping score.'],
  ['feeder-rally-rotation', 'A and B face diagonally. C feeds from beyond the left sideline.'],
  ['two-returner-serve-lanes', 'A serves to B from deuce. C waits at the other baseline corner.'],
  ['return-depth-observer', 'A serves to B while C watches the depth line from outside the court.'],
  ['call-the-direction', 'B feeds towards A on the right. C calls the direction from the sideline.'],
  ['three-player-poach-call', 'A feeds B while C waits on the left to cross for a volley.'],
  ['middle-ball-call-volley', 'B and C guard the middle as A prepares to feed.'],
  ['lob-cover-switch-trio', 'B guards the net ahead of C. A prepares to lob over B.'],
  ['short-deep-feeder-triangle', 'A faces B at the service line and C deep in the other half.'],
  ['rally-recover-relay', 'C feeds to A while B waits beyond the right sideline.'],
  ['passer-front-back-pair', 'Solo A faces B at net and C behind the baseline.'],
  ['service-box-angle-chess', 'A and B face each other with both sets of service boxes shaded.'],
  ['four-corner-one-ball', 'A and B face C and D from four corners. A starts straight to C.'],
  ['touch-doubles-boxes', 'AB face CD at the service lines with both short courts shaded.'],
  ['return-and-charge-pair', 'A serves from deuce to C. B and D cover opposite net positions.'],
  ['alley-pass-and-protect', 'A and B face C and D with the deep doubles alleys shaded.'],
]);
// Updated stills are also shared by the library posters and printed plans.
const stillVersion = id => ['serve-toss-and-catch','racket-bounce-control'].includes(id) ? 'b11' :
  id === 'solo-serve-targets' ? 'a12' : 'advanced1';
export const correctedGuides = new Set([
  'down-the-line-target',
  'drop-shot-recover',
  'serve-toss-and-catch',
  'racket-bounce-control',
  'lob-cover-switch-trio',
  'short-deep-feeder-triangle',
  'rally-recover-relay',
  'touch-doubles-boxes',
  'return-and-charge-pair',
]);
export function preview(id, eager = false) {
  if (!illustrations.has(id)) return '';
  const frame = `<img class="drill-still" src="/assets/drills/${id}-preview.webp?v=${stillVersion(id)}" width="660" height="777" alt="${illustrations.get(id)}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'}>`;
  return eager ? frame : `<cu-rally data-id="${id}">${frame}</cu-rally>`;
}

export const openingPath = (id) => `/assets/practice-plans/${id}-opening.png?v=${stillVersion(id)}`;

const singleTarget = new Set([
  'down-the-line-target',
  'self-feed-drive-recovery',
  'defensive-lob-and-recover',
  'drop-shot-recover',
  'self-feed-high-clearance-lob',
  'wall-consistency',
  'wall-soft-volley-control',
  'return-depth-observer',
  'three-player-poach-call',
  'middle-ball-call-volley',
  'lob-cover-switch-trio',
]);

export function openingKey(id) {
  if (singleTarget.has(id)) return 'T = shaded target';
  if (id === 'approach-split-step-rehearsal') return 'Dashes = walk · No ball';
  if (id === 'serve-placement-ladder') return 'T1 = wide · T2 = centre';
  if (id === 'shadow-recovery') return 'Dashes = walk · No ball';
  if (id === 'solo-serve-targets') return 'WIDE = shaded half';
  if (id === 'three-player-volley') return 'A feeds to B · No bounces';
  return 'Arrow = ball path · Ring = bounce';
}
