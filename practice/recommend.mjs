import { compatible, defaults, focuses, generate, levels } from './core.mjs?v=advanced1';

export const counts = new Map([[30, 3], [45, 4], [60, 4], [90, 6]]);

export function preferences(params) {
  const players = [1,2,3,4].find(n => n === Number(params.get('players'))) ?? defaults.players;
  const duration = Number(params.get('duration'));
  const level = params.get('level');
  const focus = params.get('focus');
  const settings = {
    ...defaults, players,
    duration: counts.has(duration) ? duration : defaults.duration,
    level: levels.includes(level) ? level : players === 1 ? 'Beginner' : 'Intermediate',
    facilities: players === 1 && params.get('wall') === '1' ? ['court','wall'] : ['court']
  };
  settings.activityCount = counts.get(settings.duration);
  if (focuses.includes(focus) && compatible(settings).some(a => a.focus.includes(focus))) settings.focus = focus;
  return settings;
}

// Only automatic suggestions may step down. Manual requests still go straight to generate.
export function recommend(settings, curated) {
  const match = curated.find(({plan}) => {
    const s = plan.settings;
    return s.players === settings.players && s.duration === settings.duration &&
      s.level === settings.level && (!settings.focus || s.focus === settings.focus);
  });
  if (match) return match;
  for (let activityCount = counts.get(settings.duration); activityCount >= 3; activityCount--) {
    try {
      return {plan: generate({...settings, activityCount})};
    } catch (error) {
      if (activityCount === 3) throw error;
    }
  }
}

export function discovery(settings) {
  const pool = compatible(settings);
  const skills = focuses.filter(skill => pool.some(a => a.focus.includes(skill)));
  const matches = pool.filter(a => !settings.focus || a.focus.includes(settings.focus));
  // Beginner is the only hard level constraint. Other levels include foundations.
  const filters = new URLSearchParams({players: settings.players});
  if (settings.focus) filters.set('focus', settings.focus);
  if (settings.level === 'Beginner') filters.set('level', 'Beginner');
  if (settings.players === 1 && !settings.facilities.includes('wall')) filters.set('wall', 'exclude');
  return {skills, matches, filters};
}
