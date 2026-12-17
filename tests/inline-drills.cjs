const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');
const key = 'courtumpire.practice.v1';
const center = (court) => court.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
const time = (court) => court.evaluate((el) => el.at);
const wait = async (p, court, min = 0) =>
  p.waitForFunction(([el, min]) => el.at > min, [await court.elementHandle(), min]);
const control = (court) => court.locator('xpath=ancestor::a[1]/..').locator('.play-preview');
async function play(p, court, mobile, kind) {
  const url = p.url();
  await center(court);
  if (!mobile) {
    await p.mouse.move(2, 2);
    await p.waitForTimeout(300);
    assert.equal(await time(court), 0);
    await court.hover();
    await p.waitForTimeout(70);
    assert.equal(await time(court), 0, 'ignore incidental hover');
  }
  assert(await control(court).isHidden());
  await wait(p, court, 0.2);
  assert.equal(p.url(), url);
  assert(
    await court.evaluate((el) => {
      const svg = el.shadowRoot.querySelector('svg'),
        r = svg.getBoundingClientRect(),
        box = el.getBoundingClientRect();
      return (
        !el.querySelector('img').offsetHeight &&
        !el.shadowRoot.querySelector('button') &&
        r.height > 0 &&
        Math.abs(r.width / r.height - 440 / 518) < 0.01 &&
        ['top', 'left', 'width', 'height'].every((k) => Math.abs(box[k] - r[k]) < 1) &&
        getComputedStyle(el).overflow === 'hidden' &&
        getComputedStyle(svg).borderRadius === '13px' &&
        document.documentElement.scrollWidth <= innerWidth
      );
    }),
    'one contained court: ' + kind,
  );
  if (process.env.DRILL_PROOF)
    await court
      .locator('xpath=ancestor::article[1]')
      .screenshot({ path: process.env.DRILL_PROOF + '/' + kind + p.viewportSize().width + '.png' });
  if (mobile) await p.evaluate(() => scrollTo(0, 0));
  else await p.mouse.move(2, 2);
  await p.waitForTimeout(100);
  const at = await time(court);
  await p.waitForTimeout(300);
  assert.equal(await time(court), at, 'paused on leave');
  if (mobile) {
    await center(court);
    await p.waitForTimeout(80);
    assert.equal(await time(court), at);
  }
  else await court.hover();
  await wait(p, court, at + 0.08);
  assert((await time(court)) < at + 1, 'resume the held frame');
}
async function interactionEdges(browser, origin) {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  p.setDefaultTimeout(9000);
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  let fail = '';
  await p.route('**/*', (r) => {
    const u = new URL(r.request().url());
    return u.origin !== origin || (fail && u.pathname.includes(fail)) ? r.abort() : r.continue();
  });
  const url = origin + '/tennis-drills/';
  await p.goto(url);
  await p.locator('[data-choice=rejected]').tap();
  const court = p.locator('cu-rally').first();
  await center(court);
  assert(await control(court).isHidden());
  await wait(p, court, 0.2);
  await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  const hiddenAt = await time(court);
  await p.waitForTimeout(300);
  assert.equal(await time(court), hiddenAt);
  await p.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await wait(p, court, hiddenAt + 0.1);
  // Real touch scrolling must not follow the link.
  const cdp = await p.context().newCDPSession(p);
  const drag = async (type, y) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: y ? [{ x: 190, y }] : [] });
  const before = await p.evaluate(() => scrollY);
  await drag('touchStart', 430);
  for (const y of [411, 385, 355, 315, 285, 240, 205, 170]) {
    await drag('touchMove', y);
    await p.waitForTimeout(35);
  }
  await drag('touchEnd');
  await p.waitForTimeout(500);
  assert.equal(p.url(), url);
  assert((await p.evaluate(() => scrollY)) > before + 100);
  await center(court);
  await wait(p, court, 0.6);
  const toggle = p.locator('.preview-toggle');
  await toggle.evaluate(b => b.click());
  assert(await control(court).isVisible());
  await control(court).tap();
  await wait(p, court, (await time(court)) + 0.1);
  await control(court).tap();
  assert.match(await control(court).getAttribute('aria-label'), /^Resume preview of .+/);
  const stoppedManually = await time(court);
  await p.waitForTimeout(250);
  assert.equal(await time(court), stoppedManually);
  // Switch to a mouse on a touch-capable device, then back to touch.
  await toggle.evaluate(b => b.click());
  await court.hover();
  await wait(p, court, stoppedManually + 0.1);
  await p.mouse.move(10, 10);
  const held = await time(court);
  await p.waitForTimeout(420);
  assert.equal(await time(court), held);
  await p.locator('.activity-card:has(cu-rally) .eyebrow').first().tap();
  await center(court);
  await wait(p, court, held + 0.1);
  // Place two real cards in the same viewport and switch by proximity.
  await p.evaluate(() => {
    const [a, b] = [...document.querySelectorAll('cu-rally')].map((e) => e.closest('article'));
    a.after(b);
    for (const card of [a, b]) card.querySelector('.card-copy').style.display = 'none';
  });
  await center(court);
  await wait(p, court, 0.2);
  const other = p.locator('cu-rally').nth(1);
  await center(other);
  assert(await control(other).isHidden());
  await wait(p, other, 0.3);
  const stopped = await time(court);
  await p.waitForTimeout(320);
  assert.equal(await time(court), stopped);
  const detached = await other.elementHandle();
  await other.evaluate((e) => e.closest('article').remove());
  const end = await detached.evaluate((e) => e.at);
  await p.waitForTimeout(260);
  assert(await detached.evaluate((e, t) => e.at === t && e.controller.signal.aborted, end));
  await p.goto(origin + '/tennis-drills/cooperative-volley/');
  await center(court);
  await wait(p, court, 0.15);
  await p.goto(origin + '/practice-planner/');
  await p.locator('#singles-60 summary').tap();
  await center(court);
  await court.tap();
  await p.waitForURL(origin + '/tennis-drills/mini-court-depth-ladder/');
  await p.goBack();
  await court.waitFor();
  assert(await p.locator('#singles-60 details').evaluate((el) => el.open));
  assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), null);
  for (fail of ['drill-scene.mjs', '/poses/', '-preview.webp']) {
    await p.goto(url);
    await p.waitForSelector('body[data-practice-ready]');
    await center(court);
    assert(await control(court).isHidden());
    await p.waitForFunction((e) => (e.classList.contains('unavailable') || e.controller?.signal.aborted) && (!e.shadowRoot || e.shadowRoot.querySelector('svg').hasAttribute('hidden')), await court.elementHandle());
    const fallback = fail === '-preview.webp' ? '.thumbnail > svg' : 'cu-rally img';
    assert(await p.locator('.activity-card:has(cu-rally)').first().locator(fallback).isVisible());
    const link = p.locator('.activity-card:has(cu-rally) .drill-link').first();
    await p.keyboard.press('Tab');
    await link.focus();
    assert(
      await link.evaluate((e) => e.matches(':focus-visible') && getComputedStyle(e).outlineStyle !== 'none'),
    );
    await p.keyboard.press('Enter');
    await p.waitForURL(origin + '/tennis-drills/shadow-recovery/');
  }
  assert.deepEqual(errors, []);
  await p.close();
  const plain = await browser.newPage({ javaScriptEnabled: false });
  await plain.goto(url);
  assert.equal(await plain.locator('.activity-card .drill-link').count(), 50);
  await plain.locator('cu-rally img').first().click();
  await plain.waitForURL(origin + '/tennis-drills/shadow-recovery/');
  await plain.close();
  console.log(
    'Touch drag, hybrid input, manual previews, cleanup, Quick Practice Back, keyboard, JS and asset fallbacks OK',
  );
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const origin = 'http://127.0.0.1:' + server.address().port;
    await interactionEdges(browser, origin);
    for (const [width, height, theme] of [
      [1366, 768],
      [1920, 1080],
      [360, 800],
      [390, 844],
      [412, 915],
      [390, 844, 'light'],
      [390, 844, 'dark'],
    ]) {
      const mobile = width < 600,
        app = theme ? '?cu-app=1&cu-theme=' + theme : '';
      const p = await browser.newPage({ viewport: { width, height }, hasTouch: mobile, isMobile: mobile });
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      await p.route('**/*', (r) => {
        const u = new URL(r.request().url());
        if (u.origin !== origin) return r.abort();
        if (
          /^\/practice\/(?:practice\.css|(?:site|app|inline-drills|render|browser-plan|print-plan|drill-launcher|drill-player|drill-loader|drill-scene)\.mjs)$/.test(
            u.pathname,
          ) &&
          u.search !==
            (['/practice/site.mjs','/practice/app.mjs'].includes(u.pathname) ? '?v=ux521' :
              u.pathname === '/practice/practice.css' ? '?v=ux2' : u.pathname === '/practice/drill-scene.mjs' ? '?v=b1' :
              '?v=b11')
        )
          return r.abort();
        if (u.pathname === '/practice/discovery.css' && u.search !== '?v=a14') return r.abort();
        if (u.pathname === '/practice/drill.css' && u.search !== '?v=session1') return r.abort();
        if (u.pathname === '/practice/session-overview.mjs' && u.search !== '?v=ux521') return r.abort();
        if (['/practice/practice-home.mjs','/practice/practice-home.css'].includes(u.pathname) && u.search !== '?v=ux521') return r.abort();
        return r.continue();
      });
      const activate = (el) => (mobile ? el.tap() : el.click());
      const open = async (path) => {
        await p.goto(origin + path + app);
        await p.locator('body[data-practice-ready]').waitFor();
        const reject = p.locator('[data-choice=rejected]');
        if (await reject.isVisible()) await activate(reject);
      };
      await open('/tennis-drills/');
      const all = p.locator('.activity-card');
      assert.equal(await all.count(), 50);
      assert(
        await all.evaluateAll((cards) =>
          cards.every((card) => {
            const link = card.querySelector('.drill-link'),
              view = card.querySelector('.drill-links a');
            return (
              link.href === card.querySelector('h3 a').href &&
              link.href === view.href &&
              link.querySelector('figure') &&
              view.textContent.trim() === 'View drill' && view.querySelector('svg[aria-hidden=true]') && getComputedStyle(view).textDecorationLine === 'none' &&
              card.querySelector('[data-add]').textContent === 'Add to session'
            );
          }),
        ),
      );
      const cards = all.filter({ has: p.locator('cu-rally') });
      assert.equal(await cards.count(), 50);
      const pilots = cards.filter({
        has: p.locator('cu-rally[data-id="crosscourt-rally"],cu-rally[data-id="doubles-serve-return"]'),
      });
      assert.equal(await pilots.count(), 2);
      for (const i of [0, 1]) {
        const card = pilots.nth(i),
          court = card.locator('cu-rally');
        await play(p, court, mobile, 'card' + i + '-');
        const rect = await court.boundingBox();
        assert(rect.y + rect.height <= (await card.locator('.card-copy').boundingBox()).y);
        await activate(p.locator('.preview-toggle'));
        const at = await time(court);
        await center(court);
        if (!mobile) await court.hover();
        await p.waitForTimeout(360);
        assert.equal(await time(court), at);
        assert.equal(await p.getByText('Resume autoplay', { exact: true }).count(), 1);
        await activate(p.locator('.preview-toggle'));
        assert.equal(await card.locator('summary,.preview-toggle').count(),0);
        const detail = await browser.newPage();
        await detail.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
        await detail.goto(await card.locator('.drill-link').evaluate(a => a.href));
        assert(await detail.locator('#complete-instructions .written-instructions').isVisible());
        await detail.close();
      }
      await p.locator('#library-filters [name=search]').fill('crosscourt');
      await p.locator('.drill-link cu-rally').first().waitFor();
      await open('/practice-planner/');
      await activate(p.locator('#singles-60 summary'));
      await play(p, p.locator('#singles-60 cu-rally[data-id="crosscourt-rally"]'), mobile, 'preset');
      await activate(p.locator('#singles-60 [data-preset]'));
      const session = p.locator('.block-overview cu-rally[data-id="crosscourt-rally"]');
      await play(p, session, mobile, 'session');
      assert(
        await p.locator('.block-controls').evaluateAll(
          (bars, mobile) =>
            bars.length === 4 &&
            bars.every((bar) => {
              const boxes = [...bar.querySelectorAll('input,button')].map((e) => e.getBoundingClientRect());
              return (
                boxes.length === 5 &&
                boxes.every(
                  (r, i) =>
                    r.height === 46 && r.right <= innerWidth && r.top === boxes[mobile && i >= 3 ? 3 : 0].top,
                ) &&
                (!mobile || boxes[3].top >= boxes[0].bottom + 8)
              );
            }),
          mobile,
        ),
        'aligned toolbar',
      );
      await p.reload();
      await session.waitFor();
      // Wait until the browser has finished restoring the preceding scroll
      // offset, then put the preview in view and check its actual visibility.
      await p.waitForSelector('body[data-practice-ready]');
      // On mobile Chromium the restored scroll may still be animating across
      // dozens of frames after load. Let it settle before issuing the test scroll.
      await p.evaluate(async () => {
        let previous = scrollY;
        for (let stable = 0, frames = 0; stable < 5; frames++) {
          if (frames > 180) throw Error('Restored page never stopped scrolling');
          await new Promise(requestAnimationFrame);
          stable = scrollY === previous ? stable + 1 : 0;
          previous = scrollY;
        }
      });
      await center(session);
      assert(await session.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= innerHeight;
      }), 'restored session preview must fit the viewport');
      if (!mobile) await session.hover();
      else assert(await control(session).isHidden());
      await wait(p, session, 0.1);
      const saved = await p.evaluate((k) => localStorage.getItem(k), key);
      assert(saved);
      if (mobile) await session.tap();
      else await session.click();
      await p.waitForURL(origin + '/tennis-drills/crosscourt-rally/' + app);
      await p.goBack();
      await session.waitFor();
      assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), saved);
      await p.waitForFunction(
        (el) => el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().bottom <= innerHeight,
        await session.elementHandle(),
      );
      await p.emulateMedia({ reducedMotion: 'reduce' });
      for (const slug of ['crosscourt-rally', 'doubles-serve-return']) {
        await open('/tennis-drills/' + slug + '/');
        await p.locator('.drill-demo').scrollIntoViewIfNeeded();
        await p.locator('.show-player .drill-player').waitFor();
        assert.equal(await p.locator('.drill-demo > :is(img,figure,.drill-player):visible').count(), 1);
      }
      await open('/tennis-drills/4-players/');
      const reduced = p.locator('cu-rally').first();
      await center(reduced);
      if (!mobile) await reduced.hover();
      await p.waitForTimeout(500);
      assert.equal(await time(reduced), 0);
      assert(await reduced.locator('img').isVisible());
      await control(reduced).focus();
      await p.keyboard.press('Enter');
      await wait(p, reduced, 0.1);
      await p.keyboard.press('Space');
      const frozen = await time(reduced);
      await p.waitForTimeout(300);
      assert.equal(await time(reduced), frozen);
      assert.deepEqual(errors, []);
      console.log(
        width,
        theme || 'web',
        'previews, instructions, links, filtering, plans, controls, restore, Back, reduced motion and details OK',
      );
      await p.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
