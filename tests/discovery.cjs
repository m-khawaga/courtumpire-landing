// End-to-end discovery, custom proposal and storage protections, including rebuilt history.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const server = require('../scripts/preview.cjs');
const {AxeBuilder} = require('@axe-core/playwright');

(async()=>{
  const {activities} = await import('../practice/catalogue.mjs');
  const {defaults,generate,SESSION_KEY,restore,total} = await import('../practice/core.mjs');
  const {illustrations} = await import('../practice/illustrations.mjs');
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const root = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  const evidence = process.env.PRACTICE_PROOF;
  try {
    for (const [width,theme] of [[390,'light'],[360,'dark'],[412,'web'],[1366,'web'],[1920,'web']]) {
      const mobile = width<600;
      const context = await browser.newContext({viewport:{width,height:mobile?844:950},isMobile:mobile,hasTouch:mobile});
      const p = await context.newPage();
      const errors = [];
      p.setDefaultTimeout(7500);
      p.on('pageerror',err=>errors.push(err.message));
      await p.route('**/*',route=>new URL(route.request().url()).origin===root?route.continue():route.abort());
      const ready = async()=> {
        await p.waitForSelector('body[data-practice-ready]');
        const reject = p.locator('[data-choice=rejected]').first();
        if (await reject.isVisible()) await reject.click();
        if (theme!=='web') {
          assert.equal(await p.getAttribute('html','data-cu-theme'),theme);
          assert.equal(await p.locator('.site-header:visible,a[href*="play.google.com"]:visible').count(),0);
        }
      };
      const open = async path=>{
        const url = new URL(root+path);
        if (theme!=='web') {
          url.searchParams.set('cu-app','1');
          url.searchParams.set('cu-theme',theme);
        }
        await p.goto(url.href);
        await ready();
      };
      const shot = async name=>{
        await p.waitForTimeout(200);
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' fits '+width);
        if (evidence) await p.screenshot({path:evidence+'/'+name+'-'+width+'.png'});
      };
      const audit = async selector=>{
        if (![390,412].includes(width)) return;
        const {violations} = await new AxeBuilder({page:p}).include(selector)
          .withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
        assert.deepEqual(violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]),[]);
      };
      const saved = ()=>p.evaluate(k=>localStorage.getItem(k),SESSION_KEY);
      const old = JSON.stringify(generate({...defaults,players:2,duration:60,activityCount:4}));
      await open('/tennis-drills/?players=3&focus=Movement');
      assert.equal(await p.locator('#results article').count(),5);
      assert.equal(await p.getAttribute('body','data-layout'),mobile?'list':'grid');
      await audit('#library-filters');
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[SESSION_KEY,old]);
      await p.click('#reset-filters');
      const select = (name,value)=>p.selectOption('#library-filters [name='+name+']',value);
      const ids = ()=>p.locator('#results [data-add]').evaluateAll(nodes=>nodes.map(b=>b.dataset.add));
      await p.click('.filter-options summary');
      for (const guide of ['animated','static']) {
        await select('guide',guide);
        assert.deepEqual(await ids(),activities.filter(a=>illustrations.has(a.id)===(guide==='animated')).map(a=>a.id));
      }
      await select('guide','');
      await select('wall','required');
      assert.deepEqual(await ids(),activities.filter(a=>a.facilities.includes('wall')).map(a=>a.id));
      await select('wall','exclude');
      await select('equipment','pair');
      await p.click('[data-choice-value="4"]');
      await select('guide','animated');
      await p.fill('[name=search]','parallel');
      await p.click('#view-switch');
      assert.deepEqual(await ids(),['parallel-lane-pairs']);
      const before = await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#library-filters'))));
      await shot('filters');
      const view = p.locator('#results .drill-links a');
      await view.focus();
      const top = (await view.boundingBox()).y;
      await p.keyboard.press('Enter');
      await p.waitForURL('**/parallel-lane-pairs/**');
      await ready();
      await p.goBack();
      await ready();
      await p.waitForTimeout(200);
      assert.deepEqual(await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#library-filters')))),before);
      assert.equal(await p.getAttribute('body','data-layout'),mobile?'grid':'list');
      assert(await p.evaluate(()=>document.querySelector('.filter-options').open));
      assert(await view.evaluate(el=>el===document.activeElement));
      assert(Math.abs((await view.boundingBox()).y-top)<3);
      await p.fill('[name=search]','nonexistent');
      assert.equal((await ids()).length,0);
      await shot('empty');
      await p.click('#reset-filters');
      assert.equal((await ids()).length,50);
      await open('/practice-planner/?players=3&duration=45&focus=Movement&level=Intermediate#build-your-own');
      const choose = value=>p.click('#planner-form [data-choice-value="'+value+'"]');
      const submit = '#planner-form [type=submit]';
      const use = '#builder-review [data-use]';
      if (width===390) {
        // Legacy multiplayer plans can contain wall. Reading or previewing one
        // must never migrate it or leak the solo preference into a proposal.
        const legacy = JSON.stringify(generate({...defaults,facilities:['court','wall']}));
        await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[SESSION_KEY,legacy]);
        await p.reload();
        await ready();
        const wall = p.locator('#planner-form [name=wall]');
        const preview = async players=>{
          await choose(players);
          assert.equal(await wall.isVisible(),players===1);
          assert.equal(await wall.isEnabled(),players===1);
          await p.click(submit);
          const blocks = await p.locator('#builder-review li').evaluateAll(rows=>rows.map(row=>({
            id:row.querySelector('a').pathname.split('/')[2],minutes:parseInt(row.querySelector('b').textContent)
          })));
          await p.goBack();
          await p.waitForSelector(submit);
          assert.equal(await saved(),legacy);
          return blocks;
        };
        await choose(1);
        await wall.uncheck();
        const without = await preview(1);
        assert(without.every(x=>!activities.find(a=>a.slug===x.id).facilities.includes('wall')));
        const groups = new Map();
        for (const n of [2,3,4]) groups.set(n,await preview(n));
        await choose(1);
        await wall.check();
        const withWall = await preview(1);
        assert.deepEqual(withWall,generate({...defaults,players:1,duration:45,activityCount:4,
          focus:'Movement',level:'Intermediate',facilities:['court','wall']}).blocks);
        for (const n of [2,3,4]) {
          assert.deepEqual(await preview(n),groups.get(n));
          await choose(1);
          assert(await wall.isChecked());
        }
        await choose(3);
        await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[SESSION_KEY,old]);
        await p.reload();
        await ready();
      }
      await choose('custom');
      await p.fill('[name=custom]','15');
      await p.selectOption('[name=activityCount]','8');
      assert(await p.isDisabled(submit));
      assert(await p.isVisible('#adjust-plan'));
      await p.locator('#builder-feedback').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await shot('impossible');
      assert.equal(await p.inputValue('[name=custom]'),'15');
      assert.equal(await p.inputValue('[name=activityCount]'),'8');
      await p.click('#adjust-plan');
      assert(await p.isEnabled(submit));
      await choose('custom');
      await p.fill('[name=custom]','75');
      await p.selectOption('[name=activityCount]','5');
      assert.match(await p.innerText('#builder-feedback'),/71 min of drills · 4 min/);
      await audit('#planner-form');
      await shot('custom');
      for (const action of ['cancel','back','confirm']) {
        await p.click(submit);
        await p.waitForSelector(use);
        assert.equal(await p.locator('#builder-review li').count(),5);
        assert.equal(await saved(),old);
        if (action==='cancel') {
          await shot('review');
          await audit('#builder-review');
        }
        await p.click(use);
        assert.match(await p.innerText('#builder-review'),/Current session[\s\S]*60 min[\s\S]*Proposed practice[\s\S]*75 min/);
        assert.equal(await saved(),old);
        if (action==='cancel') {
          await shot('compare');
          await p.click('#builder-review button:first-child');
        } else if (action==='back') await p.goBack();
        else await p.click(use);
        await p.waitForSelector(submit);
        if (action!=='confirm') assert.equal(await saved(),old);
        assert.equal(await p.inputValue('[name=custom]'),'75');
        assert.equal(await p.inputValue('[name=activityCount]'),'5');
        assert.equal(await p.inputValue('[name=focus]'),'Movement');
      }
      const result = restore(await saved());
      assert.equal(result.blocks.length,5);
      assert.equal(total(result),75);
      assert.deepEqual(result,generate(result.settings));
      await p.reload();
      await ready();
      assert.equal(await p.locator('.session-block').count(),5);
      await open('/tennis-drills/two-against-one/');
      await audit('#complete-instructions');
      await p.click('.written-instructions summary >> nth=0');
      await shot('setup');
      await open('/tennis-drills/crosscourt-rally/');
      await p.waitForSelector('.show-player');
      await audit('#complete-instructions');
      for (const path of ['/tennis-drills/','/tennis-drills/two-against-one/','/practice-planner/#build-your-own']) {
        await open(path);
        await p.evaluate(()=>document.documentElement.style.fontSize='200%');
        if (path.includes('planner')) await p.locator('#planner-form').evaluate(el=>el.scrollIntoView({behavior:'instant'}));
        await shot('large-'+(await p.getAttribute('body','data-page')));
      }
      assert.deepEqual(errors,[]);
      console.log(width,theme,'discovery, Back, feasibility, confirmation, restoration, text scaling passed');
      await context.close();
    }
  } finally { await browser.close();server.close(); }
})().catch(err=>{console.error(err);process.exit(1);});
