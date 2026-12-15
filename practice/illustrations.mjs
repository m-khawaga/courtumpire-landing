// Stills are captured at t=0 from the approved player. Lists never need the motion modules.
export const illustrations = new Map([
  ['crosscourt-rally', 'A prepares to drop-feed across the diagonal to B'],
  ['doubles-serve-return', 'A prepares to serve diagonally to C with B and D at the net'],
]);
export function preview(id, eager = false) {
  if (!illustrations.has(id)) return '';
  return `<img class="drill-still" src="/assets/drills/${id}-preview.webp" width="660" height="777" alt="${illustrations.get(id)}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'}>`;
}

export const openingPath = (id) => `/assets/practice-plans/${id}-opening.png`;
