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
]);
export function preview(id, eager = false) {
  if (!illustrations.has(id)) return '';
  const frame = `<img class="drill-still" src="/assets/drills/${id}-preview.webp?v=inline1" width="660" height="777" alt="${illustrations.get(id)}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'}>`;
  return eager ? frame : `<cu-rally data-id="${id}">${frame}</cu-rally>`;
}

export const openingPath = (id) => `/assets/practice-plans/${id}-opening.png`;
