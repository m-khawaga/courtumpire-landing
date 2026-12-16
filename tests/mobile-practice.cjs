// Run with BROWSER_CHANNEL=msedge or an installed Playwright Chromium.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server = require('../scripts/preview.cjs');
(async () => {
  const { illustrations } = await import('../practice/illustrations.mjs');
  const { loadDrill } = await import('../practice/drill-loader.mjs');
  const { SESSION_KEY } = await import('../practice/core.mjs');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const errors = [];
    const context = await browser.newContext({
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
      serviceWorkers: 'block',
    });
    await context.route('**/*', (r) =>
      new URL(r.request().url()).origin === origin ? r.continue() : r.abort(),
    );
    const p = await context.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(9000);
    const btn = p.getByRole('button', { name: 'Main menu' }),
      header = p.locator('.site-header'),
      menu = p.locator('#mobile-navigation');
    const go = async (path) => {
      await p.goto(origin + path);
      await p.waitForFunction(() => window.courtUmpireConsentLoaded);
    };
    const links = () => header.locator('a').evaluateAll((ns) => ns.map((n) => n.href).sort());
    await p.setViewportSize({ width: 1366, height: 900 });
    await go('/');
    await p.locator('[data-choice=rejected]').click();
    const destinations = await links();
    assert(await btn.isHidden());
    for (const [width, height] of [
      [320, 720],
      [360, 800],
      [390, 844],
      [412, 915],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height });
      await go('/');
      const h = (await header.boundingBox()).height;
      assert(h >= 60 && h <= 76, String(h));
      assert.deepEqual(await links(), destinations);
      assert(await header.locator('[data-play-placement=header]').isVisible());
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await btn.getAttribute('aria-expanded'), 'false');
      assert(await menu.isHidden());
      await btn.press('Enter');
      assert.equal(await btn.getAttribute('aria-expanded'), 'true');
      await p.keyboard.press('Tab');
      assert(
        await menu
          .locator(':scope > a')
          .first()
          .evaluate((n) => n === document.activeElement),
      );
      await p.keyboard.press('Tab');
      await p.keyboard.press('Enter');
      const practice = menu.locator('summary[aria-controls="menu-practice"]');
      assert.equal(await practice.getAttribute('aria-expanded'), 'true');
      await p.keyboard.press('Escape');
      assert(await practice.evaluate((n) => n === document.activeElement));
      await p.keyboard.press('Escape');
      assert(await btn.evaluate((n) => n === document.activeElement));
      assert(await menu.isHidden());
      await btn.tap();
      await p.touchscreen.tap(4, height - 60);
      assert(await menu.isHidden());
      await btn.tap();
      await practice.tap();
      await menu.locator('a[href$="#ready-made-plans"]').tap();
      await p.waitForURL('**/practice-planner/#ready-made-plans');
      await p.locator('[data-preset]').first().waitFor();
      const anchored = async (id) => {
        await p.waitForFunction(
          ([id, h]) => {
            const y = document.getElementById(id).getBoundingClientRect().top;
            return y >= h && y < h + 60;
          },
          [id, h],
        );
      };
      await anchored('ready-made-plans');
      if (width > 760) continue;
      await p.locator('#singles-90 [data-preset]').click();
      const saved = () => p.evaluate((key) => localStorage.getItem(key), SESSION_KEY);
      const before = await saved();
      assert(before);
      for (const theme of ['', 'light', 'dark']) {
        let query = theme ? '?cu-app=1&cu-theme=' + theme : '';
        await go('/practice-planner/' + query + '#ready-made-plans');
        if (theme) {
          assert(await header.isHidden());
          assert(await p.locator('.match-invite').isHidden());
        }
        assert.equal(await p.locator('.preset-card').count(), 4);
        for (const format of ['doubles', 'singles']) {
          const id = format + '-60';
          await p.locator('.plan-formats a[href="#' + id + '"]').press('Enter');
          assert.equal(new URL(p.url()).hash, '#' + id);
          assert.equal(await saved(), before);
          assert(await p.locator('#' + id).evaluate((n) => n === document.activeElement));
          if (!theme) await anchored(id);
        }
        await p.locator('.practice-nav a[href="#build-your-own"]').click();
        assert.equal(new URL(p.url()).hash, '#build-your-own');
        assert.equal(await saved(), before);
        if (!theme) await anchored('build-your-own');
      }
      await p.evaluate((key) => localStorage.removeItem(key), SESSION_KEY);
      if (width === 320) continue;
      for (const id of illustrations.keys()) {
        const d = await loadDrill(id);
        await go('/tennis-drills/' + id + '/');
        await p
          .locator('.drill-demo')
          .evaluate((n) => n.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await p.locator('.show-player').waitFor();
        const geometry = await p.evaluate((lessons) => {
          const panel = document.querySelector('.drill-player'),
            input = panel.querySelector('input'),
            rect = (s) => panel.querySelector(s).getBoundingClientRect();
          let bottom = 0;
          for (const [at] of lessons) {
            input.value = at;
            input.dispatchEvent(new Event('input', { bubbles: true }));
            bottom = Math.max(bottom, rect('.drill-cue > :last-child').bottom, rect('.drill-controls').bottom);
          }
          return { court: rect('svg').width, top: rect('svg').top, bottom };
        }, d.lessons);
        console.log(width, id, h, geometry);
        assert(geometry.court >= width - 34);
        assert(geometry.top >= h);
        assert(geometry.bottom <= height - 12);
      }
    }
    await p.setViewportSize({ width: 1366, height: 900 });
    await p.locator('.menu-toggle').waitFor({ state: 'detached' });
    assert(await btn.isHidden());
    assert.deepEqual(await links(), destinations);
    assert.deepEqual(errors, []);
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
