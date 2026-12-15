import { illustrations } from './illustrations.mjs?v=quick3';

// The build reads all chapters. Browser clients request only the selected definition.
export async function loadDrill(id) {
  if (!illustrations.has(id)) throw new RangeError('Unknown illustrated drill');
  if (id === 'crosscourt-rally' || id === 'doubles-serve-return') {
    return (await import('./drill-sequences.mjs?v=quick3')).drills[id];
  }
  return (await import(`./sequences/${id}.mjs?v=quick3`)).default;
}
