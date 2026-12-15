import { linkedPreview } from '../practice/render.mjs';
import { preview } from '../practice/illustrations.mjs';
import { byId } from '../practice/catalogue.mjs';
import { defaults, restore, total, activityCounts } from '../practice/core.mjs';
import { escape } from '../practice/html.mjs';

// Each block references the published activity. Only the existing version 1
// session is passed to the planner. Coaching notes stay on the preview page.
const warmUp = [
  'mini-court-depth-ladder',
  9,
  'Start near the service lines. Alternate feeds and step back together after six returns.',
];
const diagonal = [
  'crosscourt-rally',
  14,
  'Count five returns without the feed, then keep going. Swap feeders each rally and diagonals after five rallies.',
];
const serve = [
  'serve-return-target',
  15,
  'After one bounce, return beyond the server’s service line inside singles. Stop at the first bounce of the return. Alternate sides and swap roles after six points.',
];
const openPoint = [
  'crosscourt-change-line',
  19,
  'Build three crosscourt returns. A can go down the line on a comfortable ball, then play out the point. Give B the choice after four points.',
];
const team = [
  'team-consistency',
  10,
  'Warm up with one ball. Call the middle early and involve everyone in an eight-return rally. Feed A → B → C → D and swap halves after four rallies.',
];
const doublesServe = [
  'doubles-serve-return',
  16,
  'Keep one server for four points. Alternate deuce and ad, with C then D receiving against A. Play freely after the return. Reset the score and rotate A → C → B → D each round.',
];
export const plans = [
  {
    id: 'singles-60',
    players: 2,
    duration: 60,
    title: '60-minute singles tennis practice plan',
    focus: 'Consistency',
    objective: 'Build a steady diagonal rally, then choose a comfortable ball to change direction.',
    blocks: [warmUp, diagonal, serve, openPoint],
    easier: 'Move closer for the rally and allow a change of direction after one crosscourt return.',
    harder: 'Keep the opening four returns deep before changing direction.',
  },
  {
    id: 'singles-90',
    players: 2,
    duration: 90,
    title: '90-minute singles tennis training session',
    focus: 'Serve and return',
    objective: 'Connect the serve to the next shot and practise moving forward when the ball lands short.',
    blocks: [
      warmUp,
      diagonal,
      [
        'approach-and-first-volley',
        14,
        'Move in on a short feed, split-step and place one controlled volley. Swap the feeder and approacher after five attempts.',
      ],
      serve,
      [
        'serve-plus-one-decision',
        15,
        'Recover after serving and play one more shot into the half opposite the receiver’s starting corner. Stop at its first bounce. Alternate sides and swap roles after six attempts.',
      ],
      [
        'crosscourt-change-line',
        18,
        'After three diagonal returns, A can redirect a comfortable ball down the line. Play the point out and look for a short approach ball. Switch the decision to B after four points.',
      ],
    ],
    easier: 'Feed the approach and volley separately. Use gentle middle returns for the serve plus one.',
    harder: 'Vary the return depth so the server has to adjust before the third shot.',
  },
  {
    id: 'doubles-60',
    players: 4,
    duration: 60,
    title: '60-minute doubles tennis practice plan',
    focus: 'Doubles teamwork',
    objective: 'Agree who takes the middle, practise net coverage and finish with every partnership.',
    blocks: [
      team,
      [
        'net-baseline-teams',
        14,
        'One pair starts near the service line and the other behind the baseline. Alternate baseline feeds, keep lobs out of this game and exchange roles every four points.',
      ],
      doublesServe,
      [
        'doubles-partner-rotation',
        17,
        'Play six points per partnership. Each server serves two consecutive points. Continue the A → C → B → D order across rounds. Change pairs from AB/CD to AC/BD to AD/BC.',
      ],
    ],
    easier: 'Stand closer during the warm-up and slow the feeds to give the net pair time to call.',
    harder: 'Aim at a smaller return target while keeping the four-point service rotation.',
  },
  {
    id: 'doubles-90',
    players: 4,
    duration: 90,
    title: '90-minute doubles tennis drills and games',
    focus: 'Doubles teamwork',
    objective: 'Move up as a pair, cover a lob and choose when to attack wide under score pressure.',
    blocks: [
      team,
      [
        'paired-approach-transition',
        14,
        'Move forward together on a short feed. Alternate the receiver and corresponding feeder each point. Switch attacking and defending pairs after four points.',
      ],
      [
        'doubles-lob-switch-point',
        14,
        'Call “switch” and “mine” on the lob. Let the covering partner play it after a bounce. Alternate the starting net half each point and exchange ends after four points.',
      ],
      doublesServe,
      [
        'middle-then-wide-doubles',
        14,
        'Make four deep central returns before opening the court. Rotate feeds A → C → B → D each attempt and swap halves after eight scored points.',
      ],
      [
        'pressure-point-team-budget',
        17,
        'Play eight points with each player serving two consecutive points in A → C → B → D order. Each pair has one bonus call per round. Call it before a point and score two if you win it. Reset bonuses and change partners each round.',
      ],
    ],
    easier: 'Use shorter lobs, pause for the pair to recover and play the final round without bonuses.',
    harder: 'Before using a bonus, name a target and agree who will cover the next ball.',
  },
];

