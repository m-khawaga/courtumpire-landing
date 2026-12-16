// Independent Style D landmarks in the 512-unit SVG canvas. Exercise the
// actual rendered transforms through the detail player's timeline.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server = require('../scripts/preview.cjs');
const actions = {
  'forehand-backhand-eight': [
    [6.1, 19],
    [8.55, 20],
    [15.9, 19],
    [18.35, 20],
    [32.45, 20],
    [34.9, 19],
  ],
  'controlled-overhead-feed': [
    [4.3, 22],
    [14.3, 22],
  ],
  'slice-low-lane': [
    [3.5, 24],
    [5.8, 23],
    [8.1, 24],
    [10.4, 23],
    [12.7, 24],
    [15, 23],
    [26.5, 23],
    [28.8, 24],
  ],
};
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    await page.route('**/*', (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    );
    // Each changed import must have a fresh URL, even with cached parents.
    const requests = new Set();
    page.on('request', (request) => {
      const url = new URL(request.url());
      requests.add(url.pathname + url.search);
    });
    for (const [id, contacts] of Object.entries(actions)) {
      await page.goto(origin + '/tennis-drills/' + id + '/?cu-app=1&cu-theme=dark');
      await page.locator('.drill-demo').scrollIntoViewIfNeeded();
      await page.locator('.show-player').waitFor();
      for (const name of [
        'site',
        'drill-launcher',
        'drill-player',
        'drill-loader',
        'drill-scene',
        'sequences/' + id,
        'sequences/strokes',
      ]) {
        const version = name.startsWith('sequences/') ? 'advanced2' : name === 'site' ? 'session2' : name === 'drill-launcher' ? 'session1' : 'lanes1';
        assert(requests.has('/practice/' + name + '.mjs?v=' + version), name + ' release URL');
      }
      if (id === 'slice-low-lane') {
        const png = require('node:fs').readFileSync('assets/drills/poses/p27.png');
        const version = require('node:crypto').createHash('sha256').update(png).digest('hex').slice(0, 12);
        assert(requests.has('/assets/drills/poses/p27.png?v=' + version), 'half-lunge release URL');
      }
      const result = await page.locator('.drill-demo').evaluate((demo, contacts) => {
        const bar = demo.querySelector('input'),
          svg = demo.querySelector('.drill-player svg');
        const set = (t) => {
          bar.value = t.toFixed(2);
          bar.dispatchEvent(new Event('input'));
        };
        const xy = (el, x, y) =>
          new DOMPoint(x, y).matrixTransform(svg.getScreenCTM().inverse().multiply(el.getScreenCTM()));
        const error = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
        if (location.pathname.endsWith('/controlled-overhead-feed/')) {
          for (const t of [20, 22, 23.8]) {
            set(t);
            const panel = svg.querySelector('rect[rx="14"]');
            const top = xy(panel, 0, +panel.getAttribute('y')).y;
            const bottom = top + +panel.getAttribute('height');
            // Visible edges in the ready artwork (512-unit canvas), excluding transparent padding.
            const shoes = xy(svg.querySelector('use[href="#drill-p3"]:last-child'), 0, 490).y;
            const hair = xy(svg.querySelector('use[href="#drill-p0"]:last-child'), 0, 144).y;
            if (top - shoes < 6 || hair - bottom < 6) throw Error('Swap card clearance at ' + t);
            for (const badge of svg.querySelectorAll('circle[r="13.2"]')) {
              const y = xy(badge, 0, 0).y;
              if (y > top - 15 && y < bottom + 15) throw Error('Badge overlaps swap card');
            }
          }
        }
        // [string centre, ready support, impact support]
        const marks = {
          19: [
            [115, 295],
            [149, 506],
            [200, 496],
          ],
          20: [
            [402, 260],
            [382, 490],
            [336, 496],
          ],
          22: [
            [349, 55],
            [148, 506],
            [154, 496],
          ],
          23: [
            [446, 408],
            [363, 506],
            [260, 496],
          ],
          24: [
            [64, 406],
            [145, 490],
            [212, 496],
          ],
        };
        let sole = 0,
          strings = 0,
          checks = 0;
        for (const [at, id] of contacts) {
          set(at);
          const use = svg.querySelector('use[href="#drill-p' + id + '"]:last-child');
          if (!use || +use.getAttribute('opacity') !== 1) throw Error('Missing contact ' + at);
          const [racket, ready, planted] = marks[id];
          strings = Math.max(
            strings,
            error(xy(use, ...racket), xy(svg.querySelector('circle[r="8.5"]'), 0, 0)),
          );
          const support = xy(use, ...planted);
          const sequence = [];
          for (let i = id === 22 ? -100 : -52; i <= (id === 24 ? 62 : 55); i++) {
            set(at + i / 100);
            for (const slot of use.parentElement.children) {
              if (+slot.getAttribute('opacity') === 0) continue;
              const n = Number(slot.getAttribute('href').split('drill-p')[1]);
              if (id === 24 && +slot.getAttribute('opacity') === 1 && sequence.at(-1) !== n) sequence.push(n);
              const foot = n === id ? planted : n === 21 ? [160, 496] : n === 27 ? [140, 495] : ready;
              sole = Math.max(sole, error(support, xy(slot, ...foot)));
              checks++;
            }
          }
          if (id === 24 && sequence.join(',') !== '3,27,24,27,3') throw Error('Blue slice order at ' + at);
        }
        return { checks, strings, sole };
      }, contacts);
      console.log(id, JSON.stringify(result));
      assert(result.strings < 0.03 && result.sole <= 2, id + ' registration');
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  server.close();
  console.error(err);
  process.exitCode = 1;
});
