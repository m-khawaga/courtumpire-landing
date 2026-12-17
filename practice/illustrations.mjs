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
  ["serve-placement-ladder", "A serves alternately to wide T1 and central T2 in the far diagonal service box. Mirror for the ad side."],
  ["serve-placement-ladder", "A serves alternately to wide T1 and central T2 in the far diagonal service box. Mirror for the ad side."],
  ["cooperative-volley", "A and B volley gently across the net from inside their service lines. No bounce is used."],
  ["down-the-line-target", "A and B rally straight along the left half of the singles court. T is the deep end of this lane."],
  ["self-feed-drive-recovery", "A moves from the near centre to the deuce side, self-feeds a groundstroke to deep central T and returns to centre. Mirror the next attempt."],
  ["defensive-lob-and-recover", "B feeds gently from the far service line to A’s near right corner. A lobs over B into deep T and recovers towards near centre. Mirror on the next feed."],
  ["drop-shot-recover", "B feeds softly into the near right service box. A moves forward from the baseline and touches the ball into far left service-box T, then walks back after the ball dies."],
  ["serve-placement-ladder", "A serves alternately to wide T1 and central T2 in the far diagonal service box. Mirror for the ad side."],
  ["cooperative-volley", "A and B volley gently across the net from inside their service lines. No bounce is used."],
  ["down-the-line-target", "A and B rally straight along the left half of the singles court. T is the deep end of this lane."],
  ["self-feed-drive-recovery", "A moves from the near centre to the deuce side, self-feeds a groundstroke to deep central T and returns to centre. Mirror the next attempt."],
  ["defensive-lob-and-recover", "B feeds gently from the far service line to A’s near right corner. A lobs over B into deep T and recovers towards near centre. Mirror on the next feed."],
  ["drop-shot-recover", "B feeds softly into the near right service box. A moves forward from the baseline and touches the ball into far left service-box T, then walks back after the ball dies."],
  ["serve-toss-and-catch", "A practises a vertical toss behind the near deuce baseline, then moves to the ad side. The short ball arrow beside A represents the toss rising locally, not forward court travel; no ball crosses the net."],
  ["racket-bounce-control", "A stays inside the near service box. T marks a small personal control area. The short arrow represents local racket-to-ball control, not a shot over the net; the actual taps travel upwards."],
  ["approach-split-step-rehearsal", "A moves forward from behind the near baseline to the service line, stops in balance and shadows a volley. Dashed arrows show the forward and walking return routes; no ball is used."],
  ["self-feed-high-clearance-lob", "A self-feeds a high groundstroke from the near service line to deep central T. The arrow shows direction only; lob height is explained in the instructions."],
  ["wall-consistency", "A rallies towards the practice wall T, taking each rebound after one bounce. Dashed arrow shows recovery to the starting position."],
  ["wall-soft-volley-control", "A makes gentle no-bounce exchanges with T on the practice wall. The two arrows represent the outgoing ball and rebound, not two balls."],
  ["serve-placement-ladder", "A serves alternately to wide T1 and central T2 in the far diagonal service box. Mirror for the ad side."],
  ["cooperative-volley", "A and B volley gently across the net from inside their service lines. No bounce is used."],
  ["down-the-line-target", "A and B rally straight along the left half of the singles court. T is the deep end of this lane."],
  ["self-feed-drive-recovery", "A moves from the near centre to the deuce side, self-feeds a groundstroke to deep central T and returns to centre. Mirror the next attempt."],
  ["defensive-lob-and-recover", "B feeds gently from the far service line to A’s near right corner. A lobs over B into deep T and recovers towards near centre. Mirror on the next feed."],
  ["drop-shot-recover", "B feeds softly into the near right service box. A moves forward from the baseline and touches the ball into far left service-box T, then walks back after the ball dies."],
  ["serve-toss-and-catch", "A practises a vertical toss behind the near deuce baseline, then moves to the ad side. The short ball arrow beside A represents the toss rising locally, not forward court travel; no ball crosses the net."],
  ["racket-bounce-control", "A stays inside the near service box. T marks a small personal control area. The short arrow represents local racket-to-ball control, not a shot over the net; the actual taps travel upwards."],
  ["approach-split-step-rehearsal", "A moves forward from behind the near baseline to the service line, stops in balance and shadows a volley. Dashed arrows show the forward and walking return routes; no ball is used."],
  ["self-feed-high-clearance-lob", "A self-feeds a high groundstroke from the near service line to deep central T. The arrow shows direction only; lob height is explained in the instructions."],
  ["wall-consistency", "A rallies towards the practice wall T, taking each rebound after one bounce. Dashed arrow shows recovery to the starting position."],
  ["wall-soft-volley-control", "A makes gentle no-bounce exchanges with T on the practice wall. The two arrows represent the outgoing ball and rebound, not two balls."],
  ["two-against-one", "Solo A faces pair B and C. A can use doubles width; B and C return inside singles. Rotation: A to B, B to C, C to A after four points."],
  ["challenger-singles", "A and B play singles; C waits safely off court and scores. After four points C replaces A, then A replaces B, then B replaces C."],
  ["feeder-rally-rotation", "C feeds from outside the sideline to B. B and A rally crosscourt near the service lines. C replaces A, A replaces B, B feeds after three rallies."],
  ["two-returner-serve-lanes", "A serves near deuce into the far left service box for B; B returns deep into near T and the attempt ends. On ad serves C receives from the far right corner while B rests."],
  ["return-depth-observer", "A serves diagonally to B; B returns towards near backcourt T. C observes from outside the near sideline near the service-line depth reference and does not play the ball."],
  ["call-the-direction", "B feeds A at the near-right corner. Off-court caller C chooses line to far-right T1 or cross to far-left T2. Two outgoing arrows show alternatives for one shot, not a required two-ball sequence."],
  ["serve-placement-ladder", "A serves alternately to wide T1 and central T2 in the far diagonal service box. Mirror for the ad side."],
  ["cooperative-volley", "A and B volley gently across the net from inside their service lines. No bounce is used."],
  ["down-the-line-target", "A and B rally straight along the left half of the singles court. T is the deep end of this lane."],
  ["self-feed-drive-recovery", "A moves from the near centre to the deuce side, self-feeds a groundstroke to deep central T and returns to centre. Mirror the next attempt."],
  ["defensive-lob-and-recover", "B feeds gently from the far service line to A’s near right corner. A lobs over B into deep T and recovers towards near centre. Mirror on the next feed."],
  ["drop-shot-recover", "B feeds softly into the near right service box. A moves forward from the baseline and touches the ball into far left service-box T, then walks back after the ball dies."],
  ["serve-toss-and-catch", "A practises a vertical toss behind the near deuce baseline, then moves to the ad side. The short ball arrow beside A represents the toss rising locally, not forward court travel; no ball crosses the net."],
  ["racket-bounce-control", "A stays inside the near service box. T marks a small personal control area. The short arrow represents local racket-to-ball control, not a shot over the net; the actual taps travel upwards."],
  ["approach-split-step-rehearsal", "A moves forward from behind the near baseline to the service line, stops in balance and shadows a volley. Dashed arrows show the forward and walking return routes; no ball is used."],
  ["self-feed-high-clearance-lob", "A self-feeds a high groundstroke from the near service line to deep central T. The arrow shows direction only; lob height is explained in the instructions."],
  ["wall-consistency", "A rallies towards the practice wall T, taking each rebound after one bounce. Dashed arrow shows recovery to the starting position."],
  ["wall-soft-volley-control", "A makes gentle no-bounce exchanges with T on the practice wall. The two arrows represent the outgoing ball and rebound, not two balls."],
  ["two-against-one", "Solo A faces pair B and C. A can use doubles width; B and C return inside singles. Rotation: A to B, B to C, C to A after four points."],
  ["challenger-singles", "A and B play singles; C waits safely off court and scores. After four points C replaces A, then A replaces B, then B replaces C."],
  ["feeder-rally-rotation", "C feeds from outside the sideline to B. B and A rally crosscourt near the service lines. C replaces A, A replaces B, B feeds after three rallies."],
  ["two-returner-serve-lanes", "A serves near deuce into the far left service box for B; B returns deep into near T and the attempt ends. On ad serves C receives from the far right corner while B rests."],
  ["return-depth-observer", "A serves diagonally to B; B returns towards near backcourt T. C observes from outside the near sideline near the service-line depth reference and does not play the ball."],
  ["call-the-direction", "B feeds A at the near-right corner. Off-court caller C chooses line to far-right T1 or cross to far-left T2. Two outgoing arrows show alternatives for one shot, not a required two-ball sequence."],
  ["three-player-poach-call", "A feeds B from the near baseline. B returns through the middle; C moves right from near-left net to volley towards far-right T while A covers near left."],
  ["middle-ball-call-volley", "A feeds towards the near service-line middle between B and C. One calls and volleys into far central T; the partner stays clear. Only one player hits each feed."],
  ["lob-cover-switch-trio", "A lobs over near-left net player B into the near-left backcourt. Near-right baseline player C moves across for the bounce and returns to far central T while B switches to near-right net."],
  ["short-deep-feeder-triangle", "B feeds short from far-left service line to A. A approaches and sends deep to C at far-right baseline. C sends deep to near court; A recovers and returns gently to B."],
  ["rally-recover-relay", "A hits from near-left baseline while B waits outside the near-right sideline. C catches the return after a bounce, then waits as A clears well behind the baseline and B enters the free hitting position. The next feed is a new ball, not a continuous relay rally."],
  ["passer-front-back-pair", "Solo A chooses a straight or diagonal pass against B near far-left net and C at far-right baseline. All returns must land inside singles; no lob is used in this game."],
]);
export function preview(id, eager = false) {
  if (!illustrations.has(id)) return '';
  const frame = `<img class="drill-still" src="/assets/drills/${id}-preview.webp?v=${id === 'solo-serve-targets' ? 'a12' : 'advanced1'}" width="660" height="777" alt="${illustrations.get(id)}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'}>`;
  return eager ? frame : `<cu-rally data-id="${id}">${frame}</cu-rally>`;
}

export const openingPath = (id) => `/assets/practice-plans/${id}-opening.png?v=${id === 'solo-serve-targets' ? 'a12' : 'advanced1'}`;

export function openingKey(id) {
  if (id === 'shadow-recovery') return 'Dashes = walk · No ball';
  if (id === 'solo-serve-targets') return 'WIDE = shaded half';
  if (id === 'three-player-volley') return 'A feeds to B · No bounces';
  return 'Arrow = ball path · Ring = bounce';
}
