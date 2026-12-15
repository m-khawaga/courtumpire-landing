// Run with BROWSER_CHANNEL=msedge or an installed Playwright Chromium.
// Intercept the app navigation, consume the existing single-use version 1 callback.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server = require('../scripts/preview.cjs');
(async () => {
  const { plans, sessionFor } = await import('../scripts/practice-plans.mjs');
  const { SESSION_KEY, generate, defaults } = await import('../practice/core.mjs');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/practice-planner/';
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    for (const mode of ['native', 'missing-art', 'missing-definition', 'delayed-web', 'blocked-web']) {
      const p = await browser.newPage({ serviceWorkers: 'block' });
      let signals = 0;
      const native = !mode.endsWith('web');
      await p.route('**/*', async (r) => {
        const u = new URL(r.request().url());
        if (u.origin !== new URL(url).origin) return r.abort();
        if (u.searchParams.get('cu-action') === 'save-resource-pdf') {
          signals++;
          return r.fulfill({ status: 204 });
        }
        if (mode === 'missing-definition' && u.pathname.endsWith('native-plan.mjs')) return r.abort();
        if (u.pathname.endsWith('-opening.png')) {
          if (mode === 'missing-art') return r.abort();
          if (!native) await new Promise((resolve) => setTimeout(resolve, mode === 'delayed-web' ? 500 : 3500));
        }
        return r.continue();
      });
      if (native)
        await p.addInitScript(() =>
          document.addEventListener(
            'DOMContentLoaded',
            () => (document.documentElement.dataset.cuNativePdf = '1'),
          ),
        );
      const sessions =
        mode === 'native'
          ? [
              ...plans.map(sessionFor),
              ...Array.from({ length: 6 }, (_, i) =>
                generate({ ...defaults, level: 'Intermediate', activityCount: i + 3, duration: 90 }),
              ),
            ]
          : [sessionFor(plans[2])];
      for (const [i, session] of sessions.entries()) {
        await p.goto(url + (native ? '?cu-app=1&cu-theme=' + (i % 2 ? 'dark' : 'light') : ''));
        await p.evaluate(
          ([key, session]) => localStorage.setItem(key, JSON.stringify(session)),
          [SESSION_KEY, session],
        );
        await p.reload();
        await p.waitForSelector('[data-print]');
        if (native) {
          const signal = p.waitForRequest((r) => r.url().includes('cu-action=save-resource-pdf'));
          await p.locator('[data-print]').evaluate((el) => {
            el.click();
            el.click();
          });
          await signal;
          const data = await p.evaluate(() => {
            const value = window.courtUmpireTakeResourcePdf();
            if (window.courtUmpireTakeResourcePdf()) throw new Error('Second payload');
            return value;
          });
          assert.equal(data.version, 1);
          assert.equal(data.filename, 'courtumpire-practice-plan.pdf');
          const pdf = Buffer.from(data.base64, 'base64');
          assert.equal(pdf.subarray(0, 4).toString(), '%PDF');
          assert(pdf.length <= 8 * 1024 * 1024);
          const pages = pdf.toString('latin1').match(/\/Type\s*\/Page\b/g).length;
          if (mode === 'native') assert.equal(pages, session.blocks.length);
          else assert(pages > 0);
          await p.waitForTimeout(100);
          assert.equal(signals, i + 1);
        } else {
          await p.evaluate(() => {
            window.print = () => {
              dispatchEvent(new Event('beforeprint'));
              window.proof = [
                document.querySelectorAll('.browser-plan .court-figure img').length,
                document.querySelectorAll('.browser-plan .court-figure svg').length,
              ];
              dispatchEvent(new Event('afterprint'));
            };
          });
          await p.locator('[data-print]').evaluate((el) => el.click());
          await p.waitForFunction(() => window.proof, null, { timeout: 3200 });
          assert.deepEqual(await p.evaluate(() => window.proof), mode === 'delayed-web' ? [4, 0] : [0, 4]);
        }
        assert.deepEqual(await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), SESSION_KEY), session);
      }
      await p.close();
      console.log(mode, 'passed', sessions.length);
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
