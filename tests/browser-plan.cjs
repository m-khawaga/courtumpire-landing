const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');

(async () => {
  const { plans, sessionFor } = await import('../scripts/practice-plans.mjs');
  const { SESSION_KEY, defaults, generate, total } = await import('../practice/core.mjs');
  const { illustrations } = await import('../practice/illustrations.mjs');
  const { byId } = await import('../practice/catalogue.mjs');
  const output = '.local-review/browser-plans';
  fs.mkdirSync(output, { recursive: true });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const requests = [];
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      requests.push(url.pathname);
      return url.origin === origin ? route.continue() : route.abort();
    });
    const url = origin + '/practice-planner/';
    await page.goto(url);
    const edited = sessionFor(plans[0]);
    edited.blocks[1].minutes += 4;
    edited.edited = true;
    const cases = plans.map((plan) => [plan.id, sessionFor(plan)]);
    for (const activityCount of [3, 8])
      cases.push([
        'custom-' + activityCount,
        generate({
          ...defaults,
          activityCount,
          level: 'Intermediate',
          duration: activityCount === 3 ? 45 : 120,
        }),
      ]);
    cases.push(['edited', edited]);
    cases.push(['rotation', {
      version: 1,
      settings: { ...defaults, players: 3 },
      edited: true,
      blocks: [10, 13].map((minutes) => ({ id: 'three-player-volley', minutes })),
    }]);
    const before = () => page.evaluate(() => dispatchEvent(new Event('beforeprint')));
    const after = () => page.evaluate(() => dispatchEvent(new Event('afterprint')));
    for (const [name, session] of cases) {
      const raw = JSON.stringify(session);
      await page.evaluate(([key, value]) => localStorage.setItem(key, value), [SESSION_KEY, raw]);
      await page.reload({ waitUntil: 'networkidle' });
      await before();
      const sheets = page.locator('#print-report.browser-plan .report-activity');
      assert.equal(await sheets.count(), session.blocks.length);
      assert.equal(await sheets.locator('video,button,canvas').count(), 0);
      // In print media the editable plan is hidden. Every arrow must resolve
      // to its own printed SVG, even when versioned modules have separate counters.
      assert(await sheets.locator('svg marker').evaluateAll(markers =>
        markers.every(marker => document.getElementById(marker.id) === marker)
      ), name + ' print arrows reference hidden session markers');
      for (const [i, b] of session.blocks.entries()) {
        const sheet = sheets.nth(i),
          a = byId.get(b.id),
          text = await sheet.textContent();
        for (const expected of [
          a.title,
          a.setup,
          a.objective,
          ...a.instructions,
          a.scoring,
          a.rotation,
          a.easier,
          a.harder,
          a.mixed,
          a.safety,
          total(session) + ' min planned',
          session.settings.duration + ' min target',
          b.minutes + ' min',
          'Standalone suggestion: ' + a.suggested + ' min',
          'Page ' + (i + 1) + ' of ' + session.blocks.length,
          i < session.blocks.length - 1 ? '1 min transition' : 'End of practice',
        ]) {
          if (expected) assert(text.includes(expected), name + ' missing ' + expected);
        }
        const illustrated = illustrations.has(b.id);
        const figure = sheet.locator('.court-figure');
        if (illustrated) {
          assert.equal(
            await figure.locator('img').getAttribute('src'),
            origin + '/assets/practice-plans/' + b.id + '-opening.png?v=' + (b.id === 'solo-serve-targets' ? 'a12' : 'advanced1'),
          );
          await figure.locator('img').evaluate((img) => img.decode());
        } else assert.equal(await figure.locator('svg circle').count(), a.diagram.players.length);
      }
      if (name === 'rotation') {
        // Check the document sent to pdfMake independently of browser print markup.
        const nativePages = await page.evaluate(async (practice) => {
          const { practiceDefinition } = await import('/practice/native-plan.mjs');
          const report = document.querySelector('#print-report');
          const doc = await practiceDefinition(practice, report, async (image) => {
            await image.decode();
            return 'test';
          });
          return doc.content.map((item) => JSON.stringify(item));
        }, session);
        assert.equal(nativePages.length, session.blocks.length);
        for (const copy of [...await sheets.allTextContents(), ...nativePages]) {
          for (const cue of [
            'Exclude the feed', 'A feeds B for B–A–C–A',
            'C feeds A for A–C–B–C', 'B feeds C for C–B–A–B',
          ]) assert(copy.includes(cue), 'Rotation report missing ' + cue);
        }
      }
      await after();
      const pdf = await page.pdf({
        path: output + '/' + name + '.pdf',
        format: 'A4',
        preferCSSPageSize: true,
        printBackground: false,
      });
      // Chromium writes a separate page dictionary for each physical sheet.
      assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, session.blocks.length, name);
      assert.equal(await page.locator('#print-report').count(), 0);
      assert.equal(await page.evaluate((k) => localStorage.getItem(k), SESSION_KEY), raw);
    }

    // The host can advertise capabilities either before loading the planner or later.
    await page.evaluate(() => (document.documentElement.dataset.cuNativePdf = '1'));
    await before();
    assert.equal(await page.locator('#print-report.tool-report').count(), 1);
    await after();
    for (const mode of [
      'cu-app',
      'cuNativePdf',
      'cuNativePng',
      'cuApp',
      'presentation',
      'missing-art',
      'missing-module',
      'missing-css',
    ]) {
      requests.length = 0;
      const p = await browser.newPage();
      await p.addInitScript(
        ({ key, session, mode }) => {
          localStorage.setItem(key, JSON.stringify(session));
          if (mode === 'presentation') window.courtUmpirePresentation = {};
          if (mode.startsWith('cu') && mode !== 'cu-app')
            document.addEventListener('DOMContentLoaded', () => (document.documentElement.dataset[mode] = '1'));
        },
        { key: SESSION_KEY, session: edited, mode },
      );
      await p.route('**/*', (route) => {
        const u = new URL(route.request().url());
        requests.push(u.pathname);
        if (
          u.origin !== origin ||
          u.pathname.endsWith('/embedded.mjs') ||
          (mode === 'missing-art' && u.pathname.endsWith('-opening.png')) ||
          (mode === 'missing-module' && u.pathname.endsWith('/browser-plan.mjs')) ||
          (mode === 'missing-css' && u.pathname.endsWith('/browser-plan.css'))
        )
          return route.abort();
        return route.continue();
      });
      await p.goto(url + (mode === 'cu-app' ? '?cu-app=1' : ''), { waitUntil: 'networkidle' });
      await p.evaluate(() => dispatchEvent(new Event('beforeprint')));
      if (mode === 'missing-art')
        assert.equal(await p.locator('.browser-plan .court-figure svg').count(), edited.blocks.length);
      else {
        assert.equal(await p.locator('#print-report.tool-report').count(), 1, mode);
        if (!mode.startsWith('missing-'))
          assert(!requests.some((r) => /browser-plan\.|-opening\.png/.test(r)), mode);
      }
      await p.close();
    }
    console.log(
      'Practice PDFs passed for all presets, custom and edited sessions, embedded markers and missing assets.',
    );
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
