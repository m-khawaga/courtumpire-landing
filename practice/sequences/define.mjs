// Positions are foot anchors in the approved 440 × 518 court. Contacts come
// from racket centres, never independent guesses at a player's location.
import { clip, ease, mix, player, shotAt } from '../drill-motion.mjs?v=advanced1';

function track(keys) {
  return (t) => {
    const i = Math.max(
      0,
      keys.findLastIndex(([at]) => at <= t),
    );
    const [start, x, y] = keys[i],
      [end, u, v] = keys[i + 1] || keys[i];
    const weight = end === start ? 0 : ease(clip((t - start) / (end - start)));
    return [x + (u - x) * weight, y + (v - y) * weight];
  };
}
const impact = { near: [50, 54], far: [-36, 49], net: [52, 67], receiver: [-36, 46] };

// Hit = [time, player, fraction to first bounce (0 for a volley, 1 for
// a terminal landing), feed type, optional arc, optional score on landing, optional stroke]. Dead = [time,'',x,y,reason].
// Cue = [time, title, explanation, scoreboard, optional chapter].
export function define({
  paths,
  roleMap,
  locate,
  badges = {},
  hits,
  cues,
  duration,
  mirror = '',
  zones = [],
  moves = [],
  rounds = [],
  splits = [],
  ...notes
}) {
  const roles =
    roleMap ?? (paths?.C ? { A: 'near', B: 'net', C: 'far', D: 'receiver' } : { A: 'near', B: 'far' });
  const tracks = Object.entries(paths ?? {}).map(([id, path]) => [id, track(path)]);
  const positions =
    locate ??
    ((t) => {
      // During a break show a team sheet with the actual partners side by side.
      const roster = rounds.find(([start, end]) => t >= start && t < end)?.[5];
      if (roster)
        return Object.fromEntries(
          [...roster].map((letter, i) => [letter, [i % 2 ? 300 : 140, i < 2 ? 170 : 455, i % 2 ? 1 : -1]]),
        );
      return Object.fromEntries(
        tracks.map(([id, at]) => {
          const [x, y] = at(t);
          const facing =
            (roles[id] === 'near' || roles[id] === 'net' ? 1 : -1) * (mirror.includes(id) ? -1 : 1);
          return [id, [x, y, badges[id] ?? -facing]];
        }),
      );
    });
  const shots = hits.map(([time, id, k, kind, arc, , stroke], i) => {
    if (!id) return [time, '', [k, kind, 0], null, null, arc];
    const [x, y] = positions(time)[id];
    const [dx, h] =
      stroke?.contact ??
      (kind === 'serve'
        ? [25, 102]
        : roles[id] === 'receiver' && hits[i - 1]?.[2] === 0
          ? [-30, 74]
          : impact[roles[id]]);
    return [
      time,
      id,
      [x + dx * (mirror.includes(id) ? -1 : 1), y, h],
      k,
      kind,
      arc,
      ...(stroke ? [stroke] : []),
    ];
  });
  const chapters = cues.filter((c) => c[4]).map(([t, , , , name]) => [t, name]);
  const cue = (t) => cues.findLast((c) => c[0] <= t);
  const drill = {
    ...notes,
    roles,
    positions,
    shots,
    chapters,
    lessons: cues,
    duration,
    mirror,
    zones,
    moves,
    rounds,
    splits,
    phase: (t) => chapters.findLastIndex((c) => c[0] <= t) + 1 + ' of ' + chapters.length,
    serviceBox: (t) =>
      shots.findLast((s) => s[4] === 'serve' && s[0] <= t + 1.201)?.[2][0] < 220 ? 226 : 111,
    // A legal serve or target hit counts when it lands, before the next player strikes.
    score(t, i = shotAt(shots, t)) {
      if (notes.result) return notes.result(t);
      const [at, , fraction, , , landed] = hits[i];
      if (landed && t >= mix(at, hits[i + 1][0], fraction)) return landed;
      return cue(t)[3];
    },
    endLabel: 'Replay next',
  };
  // Explicit pose sets include role changes and ball-free movement.
  if (drill.art) return drill;
  // All possible sprite slots, including the follow-through during a fade.
  const art = new Set();
  for (const letter in roles) {
    art.add(player(drill, -10, letter).pose);
    for (const [at, l] of shots)
      if (l === letter)
        for (const offset of [-1.18, -0.46, 0, 0.32, 0.7]) {
          // The last shot may be a destination beyond the replay boundary.
          const state = player(drill, Math.min(duration, at + offset), letter);
          art.add(state.pose);
          if (state.previous !== undefined) art.add(state.previous);
        }
  }
  drill.art = [...art];
  return drill;
}
