import { clip, mix, shotAt, pos, player } from './drill-motion.mjs?v=advanced1';
const lime = '#f0ff47',
  navy = '#10254a',
  white = '#fff';
const court = `<defs>
<linearGradient id="drill-turf" x2="0" y2="1"><stop stop-color="#087b75"/><stop offset="1" stop-color="#078982"/></linearGradient>
<pattern id="drill-grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#b1d0d5" stroke-width=".8"/></pattern>
<pattern id="drill-hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" fill="none" stroke="#94ffe9" stroke-width="1"/></pattern>
</defs>
<rect width="440" height="518" fill="#10254a"/>
<path d="M68 96H372L411 462H29Z" fill="url(#drill-turf)"/>
<path d="M68 96H106L77 462H29ZM334 96H372L411 462H363Z" fill="#004e50" opacity=".36"/>
<path d="M68 96H372L411 462H29ZM106 96L77 462M334 96L363 462M99.3 181H340.7M83.7 377H356.3M220 181V377M220 96v5M220 462v-6" stroke="#e9fff7" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none" />
<path d="M36 280Q220 286 404 280" stroke="#002535" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".32"/>
<path d="M36 251Q220 258 404 251V279H36Z" fill="#102843" opacity=".8"/>
<path d="M36 251Q220 258 404 251V279H36Z" fill="url(#drill-grid)"/>
<path d="M36 251Q220 258 404 251" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" />
<path d="M36 249v32M404 249v32" stroke="#8eb0bf" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none" />
<path d="M36 279H404" stroke="#102135" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" fill="none" />
`;
const anchors = [
  [269, 506, 0.196],
  [727 - 512, 505, 0.196],
  [1232 - 1024, 503, 0.19],
  [264, 489, 0.16],
  [759 - 512, 490, 0.16],
  [1245 - 1024, 490, 0.16],
  [245, 499, 0.185],
  [741 - 512, 500, 0.16],
  [1235 - 1024, 501, 0.16],
  [235, 470, 0.18],
  [752 - 512, 471, 0.163],
  [1215 - 1024, 470, 0.18],
];
anchors.push(
  [275, 486, 0.16],
  [268, 486, 0.159],
  [247, 486, 0.16],
  [234, 478, 0.164],
  [260, 477, 0.15],
  [264, 480, 0.15],
);

