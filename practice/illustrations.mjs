// Stills are captured at t=0 from the approved player. The same frame is the no-motion fallback in every view.
export const illustrations = new Map([
  ['crosscourt-rally', 'A prepares to drop-feed across the diagonal to B'],
  ['doubles-serve-return', 'A prepares to serve diagonally to C with B and D at the net'],
]);
export function preview(id, eager = false) {
  if (!illustrations.has(id)) return '';
  const frame = `<img class="drill-still" src="/assets/drills/${id}-preview.webp?v=inline1" width="660" height="777" alt="${illustrations.get(id)}" ${eager ? 'fetchpriority="low"' : 'loading="lazy"'}>`;
  return eager ? frame : `<cu-rally data-id="${id}">${frame}</cu-rally>`;
}

export const openingPath = (id) => `/assets/practice-plans/${id}-opening.png`;
