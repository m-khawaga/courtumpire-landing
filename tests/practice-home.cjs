// Run after npm run build. All requests stay on the loopback test server.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {AxeBuilder} = require('@axe-core/playwright');
const server = require('../scripts/preview.cjs');
const output = process.env.CU_HOME_SHOTS;
(async()=>{
  const {plans,sessionFor} = await import('../scripts/practice-plans.mjs');
  const {SESSION_KEY,restore,total} = await import('../practice/core.mjs');
  const {activities} = await import('../practice/catalogue.mjs');
  const previous = sessionFor(plans[2]);
  previous.blocks.push({...previous.blocks[1], minutes:18});
  previous.edited = true;
  const raw = JSON.stringify(previous);
  assert(restore(raw));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try {

    // Hold deferred startup at the network boundary to inspect the first
    // rendered document independently of the speed of the test machine.
    for (const theme of ['light','dark']) {
      const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
      const query = `cu-app=1&cu-theme=${theme}`;
      let release,hold;
      const stall = () => {hold = new Promise(resolve=>{release=resolve;});};
      await p.route('**/*',async r=>{
        const url = new URL(r.request().url());
        if (url.origin!==origin) return r.abort();
        if (url.pathname==='/practice/site.mjs') await hold;
        await r.continue();
      });
      const check = async (group,time)=>{
        await p.waitForSelector('#pick-form[data-presented]',{timeout:5000});
        assert.equal(await p.getAttribute('html','data-cu-theme'),theme);
        assert.equal(await p.locator('.site-header:visible, a[href*="play.google.com"]:visible').count(),0);
        assert.equal(await p.inputValue('#pick-form [name=players]:checked'),group);
        assert.equal(await p.inputValue('#pick-form [name=duration]:checked'),time);
        assert.equal(await p.locator('#pick-form [role=status] img').count(),0);
        assert(await p.locator('#pick-form[inert]').isVisible());
        assert(!(await p.innerText('.pick-card')).includes('Singles'));
        release();
        await p.waitForSelector('body[data-practice-ready]');
        assert.equal(await p.locator('#pick-form[inert]').count(),0);
        assert.equal(await p.locator('link[data-cu-embedded-style]').count(),1);
      };
      // A slow app module must not swap in the public card or overwrite a tap.
      for (const early of [false,true]) {
        stall();
        // A same-URL reload deliberately restores history.state.picker.
        const entry = early ? 'cu-theme='+theme+'&cu-app=1' : query;
        await p.goto(origin+'/practice/?'+entry,{waitUntil:'commit'});
        const form = p.locator('#pick-form');
        const submit = form.locator('button');
        await form.locator('.pick-shortcuts').waitFor();
        assert.equal(await form.locator('.pick-shortcuts a').count(),3);
        assert.equal(await form.locator('.pick-actions [data-custom]').innerText(),'Build custom');
        assert.match(await form.locator('.pick-card').innerText(),/suggested practice/i);
        assert(await submit.isDisabled());
        const initial = await submit.boundingBox();
        if (early) {
          await form.locator('[name=players][value="1"]').tap();
          await form.locator('[name=duration][value="45"]').tap();
          await form.locator('[name=wall]').check();
          assert.match(await form.locator('[data-custom]').getAttribute('href'),/players=1.*duration=45.*wall=1/);
          assert.equal(await form.locator('.pick-shortcuts:visible').count(),0);
        }
        release();
        await p.waitForSelector('body[data-practice-ready]');
        assert(await submit.isEnabled());
        if (early) {
          assert.equal(await form.locator('[name=players]:checked').inputValue(),'1');
          assert.equal(await form.locator('[name=duration]:checked').inputValue(),'45');
          assert(await form.locator('[name=wall]').isChecked());
          assert.match(await form.locator('.pick-card').innerText(),/Solo practice/);
        } else {
          const ready = await submit.boundingBox();
          for (const axis of ['x','y','width','height']) assert(Math.abs(ready[axis]-initial[axis])<1,axis);
        }
      }
      for (const group of ['1','3']) {
        stall();
        await p.goto(`${origin}/practice-planner/?players=${group}&${query}`,{waitUntil:'commit'});
        await check(group,'60');
      }
      await p.goto(`${origin}/practice/?${query}`);
      await p.waitForSelector('body[data-practice-ready]');
      await p.check('#pick-form [name=players][value="3"]');
      await p.check('#pick-form [name=duration][value="45"]');
      await p.selectOption('#pick-form [name=focus]','Movement');
      await p.click('.pick-links a:nth-child(2)');
      await p.waitForSelector('.activity-card');
      stall();
      await p.goBack({waitUntil:'commit'});
      await check('3','45');
      assert.equal(await p.inputValue('#pick-form [name=focus]'),'Movement');
      assert(await p.evaluate(()=>Math.abs(scrollY-history.state.pickerScroll)<=1));
      console.log(theme,'pre-module theme, chooser, Back selection and scroll passed');


      stall();
      await p.goto(`${origin}/tennis-drills/?players=3&focus=Movement&${query}`,{waitUntil:'commit'});
      await p.waitForSelector('#library-filters[inert]',{timeout:5000});
      assert.equal(await p.inputValue('#library-filters [name=players]'),'3');
      assert.equal(await p.inputValue('#library-filters [name=focus]'),'Movement');
      assert(!(await p.isVisible('#results')));
      assert(await p.isVisible('#library-notice'));
      release();
      await p.waitForSelector('body[data-practice-ready]');
      assert(await p.isVisible('#results'));
      assert(!(await p.isVisible('#library-notice')));
      stall();
      await p.goto(`${origin}/practice-planner/?players=3&duration=45&focus=Movement&${query}#build-your-own`,{waitUntil:'commit'});
      await p.waitForSelector('#planner-form[inert]',{timeout:5000});
      assert.equal(await p.inputValue('#planner-form [name=players]'),'3');
      assert.equal(await p.inputValue('#planner-form [name=duration]'),'45');
      assert.equal(await p.inputValue('#planner-form [name=focus]'),'Movement');
      release();
      await p.waitForSelector('body[data-practice-ready]');
      assert.equal(await p.locator('#planner-form[inert]').count(),0);
      await p.close();
    }

    for (const [width,theme] of [[390,'light'],[360,'dark'],[412,'light'],[390,'web'],[1366,'web'],[1920,'web']]) {
      const c = await browser.newContext({viewport:{width,height:width>600?950:844},isMobile:width<600,hasTouch:width<600,reducedMotion:'reduce'});
      await c.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
      const p = await c.newPage();
      const errors = [];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(7500);
      const app = theme==='web'?'':`cu-app=1&cu-theme=${theme}`;
      const ready = () => p.waitForSelector('body[data-practice-ready]');
      const go = async route=>{
        await p.goto(origin+route+(route.includes('?')?'&':'?')+app);
        await ready();
        const reject = p.locator('[data-choice=rejected]').first();
        if (await reject.isVisible()) await reject.click();
      };
      const shot = async name=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'horizontal fit '+name);
        if (output) await p.screenshot({path:`${output}/${name}-${width}-${theme}.png`});
      };
      const read = () => p.evaluate(key=>localStorage.getItem(key),SESSION_KEY);
      const choose = (key,n)=>p.check(`#pick-form [name=${key}][value="${n}"]`);
      const checkBack = async()=>{
        await p.goBack();
        await ready();
        const fields = await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#pick-form'))));
        assert.deepEqual(fields,{players:'3',duration:'45',level:'Intermediate',focus:'Movement'});
        assert.equal(await read(),raw);
      };
      const axe = async()=>{
        const result = await new AxeBuilder({page:p}).include('#practice-picker').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze();
        assert.deepEqual(result.violations.map(v=>[v.id,v.nodes[0].target]),[]);
      };
      await go('/practice/');
      await axe();
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[SESSION_KEY,raw]);
      await p.reload();
      await ready();
      await p.waitForSelector('#session-dock > button');
      await choose('players',3);
      await choose('duration',45);
      await p.selectOption('#pick-form [name=focus]','Movement');
      await shot('movement');
      await p.evaluate(()=>scrollTo({top:170,behavior:'instant'}));
      const position = await p.evaluate(()=>scrollY);
      if (app) assert.equal(new URL(await p.locator('.pick-shortcuts a').evaluate(a=>a.href)).pathname,'/tennis-drills/3-players/');
      await p.click('.pick-links a[href*="tennis-drills/"]:not([data-match])');
      await ready();
      assert.equal(await p.locator('.activity-card').count(),50);
      await checkBack();
      await p.waitForFunction(y=>Math.abs(scrollY-y)<3,position);
      const matched = activities.filter(a=>a.players.includes(3)&&a.focus.includes('Movement'));
      assert((await p.textContent('[data-match]')).includes(String(matched.length)));
      await p.click('[data-match]');
      await ready();
      assert.equal(await p.locator('.activity-card').count(),matched.length);
      if (app) assert.equal(new URL(p.url()).searchParams.get('cu-theme'),theme);
      await checkBack();
      await p.click('[data-custom]');
      await ready();
      const custom = await p.evaluate(()=>Object.fromEntries(new FormData(document.querySelector('#planner-form'))));
      assert.equal(custom.players,'3');
      assert.equal(custom.duration,'45');
      assert.equal(custom.focus,'Movement');
      assert.equal(custom.activityCount,'4');
      await checkBack();
      await p.click('#pick-form button');
      await p.waitForSelector('#pick-review li');
      assert.equal(await p.locator('#pick-review li').count(),4);
      if (!app) assert(await p.evaluate(()=>document.querySelector('#pick-review h2').getBoundingClientRect().top >=
        document.querySelector('.site-header').getBoundingClientRect().bottom),'review clears the sticky header');
      await shot('review');
      await axe();
      await p.click('[data-use]');
      await p.waitForSelector('#pick-review h2:text("Replace")');
      if (app) {
        const replace = p.locator('#pick-review [data-use]');
        assert.equal(await p.textContent('#pick-review button:first-child'),'Keep saved session');
        await replace.evaluate(button=>button.click()); // synthetic second tap, while disarmed
        assert.equal(await read(),raw);
        await replace.focus();
        await p.goBack();
        await p.waitForSelector('#pick-review ol');
        assert.equal(await read(),raw);
        await p.click('#pick-review [data-use]');
        await p.waitForSelector('#pick-review h2:text("Replace")');
        const other = JSON.stringify(sessionFor(plans[1]));
        await p.evaluate(([k,v])=>localStorage.setItem(k,v),[SESSION_KEY,other]);
        await replace.click();
        assert.equal(await read(),other);
        assert(await replace.isDisabled());
        await p.evaluate(([k,v])=>localStorage.setItem(k,v),[SESSION_KEY,raw]);
        await p.goBack();
        await p.waitForSelector('#pick-review ol');
        await p.click('#pick-review [data-use]');
        await p.waitForSelector('#pick-review h2:text("Replace")');
        await axe();
      }
      await shot('confirm');
      await p.click('#pick-review button:first-child');
      await p.waitForSelector('#pick-form');
      assert.equal(await read(),raw);
      await p.click('#pick-form button');
      await p.goBack();
      await p.waitForSelector('#pick-form');
      assert.equal(await read(),raw);
      await p.click('#pick-form button');
      await p.click('[data-use]');
      await p.click('[data-use]');
      await p.waitForSelector('#pick-form');
      await p.reload();
      await ready();
      const next = restore(await read());
      assert.equal(total(next),45);
      assert.equal(next.settings.players,3);
      assert.equal(next.settings.focus,'Movement');
      await p.click('#session-dock > button');
      await p.locator('.session-duration').first().click();
      await shot('minutes');
      await p.click('[data-done]');
      await p.goBack();
      await go('/practice-planner/?players=1');
      await choose('duration',30);
      assert.equal(await p.inputValue('#pick-form [name=level]'),'Beginner');
      await p.check('.pick-wall input');
      await shot('wall');
      await p.click('[data-custom]');
      await ready();
      assert(await p.isChecked('#planner-form [name=wall]'));
      assert.equal(await p.inputValue('#planner-form [name=duration]'),'30');
      assert.equal(await p.inputValue('#planner-form [name=activityCount]'),'3');
      await p.goBack();
      await ready();
      assert(await p.isChecked('.pick-wall input'));
      await p.uncheck('.pick-wall input');
      await p.click('[data-match]');
      await ready();
      assert.equal(await p.locator('.activity-card').count(),activities.filter(a=>a.players.includes(1)&&a.level==='Beginner'&&!a.facilities.includes('wall')).length);
      await p.click('#reset-filters');
      assert.equal(await p.locator('.activity-card').count(),50);
      await go('/practice/?players=4&duration=90');
      await p.evaluate(()=>document.documentElement.style.fontSize='130%');
      await shot('enlarged');
      if (!app && width<600) {
        const clearance = await p.evaluate(()=>document.querySelector('.site-header nav').getBoundingClientRect().left -
          document.querySelector('.site-header .brand').getBoundingClientRect().right);
        assert(clearance>=0,'brand and navigation must not overlap');
      }
      await p.click('#pick-form button');
      assert.equal(await p.locator('#pick-review li').count(),6);
      await shot('enlarged-review');
      assert.deepEqual(errors,[]);
      console.log(width,theme,'Back, filters, builder, repeated saved plan, review, axe, cancel, replacement, reload, wall, reduced motion and enlarged text passed');
      await c.close();
    }
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exit(1);});
