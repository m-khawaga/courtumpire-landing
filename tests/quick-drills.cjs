// BROWSER_CHANNEL=msedge node tests/quick-drills.cjs. DRILL_PROOF optionally saves review stills.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const server = require('../scripts/preview.cjs');
const proof = process.env.DRILL_PROOF;
// Independent shot lists. A dash is a dead ball, not another stroke.
const advanced = {
  'forehand-backhand-eight': 'ABABABABA-ABA-',
  'controlled-overhead-feed': 'BA-BA-',
  'slice-low-lane': 'ABABABA-BAB-',
};
const order = {
  ...advanced,
  'mini-court-depth-ladder': 'ABABABA-BA',
  'serve-return-target': 'AB-AB-',
  'crosscourt-change-line': 'ABABABAB-BA',
  'team-consistency': 'ACBDACBDA-BDA',
  'net-baseline-teams': 'CADBCA-ACBD',
  'doubles-partner-rotation': 'ACADB-AD-',
  'approach-and-first-volley': 'BABA-BABA-',
  'serve-plus-one-decision': 'ABA-ABA-',
  'paired-approach-transition': 'CACADB-DBDBCA',
  'doubles-lob-switch-point': 'CBCA-DADBC',
  'middle-then-wide-doubles': 'ACBDACBD-CAD',
  'pressure-point-team-budget': 'ACADB-ADA-',
};
const sizes = [
  [1366, 768],
  [1920, 1080],
  [360, 800],
  [412, 915],
  [390, 844],
];
(async () => {
  const { plans, sessionFor } = await import('../scripts/practice-plans.mjs');
  const { total } = await import('../practice/core.mjs');
  const { byId } = await import('../practice/catalogue.mjs');
  const { illustrations, openingPath, openingKey } = await import('../practice/illustrations.mjs');
  const { loadDrill } = await import('../practice/drill-loader.mjs');
  const { shotAt, pos, player } = await import('../practice/drill-motion.mjs');
  assert.equal(byId.size, 50);
  const pilots = ['solo-serve-targets','three-player-volley','shadow-recovery'];
  const original = new Set([...pilots, 'parallel-lane-pairs', 'crosscourt-rally', 'doubles-serve-return', ...Object.keys(order)]);
  assert.deepEqual(new Set(illustrations.keys()), new Set(byId.keys()));
  for (const id of original) assert(illustrations.has(id));
  assert.deepEqual(
    new Set(plans.flatMap((p) => sessionFor(p).blocks.map((b) => b.id))),
    new Set([...original].filter((id) => !pilots.includes(id) && id !== 'parallel-lane-pairs' && !Object.hasOwn(advanced, id))),
  );
  assert.deepEqual(
    plans.map((p) => total(sessionFor(p))),
    [60, 90, 60, 90],
  );
  for (const id of illustrations.keys()) {
    const { diagram, ...coaching } = byId.get(id);
    const { panels, lessons } = await loadDrill(id);
    if (id === 'solo-serve-targets') {
      assert.match(coaching.setup,/wide half.*your target/);
      assert.match(lessons[0][2], /shaded half marked WIDE/);
      assert.match((await loadDrill(id)).printKey, /WIDE = shaded half/);
      assert.equal(diagram.targets[0][4], 'Wide');
    }
    if (!original.has(id) && /\bT\b/.test(JSON.stringify(coaching)))
      assert.deepEqual([diagram.targets.map(t => t[4]), openingKey(id)], [['T'], 'T = shaded target'], id);
    assert.doesNotMatch(
      JSON.stringify([original.has(id) ? coaching : null, panels, lessons]),
      /\bT\b/,
      id + ' unexplained diagram symbol',
    );
    if (
      [
        'slice-low-lane',
        'controlled-overhead-feed',
        'serve-return-target',
        'serve-plus-one-decision',
        'approach-and-first-volley',
        'middle-then-wide-doubles',
      ].includes(id)
    )
      assert.match(diagram.description, /\bT\b/, id + ' simple diagram key');
  }
  if (proof) fs.mkdirSync(proof, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const ctx = await browser.newContext({ reducedMotion: 'reduce' }),
      errors = [];
    await ctx.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
    const p = await ctx.newPage();
    p.on('pageerror', (err) => errors.push(err.message));
    p.setDefaultTimeout(10000);
    for (const [id, expected] of Object.entries(order)) {
      const d = await loadDrill(id),
        letters = Object.keys(d.roles),
        path = '/tennis-drills/' + id + '/';
      assert.equal(
        d.shots
          .filter((s) => s[0] <= d.duration)
          .map((s) => s[1] || '-')
          .join(''),
        expected,
        id,
      );
      assert.equal(letters.length, byId.get(id).players[0]);
      assert.equal(d.panels.length, 6);
      assert.equal(d.lessons[0][0], 0);
      const samples = new Set([0, d.duration, ...d.lessons.map((e) => e[0]), ...d.panels.map((e) => e[0])]);
      const landings = [];
      for (const [i, [at, l, point, k, kind, arc]] of d.shots.entries()) {
        if (at > d.duration) break;
        samples.add(at);
        if (i && !kind) {
          const prev = pos(d.shots, i - 1, at);
          assert(
            Math.hypot(prev.x - point[0], prev.y - point[1], prev.h - point[2]) < 0.001,
            id + ' continuous contact ' + at,
          );
        }
        if (!l) continue;
        if (!d.shots[i + 1]) {
          // The second net-team example holds on D meeting B's drive in the air.
          assert.deepEqual([id, at, l, d.shots[i - 1][3]], ['net-baseline-teams', d.duration, 'D', 0]);
          continue;
        }
        const end = d.shots[i + 1][0],
          bounce = at + k * (end - at);
        if (!k) {
          assert(d.shots[i + 1][1]);
          continue;
        }
        if (bounce > d.duration) continue;
        const b = pos(d.shots, i, bounce);
        assert(b.h < 0.001 && b.x > 28 && b.x < 411 && b.y >= 96 && b.y <= 462, id + ' bounce ' + at);
        if (kind === 'serve')
          assert(b.y > 181 && b.y < 251 && (b.x - 220) * (point[0] - 220) < 0, 'diagonal serve');
        if (arc > 80) assert(pos(d.shots, i, (at + bounce) / 2).h > 145, 'high lob');
        landings.push([b.x, b.y]);
        samples.add(Math.round(bounce * 100) / 100);
      }
      if (id === 'forehand-backhand-eight') {
        assert.deepEqual(landings.map(([x]) => (x < 220 ? 'L' : 'R')).join(''), 'LLRRLLRRLRLL');
        assert.equal(d.score(13.1), '1 PATTERN');
        assert.equal(d.score(23), '2 PATTERNS');
      }
      if (id === 'controlled-overhead-feed') {
        const target = ([x, y]) => x >= 236 && x <= 325 && y >= 104 && y <= 172;
        assert(target(landings[1]) && !target(landings[3]));
        assert.deepEqual(
          [6.4, 16.4].map((t) => d.score(t)),
          ['2 POINTS', '1 POINT'],
        );
      }
      if (id === 'slice-low-lane') {
        assert(landings.slice(0, 7).every(([x]) => x < 220));
        assert(landings[7][0] > 220 && landings[8][0] > 220 && landings[9][0] < 220);
        assert.equal(d.score(30.7), 'WRONG LANE');
      }
      if (id === 'middle-then-wide-doubles') {
        assert(landings.slice(1, 5).every(([x]) => Math.abs(x - 220) < 21));
        assert(landings[5][0] > 290);
      }
      if (id === 'serve-return-target') assert(landings[1][1] > 377 && landings[3][1] > 377);
      if (id === 'serve-plus-one-decision') assert(landings[2][0] > 220 && landings[5][0] < 220);
      if (id === 'doubles-partner-rotation')
        assert.deepEqual(
          d.rounds.map((r) => r[5]),
          ['ACBD', 'ADBC', 'ABCD'],
        );
      if (id === 'doubles-partner-rotation') {
        assert.match(d.lessons[0][2], /two consecutive points. A starts, then C, then B/);
        assert.deepEqual(
          d.rounds.map((r) => r[4]),
          ['D serves next · D → A → C', 'B serves next · B → D → A', 'C serves next · C → B → D'],
        );
      }
      if (id === 'pressure-point-team-budget') {
        const stages = [
          [0, 'BONUSES LEFT · AB 1 · CD 1'],
          [1.9, 'BONUSES LEFT · AB 0 · CD 1'],
          [3.8, 'AB BONUS ACTIVE'],
          [16.4, 'SCORE · AB 2–0 CD'],
          [19, 'BONUSES LEFT · AB 0 · CD 0'],
          [22, 'CD BONUS ACTIVE'],
          [30.1, 'SCORE · AB 3–0 CD'],
          [34, 'ROUND RESET'],
          [38, 'BONUSES LEFT · AC 1 · BD 1'],
        ];
        for (const [j, [at, label]] of stages.entries()) {
          assert.equal(d.score(at), label);
          if (j) assert.equal(d.score(at - 0.01), stages[j - 1][1]);
        }
        assert.deepEqual(
          d.shots.filter((s) => !s[1]).map((s) => s[0]),
          [16.4, 30.1],
        );
      }
      // Expectations are independent of the animation's cue list.
      const onLanding = {
        'middle-then-wide-doubles': [
          [1, '1 LANDED'],
          [2, '2 LANDED'],
          [3, '3 LANDED'],
          [4, 'OPEN • 4 IN'],
          [10, '1 LANDED'],
          [11, '2 LANDED'],
        ],
        'serve-return-target': [
          [0, 'A 1   B 0'],
          [3, 'A 2   B 1'],
        ],
        'serve-plus-one-decision': [
          [0, 'A 1   B 0'],
          [1, 'A 1   B 1'],
          [4, 'A 3   B 1'],
          [5, 'A 3   B 2'],
        ],
        'approach-and-first-volley': [
          [1, '1 OF 10'],
          [6, '3 OF 10'],
        ],
      };
      for (const [index, expected] of onLanding[id] || []) {
        const [at, , , fraction] = d.shots[index],
          t = at + fraction * (d.shots[index + 1][0] - at);
        assert.notEqual(d.score(t - 0.01), expected);
        assert.equal(d.score(t + 0.001), expected);
        samples.add(Math.floor((t - 0.01) * 100) / 100);
        samples.add(Math.ceil((t + 0.001) * 100) / 100);
      }
      const poses = new Set();
      for (let j = 0; j <= d.duration * 50; j++) {
        const t = j / 50,
          positions = d.positions(t);
        for (const [i, l] of letters.entries()) {
          const [x, y, side] = positions[l];
          assert(
            x + side * 49 >= 13 && x + side * 49 <= 427 && y > 65 && y < 490,
            id + ' visible badge ' + t,
          );
          if (!d.rounds.some(([from, to]) => t >= from && t < to))
            assert.equal(y > 280, ['near', 'net'].includes(d.roles[l]), id + ' side ' + t);
          for (const other of letters.slice(i + 1)) {
            const [u, v] = positions[other];
            assert(Math.hypot(x - u, y - v) > 100, id + ' collision ' + t);
          }
          poses.add(player(d, t, l).pose);
        }
      }
      assert.deepEqual(poses, new Set(d.art));
      const frames = [...samples]
        .sort((a, b) => a - b)
        .map((t) => {
          const i = shotAt(d.shots, t),
            [at, who, , k] = d.shots[i],
            b = pos(d.shots, i, t),
            next = d.shots[i + 1];
          return {
            t,
            xy: [b.x, b.y - b.h],
            title: d.lessons.findLast((e) => e[0] <= t)[1],
            chapter: d.chapters.findLast((e) => e[0] <= t)[1],
            positions: d.positions(t),
            score: d.score(t, i),
            poses: Object.fromEntries(letters.map((l) => [l, player(d, t, l).pose])),
            bounce: !!(k && next && Math.abs(t - (at + k * (next[0] - at))) < 0.009),
            live: !!who || t - at < 0.9,
          };
        });
      const demo = p.locator('.drill-demo');
      const seek = (t) =>
        p.locator('.drill-track input').evaluate((e, t) => {
          e.value = t;
          e.dispatchEvent(new Event('input'));
        }, t);
      const snap = async (name, el = demo) => {
        if (!proof) return;
        // Capture document coordinates from the top so a sticky header cannot
        // float across a tall element during a stitched screenshot.
        await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        await p.evaluate(() => document.fonts.ready);
        const box = await el.boundingBox();
        await p.screenshot({ fullPage: true, clip: box, path: proof + '/' + id + '-' + name + '.png' });
      };
      await p.goto(origin + path);
      if (await p.locator('[data-choice=rejected]').isVisible())
        await p.locator('[data-choice=rejected]').click();
      await demo.scrollIntoViewIfNeeded();
      await p.locator('.show-player').waitFor();
      assert.equal(await p.locator('.drill-track input').inputValue(), '0');
      const href = await demo.locator('a[download]').getAttribute('href');
      assert.equal(new URL(href, origin).href, origin + '/assets/drills/' + id + '.pdf?v=' + (pilots.includes(id) ? 'a12' : 'advanced1'));
      const pdf = await ctx.request.get(new URL(href, origin).href);
      assert.equal(pdf.headers()['content-type'], 'application/pdf');
      assert((await pdf.body()).subarray(0, 5).equals(Buffer.from('%PDF-')));
      const opening = await ctx.request.get(origin + openingPath(id));
      assert.equal(opening.headers()['content-type'], 'image/png');
      assert((await opening.body()).length > 10000);
      const result = await demo.evaluate((e, frames) => {
        const svg = e.querySelector('.drill-player svg'),
          bar = e.querySelector('input'),
          face = svg.querySelector('circle[r="8.5"]').parentElement;
        const players = [...svg.querySelectorAll('circle[r="13.2"]')];
        const near = (a, b) => Math.abs(a - b) < 0.03;
        for (const f of frames) {
          bar.value = f.t;
          bar.dispatchEvent(new Event('input'));
          const matrix = face.transform.baseVal.getItem(0).matrix;
          if (
            !near(matrix.e, f.xy[0]) ||
            !near(matrix.f, f.xy[1]) ||
            !!face.getBoundingClientRect().width !== f.live
          )
            return 'ball ' + f.t;
          if (
            f.bounce &&
            ![...svg.querySelectorAll(':scope > ellipse')].some(
              (n) => +n.getAttribute('opacity') > 0 && Math.abs(+n.getAttribute('cx') - matrix.e) < 2,
            )
          )
            return 'ring ' + f.t;
          if (
            e.querySelector('.drill-cue strong').textContent !== f.title ||
            e.querySelector('button[aria-pressed=true]').textContent.trim().replace(/^\d+ /, '') !==
              f.chapter ||
            svg.querySelector('[letter-spacing] text:last-child').textContent !== f.score
          )
            return 'cue ' + f.t;
          const [status, score] = svg.querySelectorAll('[letter-spacing] text');
          if (status.getBBox().x + status.getBBox().width + 6 > score.getBBox().x)
            return 'score overlap ' + f.t;
          if (f.t === Number(bar.max) && status.textContent !== 'REPLAY NEXT') return 'missing replay cue';
          if (
            f.t === Number(bar.max) &&
            bar.nextElementSibling.textContent !== bar.max + ' / ' + bar.max + ' s'
          )
            return 'incomplete timeline at replay';
          if (players.length !== Object.keys(f.positions).length) return 'count';
          for (const badge of players) {
            const id = badge.nextElementSibling.textContent,
              g = badge.parentElement.parentElement,
              shadow = g.querySelector('ellipse'),
              use = g.querySelector('use:last-child');
            if (
              !near(+shadow.getAttribute('cx'), f.positions[id][0]) ||
              !near(+shadow.getAttribute('cy'), f.positions[id][1]) ||
              use.getAttribute('href') !== '#drill-p' + f.poses[id] ||
              !badge.getBoundingClientRect().width
            )
              return id + ' pose ' + f.t;
          }
        }
        return 'ok';
      }, frames);
      assert.equal(result, 'ok', id + ' ' + result);
      for (const [j, [at]] of d.chapters.entries()) {
        await p
          .locator('.drill-chapters button')
          .nth(j)
          .evaluate((b) => b.click());
        assert.equal(+(await p.locator('.drill-track input').inputValue()), at);
      }
      // Reduced motion holds until explicitly started. Exercise the real end pause
      // and the subsequent replay, including the final frame on the slider.
      await seek(d.duration - 0.2);
      await demo
        .locator('.drill-player svg')
        .evaluate((svg) => svg.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const play = demo.locator('.drill-controls button').first();
      await play.evaluate((b) => b.click());
      await p.waitForFunction(() => {
        const e = document.querySelector('.drill-track input');
        return e.value === e.max;
      });
      await p.waitForTimeout(380);
      assert.equal(Number(await demo.locator('input').inputValue()), d.duration);
      await p.waitForFunction(() => +document.querySelector('.drill-track input').value < 1);
      await play.evaluate((b) => b.click());
      const paused = await demo.locator('input').inputValue();
      await p.waitForTimeout(100);
      assert.equal(await demo.locator('input').inputValue(), paused);
      if (proof)
        for (const [j, [at]] of d.panels.entries()) {
          await seek(at);
          await snap('step' + (j + 1), demo.locator('.drill-player svg'));
        }
      await seek(d.panels[2][0] + 0.4);
      for (const [width, height] of sizes) {
        await p.setViewportSize({ width, height });
        assert(
          await demo.evaluate(
            (e) =>
              document.documentElement.scrollWidth <= innerWidth &&
              !e.querySelector(':scope > .court-figure').offsetHeight &&
              Math.abs(
                e.querySelector('.drill-player svg').clientWidth /
                  e.querySelector('.drill-player svg').clientHeight -
                  440 / 518,
              ) < 0.01,
          ),
          id + ' width ' + width,
        );
        if (width === 1366 || width === 390)
          await snap(width === 390 ? 'mobile' : 'desktop', width === 390 ? demo : p.locator('.detail-grid'));
      }
      assert.equal(await demo.locator('.drill-options button').count(),0);
      await p.emulateMedia({media:'print'});
      assert(await demo.locator(':scope > .court-figure').isVisible());
      assert(await demo.locator('.drill-player').isHidden());
      await snap('schematic', demo.locator(':scope > .court-figure'));
      await p.emulateMedia({media:'screen'});
      assert(await demo.locator(':scope > .court-figure').isHidden());
      for (const theme of ['light', 'dark']) {
        await p.goto(origin + path + '?cu-app=1&cu-theme=' + theme);
        await demo.scrollIntoViewIfNeeded();
        await p.locator('.show-player').waitFor();
        assert(await demo.locator('a[download]').isHidden());
        await seek(d.panels[theme === 'light' ? 1 : 3][0] + 0.38);
        await snap(theme);
      }
      console.log(
        id,
        frames.length,
        'rendered moments,',
        landings.length,
        'landings, 5 sizes, both themes, handout and print OK',
      );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
