import { illustrations } from './illustrations.mjs?v=lanes1';

// The build reads all chapters. Browser clients request only the selected definition.
export async function loadDrill(id) {
  if (!illustrations.has(id)) throw new RangeError('Unknown illustrated drill');
  if (id === 'crosscourt-rally' || id === 'doubles-serve-return') {
    return (await import('./drill-sequences.mjs?v=advanced1')).drills[id];
  }
  if (id === 'parallel-lane-pairs')
    return (await import('./sequences/parallel-lane-pairs.mjs?v=lanes1')).default;
  return (await import(`./sequences/${id}.mjs?v=advanced2`)).default;
}