// Construct the layers once. Reuse two pose slots per player for short crossfades.
function attrs(node, values) {
  for (const [key, value] of Object.entries(values)) {
    if (node.getAttribute(key) !== String(value)) node.setAttribute(key, value);
  }
  return node;
}
function add(parent, tag, values = {}) {
  const child = document.createElementNS(parent.namespaceURI, tag);
  parent.append(child);
  return attrs(child, values);
}
const translate = (x, y) => 'translate(' + x + ' ' + y + ')';
function sprite(slot, id, opacity, placement) {
  if (!opacity) {
    attrs(slot, { opacity: 0 });
    return;
  }
  if (placement) {
    attrs(slot, { href: '#drill-p' + id, opacity, transform: placement(id) });
    return;
  }
  const [cx, cy, z] = anchors[id],
    scale = z * 1.17;
  attrs(slot, {
    href: '#drill-p' + id,
    opacity,
    transform: translate(-cx * scale, -cy * scale) + ' scale(' + scale + ')',
  });
}
function makePlayer(parent, letter, mount) {
  const group = add(parent, 'g'),
    shadow = add(group, 'ellipse', { rx: 28, ry: 4, fill: '#00142a', opacity: 0.42 });
  const body = add(group, 'g'),
    old = add(body, 'use'),
    current = add(body, 'use');
  const animateFeet = mount?.(group, letter, add, attrs);
  const badge = add(group, 'g'),
    disc = add(badge, 'circle', { r: 13.2, stroke: navy, 'stroke-width': 1.7 });
  add(badge, 'text', { y: 5.4, 'text-anchor': 'middle', 'font-size': 15, fill: navy }).textContent = letter;
  return (state, [x, y, side], active) => {
    attrs(shadow, { cx: x, cy: y });
    attrs(body, {
      transform:
        translate(x, y - state.lift) +
        ' rotate(' +
        state.tilt +
        ') scale(' +
        state.flip +
        ' ' +
        state.stretch +
        ')',
    });
    sprite(old, state.previous, 1 - state.alpha, state.placement);
    sprite(current, state.pose, state.alpha, state.placement);
    animateFeet?.(state, body, x, y);
    const custom = Array.isArray(side);
    attrs(badge, { transform: translate(x + (custom ? side[0] : side * 49), y + (custom ? side[1] : -48)) });
    attrs(disc, { fill: active ? lime : white });
  };
}
// Allocate paths and labels once. During playback only visibility changes.
function guides(svg, drill) {
  const ranges = [];
  function layer(start, end) {
    const node = add(svg, 'g');
    ranges.push([start, end, node]);
    return node;
  }
  for (const [start, end, x, y, w, h] of drill.zones) {
    const group = layer(start, end);
    add(group, 'rect', { x, y, width: w, height: h, rx: 5, fill: '#95ffe2', opacity: 0.25 });
    add(group, 'rect', {
      x,
      y,
      width: w,
      height: h,
      rx: 5,
      fill: 'url(#drill-hatch)',
      stroke: '#bfffee',
      'stroke-width': 1.4,
    });
  }
  for (const [start, end, x, y, u, v] of drill.moves) {
    const group = layer(start, end);
    const angle = (Math.atan2(v - y, u - x) * 180) / Math.PI;
    add(group, 'path', {
      d: `M${x} ${y}L${u} ${v}`,
      stroke: white,
      'stroke-width': 2.6,
      'stroke-dasharray': '7 5',
    });
    add(group, 'path', {
      d: 'M0 0L-13 -6L-13 6Z',
      transform: translate(u, v) + ' rotate(' + angle + ')',
      fill: white,
    });
  }
  for (const [start, end, heading, teams, order] of drill.rounds) {
    const group = layer(start, end);
    add(group, 'rect', { width: 440, height: 490, fill: navy, class: 'roster' });
    const card = drill.roundCardOffsetY
      ? add(group, 'g', { transform: translate(0, drill.roundCardOffsetY) })
      : group;
    add(card, 'rect', {
      x: 48,
      y: 210,
      width: 344,
      height: 120,
      rx: 14,
      fill: navy,
      stroke: '#8bd7d1',
      'stroke-width': 1.5,
    });
    for (const [y, text, size, fill] of [
      [238, heading, 15, '#a4ede5'],
      [277, teams, 27, white],
      [309, order, 16, lime],
    ])
      add(card, 'text', { x: 220, y, 'text-anchor': 'middle', 'font-size': size, fill }).textContent = text;
  }
  return (t) => {
    for (const [start, end, node] of ranges)
      attrs(node, { display: t >= start && t < end ? 'inline' : 'none' });
  };
}

