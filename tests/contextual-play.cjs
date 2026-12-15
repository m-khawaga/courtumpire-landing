// Local debug mode exercises the existing delegated listener without loading Google's tag.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const server = require('../scripts/preview.cjs');
const placements = [
  'practice_plan',
  'score_sheet',
  'rotation_tool',
  'tiebreak_tool',
  'result_card',
  'drill_end',
  'practice_hub',
  'scoreboard_tool',
];
const destinations = {
  '/practice-planner/': '/tennis-drills/4-players/',
  '/clubs-coaches/match-score-sheet/': '/play-score/result-card/',
  '/clubs-coaches/rotation-planner/': '/practice-planner/',
  '/play-score/tiebreak-calculator/': '/play-score/scoreboard/',
  '/play-score/result-card/': '/play-score/scoreboard/',
  '/tennis-drills/crosscourt-rally/': '/practice-planner/',
  '/practice/': '/practice-planner/#ready-made-plans',
  '/play-score/scoreboard/': null,
};
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    for (const width of [320, 360, 390, 1366]) {
      const context = await browser.newContext({
        viewport: { width, height: 844 },
        isMobile: width < 500,
        hasTouch: width < 500,
        serviceWorkers: 'block',
        reducedMotion: 'reduce',
      });
      const unexpected = [];
      let pilot = false;
      await context.route('**/*', (route) => {
        const url = new URL(route.request().url());
        if (
          url.origin !== origin ||
          (!pilot && /\/practice\/drill|\/assets\/drills\/(?![a-z-]+-preview\.webp$)/.test(url.pathname))
        ) {
          unexpected.push(url.href);
          return route.abort();
        }
        return route.continue();
      });
      const p = await context.newPage();
      p.setDefaultTimeout(7000);
      const link = p.locator('main a[href^="https://play.google.com/"]');
      const clicks = () =>
        p.evaluate(() =>
          (window.courtUmpireAnalyticsDebug || [])
            .filter((e) => e.event === 'google_play_click')
            .map((e) => e.placement),
        );
      const settings = p.locator('footer [data-analytics-settings]');
      const choose = async (choice) => {
        await settings.click();
        await p.locator('[data-choice=' + choice + ']').click();
      };
      for (const [index, [path, related]] of Object.entries(destinations).entries()) {
        pilot = path.includes('/crosscourt-rally/');
        await p.goto(origin + path + '?analytics_debug=1');
        await link.waitFor();
        assert.equal(await link.count(), 1);
        assert.equal(
          await link.getAttribute('href'),
          'https://play.google.com/store/apps/details?id=com.mahmoud.courtvoice',
        );
        if (related) assert(await p.locator('main a[href="' + related + '"]').count());
        assert(
          await link.evaluate(
            (a) => !a.closest('form,#session-area,#print-report,#rotation-output,#sheet-preview,canvas'),
          ),
        );
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await link.evaluate((a) => a.addEventListener('click', (e) => e.preventDefault()));
        await link.press('Enter');
        assert.deepEqual(await clicks(), []);
        if (await p.locator('[data-choice=rejected]').isVisible())
          await p.locator('[data-choice=rejected]').click();
        await link.press('Enter');
        assert.deepEqual(await clicks(), []);
        await choose('accepted');
        await link.press('Enter');
        assert.deepEqual(await clicks(), [placements[index]]);
        await choose('rejected');
        // Withdrawal clears the local debug buffer.
        await link.press('Enter');
        assert.deepEqual(await clicks(), []);
        await p.emulateMedia({ media: 'print' });
        assert(await link.isHidden());
        await p.emulateMedia({ media: 'screen' });
        await p.evaluate(() => (document.documentElement.dataset.cuNativePdf = '1'));
        assert(await link.isHidden());
        for (const theme of ['light', 'dark']) {
          await p.goto(origin + path + '?cu-app=1&cu-theme=' + theme);
          // Wait for this page's lazy imports before changing the request guard
          // to the next route. A late launch must not be attributed to the hub.
          if (pilot) {
            await p.locator('.drill-demo').scrollIntoViewIfNeeded();
            await p.locator('.drill-demo.show-player').waitFor();
          }
          assert.equal(await p.locator('html').getAttribute('data-cu-theme'), theme);
          assert(await link.isHidden());
          assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
      }
      await p.goto(origin + '/tennis-drills/serve-toss-and-catch/');
      for (const selector of ['footer a[href="/privacy.html"]', '.consent-panel a[href^="/privacy.html"]']) {
        const href = await p.locator(selector).evaluate((a) => a.href);
        assert.equal(new URL(href).pathname, '/privacy.html');
        assert.equal((await context.request.get(href)).status(), 200);
      }
      assert.equal(
        (await context.request.get(origin + '/tennis-drills/serve-toss-and-catch/privacy.html')).status(),
        404,
      );
      assert.deepEqual(unexpected, []);
      console.log(
        width,
        'passed all eight placements, keyboard, consent states, print, embedded themes and deep privacy checks',
      );
      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
