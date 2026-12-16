export const clip = (x) => Math.max(0, Math.min(1, x)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (x) => clip(x) ** 2 * (3 - 2 * clip(x));
const pi = Math.PI;
export function shotAt(list, t) {
  let i = list.findLastIndex((e) => e[0] <= t);
  if (i === -1) i = 0;
  // Compare in milliseconds so 16.4 s lands exactly on the second toss.
  if (!list[i][1] && list[i + 1] && Math.round(t * 1000) >= list[i + 1][0] * 1000 - 1200) i++;
  return i;
}
export function pos(list, i, t) {
  const [start, who, a, k, type] = list[i],
    next = list[i + 1];
  if (!who) return { x: a[0], y: a[1], h: 0 };
  if (t < start && type) {
    const u = clip(1 + (t - start) / 1.2);
    if (type === 'feed') return { x: a[0] + 14 * (1 - u), y: a[1], h: 36 + (a[2] - 36) * u };
    if (type === 'serve') return { x: a[0] - 35 * (1 - u), y: a[1], h: 85 + 104 * u - 87 * u * u };
    return {
      x: a[0] + (who === 'A' ? -23 : 19) * (1 - u),
      y: a[1],
      h: u < 0.55 ? 39 * (1 - (u / 0.55) ** 2) : a[2] * Math.sin((((u - 0.55) / 0.45) * pi) / 2),
    };
  }
  if (!next) return { x: a[0], y: a[1], h: a[2] };
  const b = next[2],
    f = clip((t - start) / (next[0] - start)),
    v = k ? f + 0.085 * f * (1 - f) : f;
  let h = mix(a[2], b[2], f) + 14 * Math.sin(pi * f);
  if (k === 1) h = a[2] * (1 - f) + 4 * (list[i][5] || 42) * f * (1 - f);
  else if (k) {
    let u = f / k,
      w = (f - k) / (1 - k);
    h =
      f < k
        ? a[2] * (1 - u) + 4 * (list[i][5] || (type === 'serve' ? 15 : 39)) * u * (1 - u)
        : b[2]
          ? b[2] * (2 * w - w * w)
          : 31 * 4 * w * (1 - w);
  }
  return { x: mix(a[0], b[0], v), y: mix(a[1], b[1], v), h };
}
export const lerp = (t, keys) => {
  let i = keys.findLastIndex(([a]) => a <= t);
  if (i < 0) return keys[0][1];
  if (i === keys.length - 1) return keys[i][1];
  return mix(keys[i][1], keys[i + 1][1], ease((t - keys[i][0]) / (keys[i + 1][0] - keys[i][0])));
};
export function player({ roles, shots, mirror, splits }, t, l) {
  const near = roles[l] === 'near',
    blue = roles[l] === 'far',
    pink = roles[l] === 'receiver';
  let r = near ? 0 : blue ? 3 : pink ? 10 : 9;
  const evt = shots.find(
    ([when, name, , k, kind, , stroke]) =>
      l === name &&
      (stroke ? t >= when - 2.1 && t <= when + 2 : t >= when - (kind ? 1.21 : 0.66) && t <= when + 0.95),
  );
  let poses = [[0, r]],
    u = 0,
    tilt = 0,
    stretch = 1,
    lift = 0;
  if (evt) {
    const [when, , , k, kind] = evt;
    u = t - when;
    const ground = mirror === undefined ? k : shots[shots.indexOf(evt) - 1]?.[3] !== 0;
    const hit = near ? 1 : blue ? 4 : pink ? (ground ? 13 : 12) : 11;
    const prep = near ? 15 : blue ? 16 : r,
      follow = near ? 8 : blue ? 5 : pink && ground ? 14 : r;
    if (kind === 'serve')
      poses = [
        [-1.3, 7],
        [-0.17, 2],
        [0.14, 8],
        [0.62, 0],
      ];
    else if (!ground)
      poses = [
        [-1, r],
        [-0.24, hit],
        [0.25, r],
      ];
    else
      poses = [
        [-1.3, kind && (near || blue) ? (near ? 6 : 17) : r],
        [-0.48, prep],
        [-0.17, hit],
        [0.14, follow],
        [0.58, r],
      ];
    tilt =
      (near ? 1 : -1) *
      lerp(u, [
        [-0.6, 0],
        [-0.3, 4],
        [0, 0],
        [0.31, -5],
        [0.86, 0],
      ]);
    stretch = lerp(u, [
      [-0.62, 1],
      [-0.34, 0.93],
      [0, 1],
      [0.22, 1.035],
      [0.82, 1],
    ]);
    lift =
      kind === 'serve'
        ? lerp(u, [
            [-0.3, 0],
            [0, 6],
            [0.26, 0],
          ])
        : 0;
  }
  if (evt?.[6]) return evt[6].sample(u, tilt * 0.36, 1 + (stretch - 1) * 0.86);
  const keys = poses.filter(([time]) => time <= u + 0.065),
    idx = Math.max(0, keys.length - 1);
  const alpha = idx ? ease((u - poses[idx][0] + 0.065) / 0.13) : 1;
  for (const [at, letters] of splits || []) {
    if (letters.includes(l) && Math.abs(t - at) < 0.28) lift += 5 * Math.cos(((t - at) * pi) / 0.56);
  }
  return {
    flip: mirror?.includes(l) ? -1 : 1,
    tilt,
    stretch,
    lift,
    pose: poses[idx][1],
    previous: poses[idx - 1]?.[1],
    alpha,
  };
}
