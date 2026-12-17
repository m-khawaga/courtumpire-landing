import { illustrations } from './illustrations.mjs?v=a12';

// The build reads all chapters. Browser clients request only the selected definition.
export async function loadDrill(id) {
  if (!illustrations.has(id)) throw new RangeError('Unknown illustrated drill');
  if (id === 'crosscourt-rally' || id === 'doubles-serve-return') {
    return (await import('./drill-sequences.mjs?v=advanced1')).drills[id];
  }
  if (id === 'parallel-lane-pairs')
    return (await import('./sequences/parallel-lane-pairs.mjs?v=lanes1')).default;
  const version = ['solo-serve-targets', 'three-player-volley', 'shadow-recovery'].includes(id) ? 'a12' : 'advanced2';
  return (await import(`./sequences/${id}.mjs?v=${version}`)).default;
}