// Keep at most one downloaded blob per pose. SVG object URLs remain scene-local.
const poses = new Map();
function poseBlob(id) {
  if (!poses.has(id))
    poses.set(
      id,
      fetch(
        '/assets/drills/poses/p' + id + '.png' + (id >= 28 ? '?v=a1a1' : id === 27 ? '?v=b5aa59d3956d' : ''),
      )
        .then((response) => {
          if (!response.ok) throw new Error('Missing drill illustration');
          return response.blob();
        })
        .catch((error) => {
          poses.delete(id);
          throw error;
        }),
    );
  return poses.get(id);
}
export async function makeScene(svg, drill, signal) {
  const tracks = drill.ballFree ? [] : (drill.ballTracks ?? [drill]);
  svg.innerHTML = court;
  const defs = svg.querySelector('defs');
  await Promise.all(
    drill.art.map(async (id) => {
      // Keep one decoded source per pose even when SVG <use> clones are uncached.
      const blob = await poseBlob(id);
      if (signal.aborted) throw new Error('Closed drill');
      const src = URL.createObjectURL(blob);
      signal.addEventListener('abort', () => URL.revokeObjectURL(src), { once: true });
      const image = add(defs, 'image', {
        id: 'drill-p' + id,
        width: 512,
        height: 512,
        href: src,
      });
      await image.decode();
    }),
  );
  const updateGuides = drill.zones && guides(svg, drill);
  const box = add(svg, 'g');
  for (const [fill, opacity] of [
    ['#95ffe2', 0.19],
    ['url(#drill-hatch)', 0.55],
  ])
    add(box, 'rect', { y: 185, width: 103, height: 59, rx: 6, fill, opacity });
  const steps = add(svg, 'path', {
    d: 'M228 489H151m10 -7l-10 7 10 7M132 367H296m-10 -7l10 7 -10 7M105 115V201m-6 -9l6 9 6 -9M356 213V117m-6 9l6 -9 6 9',
    stroke: white,
    'stroke-width': 2.4,
    'stroke-dasharray': '6 4',
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
  });

  // Ground marks sit behind all players. Ball faces and short trails sit above them.
  const markers = tracks.map(() =>
    [0, 1].map(() => add(svg, 'ellipse', { stroke: lime, 'stroke-width': 2.5, fill: 'none' })),
  );
  if (drill.ballTracks || drill.ballFree) {
    attrs(box, { display: 'none' });
    attrs(steps, { display: 'none' });
  }
  const overlay = drill.mountGuides?.(svg, add, attrs);
  const players = Object.keys(drill.roles)
    .reverse()
    .map((letter) => [letter, makePlayer(svg, letter, drill.mountFeet)]);

  const flights = tracks.map((track, i) => makeFlight(svg, track, markers[i], drill, box, steps));
  const scoreboard = drill.ballTracks
    ? makeCounters(svg, drill)
    : drill.metrics && makeMetrics(svg, drill.metrics);
  const label = add(svg, 'g', {
    'font-size': drill.ballTracks || drill.metrics ? 16 : drill.guide ? 14 : 12,
    'letter-spacing': 1,
  });
  const status = add(label, 'text', { x: 17, y: 506, fill: '#caf3e9', 'text-anchor': 'start' });
  const score = add(label, 'text', { x: 423, y: 506, fill: lime, 'text-anchor': 'end' });
  return (t) => {
    updateGuides?.(t);
    const frames = flights.map((draw) => draw(t));
    overlay?.(t);
    const i = frames[0]?.i ?? 0;
    let name = drill.status?.(t) ?? frames[0]?.name ?? '';
    const positions = drill.positions(t);
    const stopped = drill.stopped?.(t);
    for (const [letter, draw] of players)
      draw(
        drill.poseAt?.(t, letter) ?? player(drill, t, letter),
        positions[letter],
        !stopped && (drill.ballFree || frames.some((f) => f.active === letter)),
      );
    scoreboard?.(t, stopped);
    // Both players hold this frame before looping. Make the cut to the
    // opening setup explicit, even on a silent card with no caption.
    if (drill.endLabel && t === drill.duration) name = drill.endLabel;
    if (status.textContent !== name.toUpperCase()) status.textContent = name.toUpperCase();
    const result = drill.score(t, i);
    if (score.textContent !== result) score.textContent = result;
  };
}

