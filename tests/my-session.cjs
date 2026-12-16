// Run with node tests/my-session.cjs. All writes stay in disposable profiles.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const server = require('../scripts/preview.cjs');
const key = 'courtumpire.practice.v1';
const bar = '#session-dock > button';
const sheet = '#session-sheet';
const list = '#session-sheet ol';
const rows = list+' > li';
const undo = '.session-feedback button';
const read = p => p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const dialog = (p,selector,accept=false) => {
  p.once('dialog', d=>accept ? d.accept() : d.dismiss());
  return p.click(selector);
};

(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  const errors = [];
  const {restore,total} = await import('../practice/core.mjs');
  const {activities} = await import('../practice/catalogue.mjs');
  const {illustrations} = await import('../practice/illustrations.mjs');
  const {sessionFor,plans} = await import('../scripts/practice-plans.mjs');
  const open = async(p,route)=>{
    await p.goto(origin+route);
    await p.waitForSelector('body[data-practice-ready]');
    const reject = p.locator('[data-choice=rejected]').first();
    if (await reject.isVisible()) await reject.click();
  };
  const page = async(width=390)=>{
    const p = await browser.newPage({viewport:{width,height:844},hasTouch:width<800,isMobile:width<800});
    p.setDefaultTimeout(7500);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
    return p;
  };
  try {
    const p = await page();
    await open(p,'/tennis-drills/');
    assert(await p.locator(bar).isHidden());
    await p.tap('.preview-toggle');
    await p.reload();
    await p.getByRole('button',{name:'Resume previews'}).tap();
    assert.equal(await p.locator('.preview-toggle').count(),1);
    await p.click('[data-add=parallel-lane-pairs]');
    const first = await read(p);
    assert.deepEqual(first,restore(JSON.stringify(first)));
    assert.equal(first.settings.players,4);
    await p.click('[data-add=crosscourt-rally]');
    await p.getByText('Keep my current session',{exact:true}).click();
    assert.deepEqual(await read(p),first);
    await p.click(bar);
    await p.click('[data-drop]');
    assert.equal((await read(p)).blocks.length,0);
    await p.keyboard.press('Escape');
    await p.locator(sheet).waitFor({state:'hidden'});
    await p.click(undo);
    assert.deepEqual(await read(p),first);
    await p.click('[data-add=team-consistency]');
    await p.click('[data-add=doubles-partner-rotation]');
    const three = await read(p);
    const y = await p.evaluate(()=>scrollY);
    await p.click(bar);
    assert.equal(await p.locator(rows).count(),3);
    await p.locator('[data-drop]').nth(1).click();
    await p.locator('[data-drop]').first().click();
    await p.click(undo);
    await p.click(undo);
    assert.deepEqual(await read(p),three);
    await p.locator('[data-drop]').first().click();
    await p.locator('[data-grip]').first().click();
    await p.click('[data-shift="1"]:visible');
    assert(await p.locator(undo).isHidden());
    assert.deepEqual((await read(p)).blocks,three.blocks.slice(1).reverse());
    await p.keyboard.press('Alt+ArrowUp');
    assert.deepEqual((await read(p)).blocks,three.blocks.slice(1));
    await p.goBack();
    await p.locator(sheet).waitFor({state:'hidden'});
    assert(Math.abs(await p.evaluate(()=>scrollY)-y)<3);
    await p.reload();
    await p.click(bar);
    await p.click('[data-more]');
    await p.click('[data-clear]');
    await p.click('[data-cancel]');
    assert.deepEqual((await read(p)).blocks,three.blocks.slice(1));
    await p.click('[data-more]');
    await p.click('[data-clear]');
    await p.click('[data-confirm]');
    await p.waitForFunction(k=>localStorage.getItem(k)===null,key);
    assert(await p.locator(bar).isHidden());
    console.log('Initial add, incompatible practice, last removal, stacked Undo, invalidation, Back, cancel and clear passed');
    for (const plan of plans) {
      await open(p,'/practice-planner/?cu-app=1&cu-theme=dark');
      const old = await read(p), selector = '#'+plan.id+' [data-preset]';
      if (old) {
        await dialog(p,selector);
        assert.deepEqual(await read(p),old);
        await dialog(p,selector,true);
      } else await p.click(selector);
      const session=await read(p);
      assert.deepEqual(session,sessionFor(plan));
      await p.click(bar);
      assert((await p.locator('.session-meta').textContent()).endsWith(total(session)+' min'));
      assert.equal(await p.locator(rows).count(),session.blocks.length);
      await p.click('[data-visit=edit]');
      await p.locator(sheet).waitFor({state:'hidden'});
      const minutes=p.locator('[data-minutes="0"]');
      await minutes.fill(String(session.blocks[0].minutes+1));
      await minutes.press('Tab');
      assert.equal(total(await read(p)),total(session)+1);
      await open(p,'/practice/?cu-app=1&cu-theme=light');
      await p.click(bar);
      await p.click('[data-visit=start]');
      await p.locator('.courtside-header').waitFor();
      assert.equal(await p.evaluate(()=>document.documentElement.dataset.cuTheme),'light');
      assert(await p.locator(bar).isHidden());
      await p.click('[data-next]');
      assert.equal(await p.locator('.session-block').getAttribute('data-block'),'1');
      await p.click('[data-exit]');
    }
    console.log('All presets, replacement protection, edits and courtside navigation passed');
    const long=await read(p);
    long.blocks = Array.from({length:24},(_,i)=>long.blocks[i%long.blocks.length]);
    assert(restore(JSON.stringify(long)));
    assert.equal(restore(JSON.stringify({...long,blocks:[...long.blocks,long.blocks[0]]})),null);
    await p.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,long]);
    await open(p,'/tennis-drills/4-players/');
    await p.click('[data-add=parallel-lane-pairs]');
    assert.match(await p.locator('#library-notice').innerText(),/24/);
    assert.deepEqual(await read(p),long);
    await p.click(bar);
    assert.equal(await p.locator(rows).count(),24);
    assert.equal(await p.locator(sheet+' cu-rally').count(),0);
    await p.locator(rows).last().scrollIntoViewIfNeeded();
    assert(await p.locator(list).evaluate(el=>el.scrollTop>0));
    assert(await p.locator('[data-visit=start]').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight));
    await p.keyboard.press('Escape');
    await p.locator(sheet).waitFor({state:'hidden'});
    assert(await p.locator(bar).evaluate(e=>document.activeElement===e));
    console.log('24-block limit, independent scroll and focus return passed');
    for (const width of [390,1366]) {
      const q=await page(width);
      await open(q,'/practice/');
      await q.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,three]);
      await open(q,'/tennis-drills/4-players/');
      await q.click(bar);
      const grip=q.locator('[data-grip]').first(), dest=q.locator(rows).nth(2);
      if (width===1366) {
        await grip.dragTo(dest);
      } else {
        const cdp=await q.context().newCDPSession(q);
        const a=await grip.boundingBox(),b=await dest.boundingBox();
        const touch=(type,y)=>cdp.send('Input.dispatchTouchEvent',{
          type,touchPoints:y?[{x:a.x+a.width/2,y}]:[]
        });
        await touch('touchStart',a.y+a.height/2);
        await touch('touchMove',a.y+a.height);
        await touch('touchMove',b.y+b.height/2);
        await touch('touchEnd');
      }
      const moved=await read(q);
      assert.deepEqual(moved.blocks,[three.blocks[1],three.blocks[2],three.blocks[0]]);
      assert.equal(total(moved),total(three));
      await q.locator('[data-drop]').first().click();
      await q.locator(undo).waitFor();
      await q.locator(undo).waitFor({state:'hidden',timeout:10000});
      assert.deepEqual((await read(q)).blocks,moved.blocks.slice(1));
      await q.close();
    }
    console.log('Touch and mouse handles, assigned times and Undo timeout passed');
    for(const a of activities) {
      await open(p,'/tennis-drills/'+a.slug+'/');
      assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),'https://courtumpire.com/tennis-drills/'+a.slug+'/');
      assert(await p.locator('#complete-instructions .written-instructions').isVisible());
      assert.equal(await p.locator('.drill-options button').count(),0);
      assert.equal(await p.locator('.preview-toggle').count(),Number(await p.locator('cu-rally').count()>0));
      if (illustrations.has(a.id)) {
        await p.locator('.drill-demo').scrollIntoViewIfNeeded();
        await p.waitForFunction(()=>Number(document.querySelector('.drill-track input').value)>0);
        assert.equal(await p.locator('.drill-demo > :is(img,figure,.drill-player):visible').count(),1);
      } else assert(await p.locator('#complete-instructions .court-figure').isVisible());
    }
    assert.equal(activities.length,50);
    assert.equal(illustrations.size,18);
    assert.deepEqual(errors,[]);
    console.log('50 details, 18 players, fallback schematics, captions and canonical links passed');
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
