const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const server = require('../scripts/preview.cjs');
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const origin='http://127.0.0.1:'+server.address().port;
    for (const [width, height, app] of [[1904,1030,''],[360,800,''],[390,844,'?cu-app=1&cu-theme=light']]) {
      const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'});
      p.setDefaultTimeout(12000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.route('**/*',r=>{
        const url=new URL(r.request().url());
        if (url.origin!==origin) return r.abort();
        if (['/practice/drill.css','/practice/practice.css','/practice/site.mjs'].includes(url.pathname) && !url.search)
          return r.abort();
        return r.continue();
      });
      const open=async path=>{
        await p.goto(origin+path+app);
        await p.locator('body[data-practice-ready]').waitFor();
        const reject=p.locator('[data-choice=rejected]');
        if(await reject.isVisible()) await reject.click();
      };
      async function play(court,kind) {
        const url=p.url();
        const btn=court.locator('button');
        await btn.scrollIntoViewIfNeeded();
        await btn.click();
        await court.locator('button[aria-label^=Pause]').waitFor();
        await p.waitForFunction(el=>el.at>0.15,await court.elementHandle());
        await btn.click();
        assert.match(await btn.getAttribute('aria-label'),/^Resume/);
        assert.equal(p.url(),url);
        assert(await court.evaluate(el=>{
          const svg=el.shadowRoot.querySelector('svg').getBoundingClientRect();
          const box=el.getBoundingClientRect();
          return !el.querySelector('img').offsetHeight && svg.height>0 && svg.bottom<=box.bottom+1 &&
            svg.right<=box.right+1 && document.documentElement.scrollWidth<=innerWidth;
        }),'one contained court: '+kind);
        if(process.env.DRILL_PROOF) await court.locator('xpath=ancestor::article[1]').screenshot({path:process.env.DRILL_PROOF+'/'+kind+width+'.png'});
      }
      await open('/tennis-drills/');
      const cards=p.locator('.activity-card').filter({has:p.locator('cu-rally')});
      assert.equal(await cards.count(),2);
      for(const i of [0,1]){
        const card=cards.nth(i);
        await play(card.locator('cu-rally'),'card'+i+'-');
        const rect=await card.locator('cu-rally').boundingBox();
        assert(rect.y+rect.height<=(await card.locator('.card-copy').boundingBox()).y);
        await card.locator('summary').click();
        assert(await card.locator('.written-instructions').isVisible());
        await card.locator('summary').click();
      }
      await p.locator('#library-filters [name=search]').fill('crosscourt');
      await p.locator('cu-rally button').first().waitFor();
      await open('/practice-planner/');
      await p.locator('#singles-60 summary').click();
      await play(p.locator('#singles-60 cu-rally'),'preset');
      await p.locator('#singles-60 [data-preset]').click();
      await play(p.locator('.block-overview cu-rally'),'session');
      await p.reload();
      await p.locator('.block-overview cu-rally button').waitFor();
      for(const slug of ['crosscourt-rally','doubles-serve-return']){
        await open('/tennis-drills/'+slug+'/');
        await p.locator('.drill-demo').scrollIntoViewIfNeeded();
        await p.locator('.show-player .drill-player').waitFor();
        assert.equal(await p.locator('.drill-demo > :is(img,figure,.drill-player):visible').count(),1);
      }
      assert.deepEqual(errors,[]);
      console.log(width,app,'inline play, pause, instructions, filtering, plans, restore and detail OK');
      await p.close();
    }
  } finally {server.close();await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
