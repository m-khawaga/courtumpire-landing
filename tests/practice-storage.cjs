// Loopback-only fault injection. Keep the saved bytes and tab checkpoint observable
// even while the app sees a blocked Storage API.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const server = require('../scripts/preview.cjs');
(async()=>{
  const {plans,sessionFor} = await import('../scripts/practice-plans.mjs');
  const {SESSION_KEY:key,restore} = await import('../practice/core.mjs');
  const raw = JSON.stringify(sessionFor(plans[1]));
  const progress = JSON.stringify({row:1,id:'original',signature:JSON.stringify(restore(raw))});
  const cp = 'courtumpire.courtside.v1';
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  try {
    for (const mode of ['blocked','malformed','visit','quota','edits','changed','cleared','lost-read','normal']) {
      const c = await browser.newContext({viewport:{width:360,height:583},hasTouch:true,isMobile:true});
      await c.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
      const p = await c.newPage();
      p.setDefaultTimeout(5000);
      const initial = mode==='malformed'?'{bad':mode==='visit'?null:raw;
      await p.addInitScript(({key,cp,initial,progress,mode})=>{
        if (initial) {
          localStorage.setItem(key,initial);
          sessionStorage.setItem(cp,progress);
        }
        const {getItem,setItem} = Storage.prototype;
        window.snapshot = ()=>[getItem.call(localStorage,key),sessionStorage.getItem(cp)];
        window.block = mode==='blocked';
        window.quota = ['quota','edits','visit'].includes(mode);
        Storage.prototype.getItem = function(k) {
          if (window.block && k===key) throw new DOMException('blocked','SecurityError');
          return getItem.call(this,k);
        };
        Storage.prototype.setItem = function(k,v) {
          if (window.quota && k===key) throw new DOMException('full','QuotaExceededError');
          return setItem.call(this,k,v);
        };
      },{key,cp,initial,progress,mode});
      const check = async (plan=initial,mark=initial?progress:null)=>assert.deepEqual(await p.evaluate(()=>snapshot()),[plan,mark],mode);
      const review = p.locator('#pick-review');
      const use = review.locator('[data-use]');
      const dock = p.locator('#session-dock small');
      const open = async()=>{await p.click('#pick-form button');await review.waitFor();};
      const shot = async name=>{if(process.env.CU_STORAGE_SHOTS) await p.screenshot({path:process.env.CU_STORAGE_SHOTS+'/'+name+'.png'});};
      await p.goto(origin+'/practice/?cu-app=1&cu-theme=dark');
      await p.waitForSelector('body[data-practice-ready]');
      await check();
      if (mode==='visit') {
        await open(); await use.click(); await p.waitForSelector('#pick-form');
        assert.match(await dock.textContent(),/This visit only/);
        await check();
      }
      if (mode==='edits') {
        await p.click('#session-dock > button');
        await p.locator('.session-duration').first().click();
        await p.fill('#session-sheet input[type=number]','23');
        await p.click('[data-done]');
        await p.goBack();
        assert.match(await dock.textContent(),/Unsaved edits/);
        await check();
      }
      await p.check('[name=players][value="1"]');
      await open();
      await check();
      if (mode==='blocked'||mode==='malformed') {
        assert.match(await review.innerText(),/cannot be verified/);
        await use.click();
        assert.doesNotMatch(await review.innerText(),/Replace session|My session · Saved/);
        await check();
        await p.evaluate(([k,v])=>{window.block=false;localStorage.setItem(k,v);},[key,raw]);
        await use.click();
        assert.match(await dock.textContent(),/Saved/);
        await check(raw);
        await use.click();
        await review.locator('button').first().click();
        await p.waitForSelector('#pick-form');
        await check(raw);
      } else {
        await use.click();
        assert(await use.isDisabled());
        await use.evaluate(e=>e.click());
        await check();
        if (mode==='edits'||mode==='visit') {
          const label = await review.innerText();
          if (mode==='edits') {
            assert.match(label,/Unsaved edits/);
            assert.match(label,/Saved/);
            assert.match(label,/discard both/);
          } else assert.doesNotMatch(label,/Saved|Keep saved/);
          await shot(mode);
        }
        if (mode==='changed'||mode==='cleared') {
          const other = await c.newPage();
          await other.goto(origin+'/practice/');
          const next = mode==='cleared'?null:JSON.stringify(sessionFor(plans[3]));
          await other.evaluate(([k,v])=>v?localStorage.setItem(k,v):localStorage.removeItem(k),[key,next]);
          await use.click();
          assert.match(await review.innerText(),/Session changed/);
          await check(next,null);
        } else {
          if (mode==='lost-read') await p.evaluate(()=>window.block=true);
          await use.click();
          if (mode==='normal') {
            await p.waitForSelector('#pick-form');
            const [value,mark] = await p.evaluate(()=>snapshot());
            assert.equal(restore(value).settings.players,1);
            assert.equal(mark,null);
          } else {
            assert.match(await review.innerText(),/Could not save|cannot be verified/);
            await check();
            await p.goBack();await review.locator('ol').waitFor();
            await check();
            await p.goBack();await p.waitForSelector('#pick-form');
            await check();
            if (mode==='quota') {
              await p.click('#session-dock > button');
              assert.match(await p.innerText('[data-visit=start]'),/Resume activity 2 of 6/);
              await shot('preserved');
            }
          }
        }
      }
      console.log(mode,'passed');
      await c.close();
    }
  } finally {await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
