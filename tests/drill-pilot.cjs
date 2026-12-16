// Run with BROWSER_CHANNEL=msedge (or installed Playwright Chromium).
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server = require('../scripts/preview.cjs');
const { createHash } = require('node:crypto');
(async () => {
  const { drills } = await import('../practice/drill-sequences.mjs');
  const { shotAt, pos, player } = await import('../practice/drill-motion.mjs');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    for (const [id, d] of Object.entries(drills)) {
      const path = '/tennis-drills/' + id + '/',
        doubles = id === 'doubles-serve-return';
      const used = new Set();
      for (let frame = 0; frame <= d.duration * 100; frame++) {
        const t = frame / 100;
        for (const key of Object.keys(d.roles)) used.add(player(d, t, key).pose);
      }
      assert.deepEqual(used, new Set(d.art));
      for (const [i, [at, , point, , kind]] of d.shots.entries()) {
        if (!i || kind || at > d.duration) continue;
        const previous = pos(d.shots, i - 1, at);
        assert.ok(
          Math.hypot(previous.x - point[0], previous.y - point[1], previous.h - point[2]) < 0.001,
          'continuous contacts',
        );
      }
      assert.equal(shotAt(d.shots, doubles ? 16.4 : 17.3), doubles ? 6 : 7);
      for (const width of [320, 360, 390, 1366])
        for (const colorScheme of ['light', 'dark']) {
          const c = await browser.newContext({
            viewport: { width, height: 844 },
            colorScheme,
            reducedMotion: 'reduce',
            isMobile: width < 500,
            hasTouch: width < 500,
            serviceWorkers: 'block',
          });
          const urls = [],
            errors = [];
          await c.route('**/*', (route) =>
            new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
          );
          const p = await c.newPage();
          p.setDefaultTimeout(6000);
          p.on('request', (r) => urls.push(new URL(r.url()).pathname));
          p.on('pageerror', (e) => errors.push(e.message));
          await p.goto(origin + path);
          await p.locator('[data-choice=rejected]').click();
          const watch = p.locator('.drill-options button'),
            diagram = p.locator('.drill-demo .court-figure'),
            slider = p.locator('.drill-track input');

          await p.locator('.drill-options a').waitFor();
          assert.equal(await p.evaluate(() => scrollY), 0);
          assert.equal(await watch.count(), 0);
          assert(!urls.some((x) => x.endsWith('.pdf')));
          await p.locator('.drill-demo').evaluate((n) => n.scrollIntoView({ block: 'center' }));
          await slider.waitFor();
          assert(await diagram.isHidden());
          const pdf = await p.locator('.drill-options a').getAttribute('href');
          const url = new URL(pdf, origin);
          assert.equal(url.href, origin + '/assets/drills/' + id + '.pdf?v=advanced1');
          const response = await c.request.get(url.href);
          assert.equal(response.status(), 200);
          assert.equal(response.headers()['content-type'], 'application/pdf');
          const hash = createHash('sha256')
            .update(await response.body())
            .digest('hex');
          assert.equal(
            hash,
            doubles
              ? '6d05056158e41c3eeb347632c6a5597c9e9e7a62a187adb87fe4a31a5959fea6'
              : '13824a0bba0fde876c2580820b72c28e720e41201aca823d42a0ac6daae8f166',
          );
          assert(await p.evaluate(() => !document.activeElement.closest('.drill-demo')));
          await slider.waitFor();
          assert.equal(await slider.inputValue(), '0');
          assert.equal(await p.locator('.drill-controls button').first().innerText(), 'Play');
          assert.equal(urls.filter((u) => u.includes('/poses/')).length, d.art.length);

          assert(
            await p.evaluate(
              () =>
                document.documentElement.scrollWidth <= innerWidth &&
                [...document.querySelectorAll('.drill-controls button,.drill-chapters button')].every(
                  (b) => b.getBoundingClientRect().height >= 44,
                ),
            ),
          );
          const scene = await p.locator('.drill-player svg').elementHandle();
          const jump = p.locator('.drill-chapters button');
          assert.equal(await jump.count(), 6);
          for (const [index, [at]] of d.chapters.entries()) {
            await jump.nth(index).press('Enter');
            assert.equal(Number(await slider.inputValue()), at);
            assert.equal(await jump.nth(index).getAttribute('aria-pressed'), 'true');
          }
          for (const [at, title] of d.lessons) {
            await slider.fill(String(at));
            assert.equal(await p.locator('.drill-cue strong').textContent(), title);
            if (doubles && [8.45, 9.95].includes(at)) {
              assert.match(await scene.textContent(), /VOLLEY/);
              assert.equal(
                await scene.evaluate((s) =>
                  [...s.querySelectorAll('ellipse[stroke]')].some((e) => +e.getAttribute('opacity') > 0),
                ),
                false,
              );
            }
            if (at === (doubles ? 16.4 : 17.3))
              assert.match(await scene.textContent(), doubles ? /TOSS/ : /DROP-FEED/);
          }
          assert(await scene.evaluate((s) => s.isConnected && !s.innerHTML.includes('NaN')));
          const [play, reset, speed] = await p.locator('.drill-controls button').all();
          await slider.fill(String(d.duration));
          for (let n = 0; n < 2; n++) {
            assert.equal(await play.textContent(), 'Replay');
            await play.press('Enter');
            await p.waitForFunction(() => +document.querySelector('.drill-track input').value > 0);
            await play.press('Enter');
            assert.equal(await play.textContent(), 'Resume');
            await slider.fill('23.18');
            await play.press('Enter');
            await p.waitForFunction(() => +document.querySelector('.drill-track input').value === 23.2);
            await play.press('Enter');
          }
          await reset.press('Enter');
          assert.equal(await slider.inputValue(), '0');
          await speed.press('Enter');
          assert.equal(await speed.textContent(), '0.5× speed');
          await play.press('Enter');
          await p.evaluate(() => {
            Object.defineProperty(document, 'hidden', { value: true, configurable: true });
            document.dispatchEvent(new Event('visibilitychange'));
            delete document.hidden;
          });
          assert.match(await play.textContent(), /Play|Resume/);
          await p.emulateMedia({ media: 'print' });
          assert(await diagram.isVisible());
          assert(await watch.isHidden());
          assert(await slider.isHidden());
          await p.emulateMedia({ media: 'screen' });
          assert(await diagram.isHidden());
          assert(await slider.isVisible());
          assert.equal(await watch.count(), 0);
          await slider.waitFor();
          urls.length = 0;
          if (width === 360) await p.route('**/weekly/embedded.mjs', (r) => r.abort());
          await p.goto(origin + path + '?cu-app=1&cu-theme=' + colorScheme);

          await p.locator('.drill-demo').evaluate((n) => n.scrollIntoView({ block: 'center' }));
          await slider.waitFor();
          assert.equal(await watch.count(),0);
          assert(await p.locator('.drill-options a').isHidden());
          assert.equal(await slider.inputValue(), '0');
          assert(!urls.some((x) => x.endsWith('.pdf')));
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await play.click();
          await p.waitForFunction(() => +document.querySelector('.drill-track input').value > 0);
          await play.click();
          assert.deepEqual(errors, []);
          await c.close();
        }

      const p = await browser.newPage({ viewport: { width: 390, height: 760 } });
      await p.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
      await p.goto(origin + path);
      await p.locator('[data-choice=rejected]').click();
      const stage = p.locator('.drill-demo'),
        seek = p.locator('.drill-track input'),
        play = p.locator('.drill-controls button').first();
      await stage.evaluate((n) => n.scrollIntoView({ block: 'center' }));
      const started = () =>
        p.waitForFunction(() => document.querySelector('.drill-controls button').textContent === 'Pause');
      await started();
      await p.waitForTimeout(300);
      // The guide is now above the fold. Prove that the actual court is offscreen.
      await p.evaluate(() => scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
      assert(await stage.evaluate(n=>n.querySelector('.drill-player svg').getBoundingClientRect().bottom<=0));
      await p.waitForFunction(() => document.querySelector('.drill-controls button').textContent === 'Resume');
      const paused = await seek.inputValue();
      await p.waitForTimeout(200);
      assert.equal(await seek.inputValue(), paused);
      await stage.evaluate((n) => n.scrollIntoView({ block: 'center' }));
      await started();
      await play.click();
      const manual = await seek.inputValue();
      // The guide is now above the fold. Prove that the actual court is offscreen.
      await p.evaluate(() => scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}));
      assert(await stage.evaluate(n=>n.querySelector('.drill-player svg').getBoundingClientRect().bottom<=0));
      await p.waitForTimeout(150);
      await stage.evaluate((n) => n.scrollIntoView({ block: 'center' }));
      await p.waitForTimeout(250);
      assert.equal(await seek.inputValue(), manual);
      await seek.fill('23.05');
      await play.click();
      await p.waitForFunction(() => +document.querySelector('.drill-track input').value === 23.2);
      await p.waitForFunction(() => +document.querySelector('.drill-track input').value < 1);
      await p.evaluate(async () => {
        document.querySelector('.site-header')?.remove();
        (await import('/weekly/embedded.mjs')).startEmbeddedPresentation('light');
      });
      assert(await p.locator('.drill-options a').isHidden());
      assert(await seek.isVisible());
      await p.close();
      for (const fail of ['engine', 'poster', 'both']) {
        const q = await browser.newPage({ reducedMotion: 'reduce' });
        await q.route('**/*', (route) => {
          const u = new URL(route.request().url());
          return u.origin !== origin ||
            (fail !== 'poster' && u.pathname.endsWith('drill-player.mjs')) ||
            (fail !== 'engine' && u.pathname.endsWith('-preview.webp'))
            ? route.abort()
            : route.continue();
        });
        await q.goto(origin + path);
        await q.locator('.drill-demo').evaluate((n) => n.scrollIntoView());
        await q.locator(fail === 'poster' ? '.show-player' : '.static-only').waitFor();
        assert(
          await q
            .locator(
              '.drill-demo ' +
                (fail === 'engine' ? '.drill-still' : fail === 'both' ? '.court-figure' : '.drill-player'),
            )
            .isVisible(),
        );
        await q.close();
      }
      console.log(
        id,
        'passed sprite, motion, PDF, controls, print and embedded checks at four widths and two color preferences',
      );
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