export function sessionFor(plan) {
  const { players, duration, focus, blocks } = plan;
  const session = {
    version: 1,
    settings: {
      ...defaults,
      players,
      duration,
      focus,
      level: 'Intermediate',
      goal: 'Match preparation',
      activityCount: blocks.length,
    },
    blocks: blocks.map(([id, minutes]) => ({ id, minutes })),
    edited: false,
  };
  const checked = restore(JSON.stringify(session));
  if (
    !checked ||
    total(checked) !== duration ||
    !byId.get(blocks[0][0]).intro ||
    !activityCounts.includes(blocks.length) ||
    new Set(checked.blocks.map((b) => b.id)).size !== blocks.length
  ) {
    throw new Error('Review the activities and timing for ' + plan.id);
  }
  return checked;
}

function card(plan) {
  const session = sessionFor(plan);
  let start = 0;
  const sequence = plan.blocks
    .map(([id, minutes, note]) => {
      const activity = byId.get(id);
      const end = start + minutes;
      const item = `<li>${linkedPreview(activity, preview(id))}<span class="plan-time">${start}–${end} min · ${minutes} min</span>
   <a class="text-link" href="/tennis-drills/${activity.slug}/">${escape(activity.title)}</a>
   <p>${escape(note)}</p></li>`;
      start = end + 1;
      return item;
    })
    .join('');
  const gaps = plan.blocks.length - 1;
  return `<article id="${plan.id}" class="preset-card" tabindex="-1">
  <div class="preset-head"><h3><span aria-hidden="true">${plan.players === 2 ? 'Singles' : 'Doubles'}</span><span class="sr-only">${escape(plan.title)}</span></h3><strong>${plan.duration} min</strong></div>
  <p class="plan-facts">${plan.players} players · ${plan.blocks.length} drills · Intermediate</p>
  <p class="plan-objective">${escape(plan.objective)}</p>
  <button class="button" type="button" hidden data-preset="${escape(JSON.stringify(session))}" aria-label="Use this plan, ${escape(plan.title)}">Use this plan</button>
  <details><summary>View drills<span class="sr-only"> for ${escape(plan.title)}</span></summary>
   <p>${plan.duration - gaps} minutes of play + ${gaps} one-minute transitions. Collect balls and change positions between activities.</p>
   <ol>${sequence}</ol>
   <p><strong>Easier</strong> · ${escape(plan.easier)}</p><p><strong>Harder</strong> · ${escape(plan.harder)}</p>
  </details>
 </article>`;
}

export function readyPlans() {
  return `<section class="ready-plans practice-shortcut" id="ready-made-plans" aria-labelledby="plans-heading">
  <div class="quick-top"><div><p class="eyebrow">Ready-made tennis practice plans</p><h2 id="plans-heading">Quick Practice</h2></div><a class="secondary" href="#build-your-own">Build my own practice ↓</a></div>
  <div class="plan-formats" role="group" aria-label="Jump to a practice format">
    <a href="#singles-60"><strong>Singles</strong><span>2 players</span><small>60 &amp; 90 min ↓</small></a>
    <a href="#doubles-60"><strong>Doubles</strong><span>4 players</span><small>60 &amp; 90 min ↓</small></a>
  </div>
  <div class="preset-grid">${plans.map(card).join('')}</div>
  <p>Bring a racket each and tennis balls for one court. View drills for timing and level options. Swap activities or add one from the <a href="/tennis-drills/">drill library</a>. Browse <a href="/tennis-drills/2-players/">two-player drills</a> or <a href="/tennis-drills/4-players/">four-player games</a> for alternatives.</p>
 </section>`;
}
