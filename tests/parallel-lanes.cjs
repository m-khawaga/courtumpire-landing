// Run with node tests/parallel-lanes.cjs (BROWSER_CHANNEL is optional).
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');
const id = 'parallel-lane-pairs';

(async () => {
  const { loadDrill } = await import('../practice/drill-loader.mjs');
  const { shotAt, pos, mix } = await import('../practice/drill-motion.mjs');
  const d = await loadDrill(id);
  const [left, right] = d.ballTracks;
  assert.equal(d.ballTracks.length, 2);
  assert.deepEqual(
    d.art.slice().sort((a, b) => a - b),
    [0, 1, 3, 4, 9, 10, 13, 18],
  );
  const counts = (t) => d.ballTracks.map((track) => track.count(t));
  assert.deepEqual(counts(4.87), [0, 0]);
  assert.deepEqual(counts(17.4), [6, 5]);
  assert.deepEqual(counts(18), [6, 6]);
  assert.deepEqual(counts(22.8), [0, 0]);
  assert.deepEqual(counts(28.1), [0, 0]);
  assert.deepEqual(counts(39.2), [1, 1]);
  assert.deepEqual(counts(49.1), [0, 0]);
  assert.deepEqual(counts(55.94), [2, 2]);
  assert.equal(d.score(17.4) === 'BOTH AT SIX', false);
  assert.equal(d.score(18), 'BOTH AT SIX');
  const sample = (track, t) => track.position(track.shots, shotAt(track.shots, t), t);
  assert(sample(left, d.stop - 0.001).x < 220 && sample(left, d.stop + 0.001).x > 220);
  assert(!d.stopped(d.stop - 0.001) && d.stopped(d.stop) && d.stopped(28.04));
  assert(!d.shots.some(([time, who]) => who && time >= d.stop && time < 34.4));
  for (let t = d.stop; t < 29.55; t += 0.01) assert.deepEqual(d.positions(t), d.positions(27));
  const contacts = [],
    landings = [];
  for (const [lane, track] of d.ballTracks.entries()) {
    const s = track.shots;
    assert.equal(s.map((e) => e[1] || '-').join(''), ['ACACACA-CA-AC-DAD-', 'BDBDBDB-DB-BD-CBC-'][lane]);
    assert.equal(
      s
        .filter((e) => e[4] === 'drop')
        .map((e) => e[1])
        .join(''),
      lane ? 'BDBC' : 'ACAD',
    );
    for (const [i, [at, who, point, k, kind]] of s.entries()) {
      if (!who) continue;
      assert.equal(point[0] > 220 ? 1 : 0, lane);
      const [end, next] = s[i + 1],
        bounce = mix(at, end, k),
        land = pos(s, i, bounce);
      assert(k > 0 && k < 1 && Math.abs(land.h) < 1e-8);
      assert(who === 'A' || who === 'B' ? land.y < 279 : land.y > 279);
      const legal = at !== 25.25;
      assert.equal(track.count(bounce + 0.001) - track.count(bounce - 0.001), legal && !kind ? 1 : 0);
      assert(Math.abs(sample(track, at - 0.0001).h - point[2]) < 0.001);
      assert(Math.abs(sample(track, at - 0.0001).x - point[0]) < 0.01);
      if (next) assert.notEqual(next, who);
      contacts.push([at, who, track.key]);
      landings.push([bounce, track.key]);
      for (let t = at; t < end; t += 0.005) {
        const p = sample(track, t);
        assert(p.h >= 0 && p.x >= 106 && p.x <= 334);
        if (Math.abs(p.y - 279) < 0.8) assert(p.h > 28, 'net clearance ' + t);
        if (Math.abs(t - bounce) > 0.001) assert(p.h > 0);
        assert.equal(p.x > 220, !!lane || (at === 25.25 && t >= d.stop));
        const roles = t < 42 ? 'ACBD' : 'ADBC';
        for (const [letter, [x, y]] of Object.entries(d.positions(t))) {
          assert.equal(x < 220, roles.indexOf(letter) < 2);
          assert.equal(y > 279, 'AB'.includes(letter));
        }
      }
    }
  }
  assert.notEqual(landings[0][0], landings[landings.length / 2][0]);
  console.log(contacts.length, 'grounded strokes, one bounce each, two independent lanes and shared stop OK');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    );
    await page.goto(origin + '/tennis-drills/' + id + '/?cu-app=1&cu-theme=dark');
    await page.locator('.drill-demo').scrollIntoViewIfNeeded();
    await page.locator('.show-player').waitFor();
    const metrics = await page.locator('.drill-demo').evaluate(
      (demo, { contacts, landings, stop }) => {
        const svg = demo.querySelector('svg'),
          bar = demo.querySelector('input');
        const set = (t) => {
          bar.value = t.toFixed(2);
          bar.dispatchEvent(new Event('input'));
        };
        const xy = (e, [x, y]) =>
          new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse().multiply(e.getScreenCTM()));
        const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        // Independent string-centre and planted-shoe landmarks in the 512 canvas.
        const marks = {
          A: [1, [436, 268], [66, 506], [149, 506]],
          B: [18, [422, 286], [308, 496], [344, 470]],
          C: [4, [62, 228], [367, 490], [382, 490]],
          D: [13, [78, 240], [409, 486], [379, 471]],
        };
        let maxSole = 0,
          maxStrings = 0,
          n = 0;
        for (const [at, who, key] of contacts) {
          set(at);
          const [pose, racket, foot, base] = marks[who],
            use = svg.querySelector('use[href="#drill-p' + pose + '"]:last-child');
          if (!use || +use.getAttribute('opacity') !== 1) throw Error('pose ' + at);
          const ball = svg.querySelector('[data-ball="' + key + '"] circle');
          maxStrings = Math.max(maxStrings, dist(xy(use, racket), xy(ball, [0, 0])));
          const planted = xy(use, foot);
          for (let j = -55; j <= 55; j++) {
            set(at + j / 100);
            for (const slot of use.parentNode.children)
              if (+slot.getAttribute('opacity')) {
                const current = slot.getAttribute('href') === '#drill-p' + pose;
                maxSole = Math.max(maxSole, dist(planted, xy(slot, current ? foot : base)));
                n++;
              }
          }
        }
        for (const [at, key] of landings) {
          set(at);
          const ball = svg.querySelector('[data-ball="' + key + '"]');
          if (
            dist(
              xy(ball.querySelector('circle'), [0, 0]),
              xy(
                ball.querySelector('ellipse'),
                ['cx', 'cy'].map((k) => +ball.querySelector('ellipse').getAttribute(k)),
              ),
            ) > 1
          )
            throw Error('bounce ' + at);
        }
        const state = (t) => {
          set(t);
          return [
            ...[...svg.querySelectorAll('[data-counter] text:last-child')].map((e) => e.textContent),
            svg.querySelector('[data-stop]').getAttribute('display'),
            ...[...svg.querySelectorAll('[data-ball][display=inline]>g')].map((e) =>
              e.getAttribute('transform'),
            ),
            demo.querySelector('.drill-cue strong').textContent,
            ...[...svg.querySelectorAll('use')]
              .filter((e) => +e.getAttribute('opacity'))
              .map((e) => e.parentNode.getAttribute('transform') + e.getAttribute('href')),
          ];
        };
        const before = state(17.4);
        if (before[0] !== '6 / 6' || before[1] !== '5 / 6' || state(18)[1] !== '6 / 6')
          throw Error('counter');
        if (state(stop - 0.02)[2] !== 'none' || state(stop + 0.02)[2] !== 'inline') throw Error('stop');
        for (const at of [3, 6, 14, 23.5, 26.9, 35, 49.5, 53]) {
          set(at);
          if (svg.querySelectorAll('[data-ball][display=inline]').length !== 2)
            throw Error('ball count ' + at);
        }
        state(53);
        state(44);
        state(27);
        if (JSON.stringify(before) !== JSON.stringify(state(17.4))) throw Error('stale seek');
        return { maxSole, maxStrings, n };
      },
      { contacts, landings, stop: d.stop },
    );
    console.log(metrics);
    assert(metrics.maxSole <= 2 && metrics.maxStrings < 0.03);
    const bar = page.locator('.drill-track input'),
      buttons = page.locator('.drill-controls button');
    await page.locator('.drill-chapters button').nth(5).click();
    assert(await page.locator('[data-stop]').isVisible());
    await buttons.nth(1).click();
    assert.equal(+(await bar.inputValue()), 0);
    await buttons.nth(2).click();
    assert.match(await buttons.nth(2).textContent(), /0.5/);
    await buttons.first().click();
    await page.waitForFunction(() => +document.querySelector('.drill-track input').value > 0.18);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
    const paused = await bar.inputValue();
    await page.waitForTimeout(260);
    assert.equal(await bar.inputValue(), paused);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
    await page.waitForFunction((v) => +document.querySelector('.drill-track input').value > +v, paused);
    await buttons.first().click();
    await buttons.nth(2).click();
    await bar.evaluate((e) => {
      e.value = +e.max - 0.2;
      e.dispatchEvent(new Event('input'));
    });
    await buttons.first().click();
    await page.waitForFunction(() => document.querySelector('.drill-track input').value === '57.6');
    await page.waitForFunction(() => +document.querySelector('.drill-track input').value < 1);
    // Observe a complete natural-speed loop. Do not fast-forward the player clock.
    const replay = await page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const timeline = document.querySelector('.drill-track input'),
            labels = [];
          const began = performance.now();
          let ended = false;
          function frame(now) {
            const t = +timeline.value,
              label = document.querySelector('.drill-cue strong').textContent;
            if (ended && t < 1) return resolve(labels);
            if (label !== labels.at(-1)) labels.push(label);
            if (t === +timeline.max) ended = true;
            if (now - began > 80000) return reject(new Error('missing replay'));
            requestAnimationFrame(frame);
          }
          requestAnimationFrame(frame);
        }),
    );
    assert.deepEqual(
      replay,
      d.lessons.map((c) => c[1]),
    );
    console.log('Dual playback, background, chapters, speed, restart and replay OK');
  } finally {
    await browser.close();
  }
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.close());
