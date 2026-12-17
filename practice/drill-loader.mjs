import { illustrations, correctedGuides } from './illustrations.mjs?v=b11';

const resetGuides = new Set([
  'defensive-lob-and-recover',
  'two-against-one',
  'challenger-singles',
  'feeder-rally-rotation',
  'call-the-direction',
  'three-player-poach-call',
  'middle-ball-call-volley',
  'short-deep-feeder-triangle',
  'rally-recover-relay',
  'passer-front-back-pair',
  'service-box-angle-chess',
  'alley-pass-and-protect',
  'two-returner-serve-lanes',
  'return-depth-observer',
]);

// The build reads all chapters. Browser clients request only the selected definition.
export async function loadDrill(id) {
  if (!illustrations.has(id)) throw new RangeError('Unknown illustrated drill');
  if (id === 'crosscourt-rally' || id === 'doubles-serve-return') {
    return (await import('./drill-sequences.mjs?v=advanced1')).drills[id];
  }
  if (id === 'parallel-lane-pairs')
    return (await import('./sequences/parallel-lane-pairs.mjs?v=lanes1')).default;
  const version = correctedGuides.has(id) || resetGuides.has(id) ? 'b11' : ['solo-serve-targets', 'three-player-volley', 'shadow-recovery'].includes(id) ? 'a12' : 'advanced2';
  return (await import(`./sequences/${id}.mjs?v=${version}`)).default;
}
