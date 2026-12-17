// BROWSER_CHANNEL=msedge node tests/animation-1a.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');
const pilots = ['solo-serve-targets', 'three-player-volley', 'shadow-recovery'];
const counts = (d, t) => d.metrics.map(([, value]) => value(t));
(async () => {
  const { byId } = await import('../practice/catalogue.mjs');
  const { illustrations } = await import('../practice/illustrations.mjs');
  const { loadDrill } = await import('../practice/drill-loader.mjs');
  const { inTarget } = await import('../practice/sequences/solo-serve-targets.mjs');
  const drills = await Promise.all(pilots.map(loadDrill));
  const [serve, volley, shadow] = drills;
  assert.equal(byId.size, 50);
  assert.deepEqual(
    [1, 2, 3, 4].map((n) => [...illustrations.keys()].filter((k) => byId.get(k).players[0] === n).length),
    [2, 9, 1, 9],
  );
  assert.deepEqual(serve.shots.map((s) => s[1]).join(''), 'AAAAAAAAAA');
  const expected = [true, false, true, false, true, true, true, false, true, true];
  for (const [j, hit] of expected.entries()) {
    const i = j * 2,
      [start, , [x], k] = serve.shots[i],
      end = serve.shots[i + 1][0],
      ad = j >= 5;
    assert.equal(x < 220, ad);
    assert.equal(serve.poseAt(start).flip, 1);
    const land = start + k * (end - start),
      p = serve.position(serve.shots, i, land);
    assert.equal(inTarget(p.x, p.y, ad), hit);
    assert(p.h < 1e-6);
    assert.equal(serve.score(land + 0.001), hit ? 'TARGET +1' : 'MISS · 0');
    assert.deepEqual(counts(serve, land + 0.001), [
      (j % 5) + 1 + ' / 5',
      expected.slice(ad ? 5 : 0, j + 1).filter(Boolean).length,
    ]);
    assert.equal(counts(serve, land - 0.001)[0], (j % 5) + ' / 5');
    if (i + 2 < serve.shots.length) assert(serve.shots[i + 2][0] - end > 2.1);
  }
  assert.equal(volley.shots.map((s) => s[1] || '-').join(''), 'ABACABACA-ABA-ABACA-CACBC-');
  for (const [time, cycles, best] of [
    [8.39, 0, 0],
    [8.4, 1, 1],
    [13.8, 2, 2],
    [19, 0, 2],
    [23.1, 0, 2],
    [31.9, 1, 2],
    [42.4, 0, 2],
    [49.4, 1, 2],
  ])
    assert.deepEqual(counts(volley, time), [cycles, best]);
  const old = volley.positions(0),
    roles = volley.positions(41);
  for (const [a, b] of ['AB', 'BC', 'CA']) assert.deepEqual(roles[a], old[b]);
  for (const d of [serve, volley]) {
    let lowest = Infinity;
    for (const [i, [start, id, xyz, k]] of d.shots.entries()) {
      if (!id) continue;
      const [end, receiver, target] = d.shots[i + 1];
      if (d === volley) assert.equal(k, receiver ? 0 : 1);
      let last;
      for (let j = 0; j <= 480; j++) {
        const p = d.position(d.shots, i, start + ((end - start) * j) / 480);
        if (last) assert(Math.hypot(p.x - last.x, p.y - last.y, p.h - last.h) < 2.1);
        if (Math.abs(p.y - 279) < 1) lowest = Math.min(lowest, p.h);
        if (receiver) assert(p.h > 30);
        if (j === 0 || j === 480) {
          const [x, y, h] = j ? target : xyz;
          assert(Math.hypot(x - p.x, y - p.y, h - p.h) < 0.001);
        }
        last = p;
      }
    }
    console.log(d === serve ? 'serve' : 'volley', 'minimum net height', lowest);
    assert(Number.isFinite(lowest) && lowest > 29);
  }
  assert.equal(shadow.shots.length, 0);
  for (let i = 0; i < 4; i++) {
    const t = 10 + 9 * i;
    assert.equal(shadow.positions(t - 4).A[0], i % 2 ? 77 : 363);
    assert.equal(shadow.poseAt(t - 4).pose, i % 2 ? 19 : 1);
    assert.equal(shadow.positions(t).A[0], 220);
    assert.deepEqual(counts(shadow, t), [i + 1 + ' / 4', '20 s']);
    assert.equal(counts(shadow, t - 0.01)[0], i + ' / 4');
  }
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const home = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const p = await browser.newPage({ reducedMotion: 'reduce' });
    await p.route('**/*', (r) => (new URL(r.request().url()).origin === home ? r.continue() : r.abort()));
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    for (const [i, id] of pilots.entries()) {
      const d = drills[i];
      await p.goto(home + '/tennis-drills/' + id + '/?cu-app=1&cu-theme=dark');
      await p.locator('.drill-demo').scrollIntoViewIfNeeded();
      await p.locator('.show-player').waitFor();
      const proof = await p.evaluate(
        ({ contacts, chapters, n, seconds }) => {
          const bar = document.querySelector('.drill-track input'),
            svg = document.querySelector('.drill-player svg');
          const set = (t) => {
            bar.value = t.toFixed(2);
            bar.dispatchEvent(new Event('input'));
          };
          const xy = (e, [x, y]) =>
            new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse().multiply(e.getScreenCTM()));
          const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
          const marks = {
            2: [318, 42],
            25: [365, 284],
            26: [139, 281],
            12: [110, 94],
            29: [51, 158],
            31: [432, 102],
          };
          const plants = { 25: [266, 494], 26: [185, 494], 12: [150, 486], 29: [123, 497], 31: [416, 497] };
          let error = 0,
            drift = 0,
            foot = 0;
          for (const [at, pose] of contacts) {
            set(at);
            const sprite = svg.querySelector('use[href="#drill-p' + pose + '"][opacity="1"]');
            const face = svg.querySelector('circle[r="8.5"]');
            error = Math.max(error, distance(xy(sprite, marks[pose]), xy(face, [0, 0])));
            if (plants[pose]) {
              const ground = xy(sprite, plants[pose]);
              for (let j = -15; j <= 20; j++) {
                set(at + j / 100);
                drift = Math.max(drift, distance(ground, xy(sprite, plants[pose])));
              }
            }
          }
          const label = () =>
            [...svg.querySelectorAll('text')]
              .filter((e) => e.getClientRects().length)
              .map((e) => e.textContent)
              .join();
          const snapshot = () =>
            JSON.stringify(
              [label(), ...svg.querySelectorAll('use[opacity="1"]')].map((e) =>
                typeof e === 'string' ? e : e.getAttribute('href') + JSON.stringify(e.getCTM().toString()),
              ),
            );
          for (let i = chapters.length - 1; i >= 0; i--) {
            set(chapters[i][0]);
            const reference = snapshot();
            set(seconds);
            document.querySelectorAll('.drill-chapters button')[i].click();
            if (snapshot() !== reference || +bar.value !== chapters[i][0]) throw Error('seek ' + i);
          }
          let previous;
          for (let j = 0; j <= seconds * 30; j++) {
            set(j / 30);
            if (svg.querySelectorAll('circle[r="13.2"]').length !== n) throw Error('player count');
            if (!contacts.length) {
              if (svg.querySelector('circle:not([r="13.2"]),ellipse[stroke]')) throw Error('ball artefact');
              const rig = svg.querySelector('clipPath').parentElement;
              if (rig.getAttribute('display') === 'inline') {
                const [, left, right] = rig.querySelectorAll('use');
                const soles = [xy(left, [149, 506]), xy(right, [366, 506])];
                if (previous)
                  foot = Math.max(foot, Math.min(...soles.map((p, i) => distance(p, previous[i]))));
                previous = soles;
              } else previous = null;
            }
          }
          if (!contacts.length) {
            set(15.32);
            const arm = svg.querySelector('use[clip-path="url(#arms-19)"]');
            const tip = () => xy(arm, [115, 295]);
            const rising = tip();
            set(15);
            const contact = tip();
            set(15.55);
            const finish = tip();
            set(15.8);
            const lowering = tip();
            if (!(contact.x < rising.x && rising.x < finish.x && finish.x < lowering.x &&
                  finish.y < contact.y - 35 && lowering.y > finish.y + 8))
              throw Error('backhand must finish high, then lower across the body');
          }
          return { error, drift, foot };
        },
        {
          contacts: d.shots.filter((s) => s[1]).map(([t, id]) => [t, d.poseAt(t, id).pose]),
          chapters: d.chapters,
          n: Object.keys(d.roles).length,
          seconds: d.duration,
        },
      );
      console.log(id, proof);
      assert(proof.error < 0.01 && proof.drift < 2 && proof.foot < 2);
    }

    // A module outage must not prevent a neighbouring preview from playing.
    const touch = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    touch.on('pageerror', (err) => errors.push(err.message));
    let missing = true;
    await touch.route('**/*', (r) => {
      const url = new URL(r.request().url());
      if (url.origin !== home) return r.abort();
      if (missing && url.pathname.endsWith('/shadow-recovery.mjs'))
        return r.fulfill({ status: 503, body: 'Unavailable' });
      return r.continue();
    });
    const library = home + '/tennis-drills/?cu-app=1&cu-theme=light';
    await touch.goto(library);
    const play = (id) => touch.locator('.activity-card:has(cu-rally[data-id="' + id + '"]) .play-preview').tap();
    await touch.waitForTimeout(600);
    assert.equal(await touch.locator('cu-rally').evaluateAll(nodes => nodes.some(el => el.controller)), false);
    await play('shadow-recovery');
    await touch.waitForFunction(
      () => document.querySelector('cu-rally[data-id=shadow-recovery]').controller?.signal.aborted,
    );
    assert(await touch.locator('cu-rally[data-id=shadow-recovery] img').isVisible());
    const scrollToCourt = async (id) => {
      const target = touch.locator('cu-rally[data-id="' + id + '"]').first();
      await target.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await play(id);
      await touch.waitForFunction((el) => el.at > 0, await target.elementHandle());
    };
    await scrollToCourt('solo-serve-targets');
    missing = false;
    await touch.reload();
    const times = () =>
      touch
        .locator('cu-rally')
        .evaluateAll((elements) => Object.fromEntries(elements.map((el) => [el.dataset.id, el.at])));
    for (const id of illustrations.keys()) {
      await scrollToCourt(id);
      await touch.waitForTimeout(300);
      const before = await times();
      await touch.waitForTimeout(230);
      assert.deepEqual(
        Object.entries(await times())
          .filter(([k, v]) => before[k] !== v)
          .map(([k]) => k),
        [id],
      );
    }
    await touch.locator('.preview-toggle').click();
    await touch.reload();
    await touch.waitForTimeout(1000);
    assert.equal(
      await touch.evaluate(
        () =>
          performance
            .getEntriesByType('resource')
            .filter((e) => e.name.includes('/poses/') || e.name.includes('/sequences/')).length,
      ),
      0,
    );
    console.log('503 isolated, all 21 previews exclusive, no animation downloads while paused');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.close());
