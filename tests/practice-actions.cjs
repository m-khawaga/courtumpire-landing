// Measure the actual link, including the rim, with and without the saved-session dock.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const server = require('../scripts/preview.cjs');
const key = 'courtumpire.practice.v1';
const targets = ['#pick-form button','[data-custom]','[data-match]','.pick-links a:not([data-custom],[data-match])'];

async function probe(link) {
  return link.evaluate(a=>{
    const {x,y,width,height} = a.getBoundingClientRect();
    const points = [[width/2,height/2],[3,height/2],[width-3,height/2],[width/2,3],[width/2,height-3]];
    return {
      y:Math.round(y),height:Math.round(height),
      clear:points.every(([dx,dy])=>a.contains(document.elementFromPoint(x+dx,y+dy))),
      widthFits:document.documentElement.scrollWidth<=innerWidth
    };
  });
}
(async()=>{
  const {plans,sessionFor} = await import('../scripts/practice-plans.mjs');
  const data = JSON.stringify(sessionFor(plans[0]));
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const root = 'http://127.0.0.1:'+server.address().port;
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL});
  const errors = [];
  try {
    for (const [width,height,theme,large] of [[390,844],[360,800],[360,800,'',true],[1366,768],[360,565,'light'],[390,560,'dark']]) {
      const p = await browser.newPage({viewport:{width,height},isMobile:width<600,hasTouch:width<600});
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>new URL(r.request().url()).origin===root?r.continue():r.abort());
      const suffix = theme?'?cu-app=1&cu-theme='+theme:'';
      await p.goto(root+'/practice/'+suffix);
      await p.waitForSelector('body[data-practice-ready]',{state:'attached'});
      const reject = p.locator('[data-choice=rejected]').first();
      if (await reject.isVisible()) await reject.click();
      for (const saved of [false,true]) {
        if (saved) {
          await p.evaluate(([key,data])=>localStorage.setItem(key,data),[key,data]);
          await p.reload();
          await p.waitForSelector('#session-dock > button');
        }
        if (large) await p.evaluate(()=>document.documentElement.style.fontSize='130%');
        await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
        await p.waitForTimeout(350);
        assert.equal(await p.locator('[data-custom]').count(),1);
        assert.equal(await p.locator('.pick-links [data-custom]').count(),0);
        const first = await probe(p.locator('[data-custom]'));
        console.log(width,height,theme||'public',large?'130%':'default',saved?'saved':'empty',first);
        if (!theme && !large && width<=390) assert(first.clear);
        for (const selector of targets) {
          const link=p.locator(selector);
          await link.evaluate(a=>a.scrollIntoView({block:'center',behavior:'instant'}));
          const test = await probe(link);
          assert(test.clear && test.height>=44 && test.widthFits,selector+' '+JSON.stringify(test));
        }
        await p.locator('#pick-form [name=level]').focus();
        await p.keyboard.press('Tab');
        for (const selector of theme?[...targets.slice(0,2),...[1,2,3].map(n=>'.pick-shortcuts a:nth-child('+n+')'),...targets.slice(2)]:targets) {
          const link=p.locator(selector);
          await p.waitForTimeout(320);
          assert(await link.evaluate(a=>a===document.activeElement),'tab order '+selector);
          assert((await probe(link)).clear,'focus obscured '+selector+' at '+width+' '+theme);
          await p.keyboard.press('Tab');
        }
      }
      console.log('Four centers, four edge probes per control and keyboard focus passed with and without a session');
      await p.check('#pick-form [name=players][value="3"]');
      await p.check('#pick-form [name=duration][value="45"]');
      await p.selectOption('#pick-form [name=focus]','Movement');
      await p.selectOption('#pick-form [name=level]','Intermediate');
      await p.click('[data-custom]');
      await p.waitForURL(/practice-planner/);
      await p.waitForSelector('#planner-form:not([inert])');
      for (const [name,val] of Object.entries({players:'3',duration:'45',focus:'Movement',level:'Intermediate'}))
        assert.equal(await p.inputValue('#planner-form [name='+name+']'),val);
      await p.goBack();
      await p.waitForSelector('body[data-practice-ready]',{state:'attached'});
      await p.click('#pick-form button');
      await p.click('#pick-review [data-use]');
      await p.waitForSelector('#pick-review :text("Replace your session?")');
      await p.click('#pick-review button:first-child');
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),data);
      await p.close();
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>server.close());