function makeFlight(svg, track, rings, drill, box, steps) {
  const { shots, position = pos } = track;
  function ring(index, p, r, opacity) {
    attrs(rings[index], { cx: p.x, cy: p.y, rx: r, ry: r * 0.49, opacity });
  }
  const trail = Array.from({ length: 12 }, (_, i) =>
    add(svg, 'circle', { r: 5 - 0.25 * (12 - i), fill: lime }),
  );
  const ball = add(svg, 'g'),
    shadow = add(ball, 'ellipse', { rx: 7, ry: 3.8, fill: '#001d2f', opacity: 0.58 });
  const face = add(ball, 'g');
  if (track.key) attrs(ball, { 'data-ball': track.key });
  add(face, 'circle', {
    r: 8.5,
    fill: lime,
    stroke: track.outline || '#243d1d',
    'stroke-width': track.outline ? 2.3 : 1.6,
  });
  add(face, 'path', {
    d: 'M-6 -1q6 -1 7 -6',
    fill: 'none',
    stroke: white,
    'stroke-linecap': 'round',
    'stroke-width': 1.8,
  });
  return (t) => {
    const i = shotAt(shots, t),
      [start, who, , k, type] = shots[i],
      next = shots[i + 1],
      p = position(shots, i, t),
      dt = t - start;
    let name = shots[i][5] > 80 ? 'Lob' : 'In flight';
    if (!drill.ballTracks) {
      attrs(steps, { display: drill.footwork?.(t) ? 'inline' : 'none' });
      attrs(box, { display: type === 'serve' && !drill.customTarget ? 'inline' : 'none' });
      if (type === 'serve') attrs(box, { transform: translate(drill.serviceBox(t), 0) });
    }
    for (const node of rings) attrs(node, { opacity: 0 });
    // Wait until the volley contact has cleared to mark the next landing.
    const volley = shots[i - 1]?.[3] === 0;
    if (k && next && (!(track.key || drill.customTarget) || dt >= 0) && !(volley && dt < 0.22)) {
      const bounce = mix(start, next[0], k),
        land = position(shots, i, bounce),
        w = clip((t - bounce) / 0.45);
      ring(0, land, 19, 0.62 * (1 - w));
      if (w > 0 && w < 1) {
        ring(1, land, 9 + w * 28, 1 - w);
        name = 'Bounce';
      }
    }
    if (!who) {
      name =
        dt < 1
          ? shots[i][5] || 'Second bounce'
          : drill.zones
            ? 'Reset'
            : drill.footwork
              ? 'Switch positions'
              : 'New feeder';
      if (dt < 0.9 && !track.caught?.(start)) ring(1, p, 12 + dt * 26, 1 - dt);
    } else if (dt < 0) {
      name = dt < -1.201 ? 'Plan' : type === 'serve' ? 'Toss' : type === 'feed' ? 'Feed' : 'Drop-feed';
      if (type === 'drop' && dt > -0.54) ring(1, p, (dt + 0.54) * 50, -dt / 0.54);
    } else if (dt < 0.22) name = volley ? 'Volley' : 'Contact';
    else if (next?.[1] && next[0] - t < 0.39) name = next[1] + ' to hit';
    const active = who && next?.[1] && t > next[0] - 0.36 ? next[1] : who;
    trail.forEach((node, index) => {
      const j = 12 - index,
        back = t - j * 0.013;
      if (!who || back < start) {
        attrs(node, { opacity: 0 });
        return;
      }
      const old = position(shots, i, back);
      attrs(node, { cx: old.x, cy: old.y - old.h, opacity: 0.83 - 0.06 * j });
    });
    attrs(ball, { display: who || dt < (track.hold?.(start) ?? 0.9) ? 'inline' : 'none' });
    attrs(shadow, { cx: p.x, cy: p.y });
    attrs(face, { transform: translate(p.x, p.y - p.h) });

    return { i, name, active };
  };
}

function makeCounters(svg, drill) {
  const tiles = drill.ballTracks.map((track, i) => {
    const group = add(svg, 'g', { transform: translate(12 + i * 212, 10), 'data-counter': track.key });
    add(group, 'rect', { width: 204, height: 46, rx: 10, fill: '#193962' });
    add(group, 'text', { x: 12, y: 29, fill: white, 'font-size': 17 }).textContent = track.label;
    return add(group, 'text', { x: 191, y: 31, 'text-anchor': 'end', fill: lime, 'font-size': 22 });
  });
  const stop = add(svg, 'g', { 'data-stop': '' });
  add(stop, 'rect', { x: 12, y: 10, width: 416, height: 46, rx: 10, fill: '#ffde88' });
  add(stop, 'text', { x: 220, y: 41, 'text-anchor': 'middle', fill: navy, 'font-size': 24 }).textContent =
    'STOP · BOTH LANES';
  return (t, stopped) => {
    attrs(stop, { display: stopped ? 'inline' : 'none' });
    tiles.forEach((tile, i) => {
      const result = drill.ballTracks[i].count(t) + ' / ' + drill.goal;
      if (tile.textContent !== result) tile.textContent = result;
    });
  };
}

// Keep independent counts out of the playing area. Values are functions of
// the clock, so a chapter jump cannot double-count a completed action.
function makeMetrics(svg, metrics) {
  const width = 428 / metrics.length;
  const tiles = metrics.map(([label, value], i) => {
    const group = add(svg, 'g', { transform: translate(10 + i * width, 10), 'data-counter': label });
    add(group, 'rect', { width: width - 8, height: 46, rx: 10, fill: '#193962' });
    add(group, 'text', { x: 10, y: 29, fill: white, 'font-size': 16 }).textContent = label;
    const node = add(group, 'text', {
      x: width - 18,
      y: 30,
      fill: lime,
      'text-anchor': 'end',
      'font-size': 21,
    });
    return (t) => {
      const result = String(value(t));
      if (node.textContent !== result) node.textContent = result;
    };
  });
  return (t) => tiles.forEach((update) => update(t));
}
