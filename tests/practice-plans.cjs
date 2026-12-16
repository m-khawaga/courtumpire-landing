const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');
(async () => {
  const { plans, sessionFor } = await import('../scripts/practice-plans.mjs');
  const { byId } = await import('../practice/catalogue.mjs');
  const { SESSION_KEY, conflicts, total, restore } = await import('../practice/core.mjs');
  assert.deepEqual(
    plans.map((p) => [p.players, p.duration]),
    [
      [2, 60],
      [2, 90],
      [4, 60],
      [4, 90],
    ],
  );
  for (const plan of plans) {
    const session = sessionFor(plan);
    assert.equal(total(session), plan.duration);
    assert.equal(session.settings.level, 'Intermediate');
    assert.equal(session.settings.activityCount, plan.duration === 60 ? 4 : 6);
    assert(byId.get(session.blocks[0].id).intro);
    assert.notEqual(byId.get(session.blocks.at(-1).id).type, 'Cooperative drill');
    for (const block of session.blocks) {
      const activity = byId.get(block.id);
      assert(activity && block.minutes >= activity.minimum);
      assert.deepEqual(conflicts(activity, session.settings), []);
    }
    assert.deepEqual(restore(JSON.stringify(session)), session);
  }
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port,
    url = origin + '/practice-planner/';
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
  const output = '.local-review/presets';
  fs.mkdirSync(output, { recursive: true });
  try {
    for (const width of [320, 360, 390, 1366]) {
      const c = await browser.newContext({
        viewport: { width, height: 870 },
        isMobile: width < 500,
        hasTouch: width < 500,
        reducedMotion: 'reduce',
      });
      const unexpected = [];
      await c.route('**/*', (r) => {
        const u = new URL(r.request().url());
        if (
          u.origin !== origin ||
          /\/practice\/drill|\/assets\/drills\/(?![a-z-]+-preview\.webp$)/.test(u.pathname)
        ) {
          unexpected.push(u.href);
          return r.abort();
        }
        return r.continue();
      });
      const p = await c.newPage();
      p.setDefaultTimeout(6000);
      const saved = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key)), SESSION_KEY);
      await p.goto(url);
      await p.locator('[data-choice=rejected]').click();
      assert.deepEqual(
        await p
          .locator('[name=activityCount] option')
          .evaluateAll((nodes) => nodes.map((n) => Number(n.value))),
        [3, 4, 5, 6, 7, 8],
      );
      let dialogs = 0,
        allow = false;
      p.on('dialog', async (dialog) => {
        dialogs++;
        assert.match(dialog.message(), /replaces/);
        await (allow ? dialog.accept() : dialog.dismiss());
      });
      for (const [index, plan] of plans.entries()) {
        await p.locator('.plan-formats a[href$="#'+plan.id.split('-')[0]+'-60"]').click();
        const card = p.locator('#' + plan.id),
          use = card.locator('[data-preset]');
        const old = await saved(),
          expected = sessionFor(plan);
        await card.locator('summary').press('Enter');
        assert.equal(await card.locator('li').count(), plan.blocks.length);
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        assert.deepEqual(await saved(), old);
        const initialDialogs = dialogs;
        if (index) {
          allow = false;
          await use.press('Enter');
          assert.equal(dialogs, initialDialogs + 1);
          assert.deepEqual(await saved(), old);
        }
        allow = true;
        await use.press('Enter');
        assert.equal(dialogs, index ? initialDialogs + 2 : 0);
        assert.deepEqual(await saved(), expected);
        assert.equal(await p.locator('[name=activityCount]').inputValue(), String(plan.blocks.length));
        assert.equal(await p.locator('.session-block').count(), plan.blocks.length);
        assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (width === 1366) {
          await p.pdf({ path: output + '/' + plan.id + '.pdf', format: 'A4', printBackground: true });
        }
        const input = p.locator('[data-minutes="0"]');
        await input.fill(String(expected.blocks[0].minutes + 1));
        await input.press('Tab');
        await p.locator('[data-down="0"]').click();
        assert.equal((await saved()).blocks[1].minutes, expected.blocks[0].minutes + 1);
        await p.locator('[data-swap="0"]').click();
        const edit = await saved();
        assert.notEqual(edit.blocks[0].id, expected.blocks[1].id);
        await p.reload();
        assert.deepEqual(await saved(), edit);
        assert.equal(await p.locator('[data-minutes="1"]').inputValue(), String(edit.blocks[1].minutes));
      }
      for (const theme of ['light', 'dark']) {
        await p.goto(url + '?cu-app=1&cu-theme=' + theme);
        await p.waitForSelector('body[data-practice-ready=true]');
        assert(await p.locator('.ready-plans').isVisible());
        assert.equal(await p.locator('[data-preset]').count(), 4);
        for (const id of ['doubles','singles']) {
          await p.locator('.plan-formats a[href$="#'+id+'-60"]').click();
          assert.equal(await p.locator('[data-preset]:visible').count(), 2);
          for (const minutes of [60,90]) assert(await p.locator('#'+id+'-'+minutes+' [data-preset]').isVisible());
        }
        const snapshot = await saved();
        await p.locator('#singles-60 summary').click();
        const href = new URL(await p.locator('#singles-60 li a').first().getAttribute('href'), origin);
        assert.equal(href.searchParams.get('cu-app'), '1');
        assert.equal(href.searchParams.get('cu-theme'), theme);
        allow = false;
        await p.locator('#singles-60 [data-preset]').click();
        assert.deepEqual(await saved(), snapshot);
        allow = true;
        await p.locator('#singles-60 [data-preset]').click();
        assert.deepEqual(await saved(), sessionFor(plans[0]));
        await p.goto(url + '?cu-app=1&cu-theme=' + theme + '#doubles-90');
        assert.deepEqual(await saved(), sessionFor(plans[0]));
        assert(await p.locator('#doubles-90').isVisible());
        assert(await p.locator('#session-dock > button').isVisible());
        await p.click('#session-dock > button');
        assert.equal(await p.locator('#session-sheet li').count(), plans[0].blocks.length);
        await p.click('#session-title');
        assert(
          await p.evaluate(
            () =>
              document
                .querySelector('.ready-plans')
                .compareDocumentPosition(document.querySelector('#planner-form')) &
              Node.DOCUMENT_POSITION_FOLLOWING,
          ),
        );
        assert(await p.locator('#planner-form').isVisible());
      }
      assert.deepEqual(unexpected, []);
      await c.close();
      console.log(
        width,
        'passed all four plans, exact timing, preview, confirm/cancel, load, edit, reorder, swap, restore and app checks',
      );
    }
    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(url);
    assert.equal(await plain.locator('.ready-plans article').count(), 4);
    assert.equal(await plain.locator('.ready-plans li a.text-link').count(), 20);
    assert(await plain.locator('.ready-plans li').evaluateAll(items => items.every(item => {
      const preview = item.querySelector('.drill-link');
      return !item.querySelector('cu-rally') || preview?.href === item.querySelector('.text-link').href;
    })));
    await plain.locator('.ready-plans summary').first().click();
    assert(await plain.locator('.ready-plans li a.text-link').first().isVisible());
  } finally {
    await browser.close();
    server.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
