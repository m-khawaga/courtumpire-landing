// Render only the first frame of the real SVG. No page content can enter the crop.
const { chromium } = require('playwright');
const fs = require('node:fs');
const sharp = require('sharp');
const server = require('./preview.cjs');
(async () => {
  const { illustrations } = await import('../practice/illustrations.mjs');
  const browser = await chromium.launch({executablePath:process.env.CHROME_BIN});
  try {
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    for (const id of illustrations.keys()) {
      const page = await browser.newPage({viewport:{width:440,height:518},deviceScaleFactor:1.5});
      await page.route('**/frame.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html>'}));
      await page.goto('http://127.0.0.1:'+server.address().port+'/frame.html');
      await page.setContent('<style>body{margin:0}svg{display:block;width:440px;height:518px;font:bold 15px "DejaVu Sans",sans-serif}</style><svg viewBox="0 0 440 518"></svg>');
      await page.evaluate(async id=>{
        const {drills}=await import('/practice/drill-sequences.mjs');
        const {makeScene}=await import('/practice/drill-scene.mjs');
        const draw=await makeScene(document.querySelector('svg'),drills[id],new AbortController().signal);
        draw(0);
        await document.fonts.ready;
        await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
      },id);
      const frame=await sharp(await page.screenshot()).webp({quality:90}).toBuffer();
      fs.writeFileSync('assets/drills/'+id+'-preview.webp',frame);
      await page.close();
    }
  } finally { server.close(); await browser.close(); }
})();
