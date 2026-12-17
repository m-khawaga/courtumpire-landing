// Isolated capacity fixture. Fifty cards share the 21 released definitions.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');

(async () => {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  try {
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const root = 'http://127.0.0.1:' + server.address().port;
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const requests = [], errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {
      const path = new URL(r.url()).pathname;
      if (/poses[/]|sequences[/]|drill-(scene|motion|loader|sequences)[.]mjs/.test(path)) requests.push(path);
    });
    await page.goto(root + '/tennis-drills/?cu-app=1&cu-theme=dark');
    await page.waitForSelector('body[data-practice-ready]');
    await page.waitForTimeout(600);
    assert.deepEqual(requests, []);
    const count = await page.evaluate(async () => {
      const grid = document.querySelector('#results');
      const templates = [...grid.querySelectorAll('article:has(cu-rally)')];
      const copies = Array.from({length: 50}, (_, i) => {
        const card = templates[i % templates.length].cloneNode(true);
        card.querySelector('.play-preview').remove();
        // Simulate 50 distinct posters even when they share artwork.
        card.querySelector('img').src += '&fixture=' + i;
        return card;
      });
      grid.replaceChildren(...copies);
      for (const card of copies) {
        card.scrollIntoView({block: 'center', behavior: 'instant'});
        await new Promise(requestAnimationFrame);
      }
      return grid.querySelectorAll('.play-preview').length;
    });
    assert.equal(count, 50);
    assert(await page.locator('#results cu-rally').evaluateAll(nodes => nodes.every(el => !el.shadowRoot)));
    await page.waitForTimeout(700);
    assert.deepEqual(requests, [], 'scrolling loaded a live court');
    const cards = page.locator('#results .activity-card');
    const activate = async i => {
      const card = cards.nth(i);
      await card.locator('.play-preview').tap();
      await card.locator('[data-action=Pause]').waitFor();
      await page.waitForFunction(i => document.querySelectorAll('#results cu-rally')[i].at > 0, i);
    };
    for (const i of [49, 0, 1, 21, 22]) {
      await activate(i);
      const moving = await page.evaluate(async () => {
        const courts = [...document.querySelectorAll('#results cu-rally')];
        const positions = courts.map(el => el.at);
        await new Promise(resolve => setTimeout(resolve, 220));
        return courts.flatMap((el, i) => el.at !== positions[i] ? [i] : []);
      });
      assert.deepEqual(moving, [i]);
    }
    await page.locator('#results').evaluate(el => el.replaceChildren());
    assert(requests.length > 0);
    assert.deepEqual(errors, []);
    console.log('50 poster cards, zero animation requests after scrolling, five switches including repeated IDs, exclusive playback');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(err => { console.error(err); process.exitCode = 1; });
