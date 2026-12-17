// Run from the repository root with Node and CHROME_BIN if needed. No site HTML is rendered.
const { chromium } = require('playwright');
const fs = require('node:fs');
const sharp = require('sharp');
const server = require('./preview.cjs');
const dir = '.local-review/panels';
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const { illustrations } = await import('../practice/illustrations.mjs');
  const { byId } = await import('../practice/catalogue.mjs');
  const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
  try {
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    for (const id of illustrations.keys()) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(id)) continue;
      const page = await browser.newPage({ viewport: { width: 440, height: 518 }, deviceScaleFactor: 1.5 });
      await page.route('**/frame.html', (route) =>
        route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }),
      );
      await page.goto('http://127.0.0.1:' + server.address().port + '/frame.html');
      await page.setContent(
        '<style>body{margin:0}svg{display:block;width:440px;height:518px;font:bold 15px "DejaVu Sans",sans-serif}</style><svg viewBox="0 0 440 518"></svg>',
      );
      const metadata = await page.evaluate(async (id) => {
        const { loadDrill } = await import('/practice/drill-loader.mjs');
        const { makeScene } = await import('/practice/drill-scene.mjs');
        const { pos, shotAt } = await import('/practice/drill-motion.mjs?v=advanced1');
        const d = await loadDrill(id),
          svg = document.querySelector('svg');
        const draw = await makeScene(svg, d, new AbortController().signal);
        draw(0);
        await document.fonts.ready;
        window.panel = (t) => {
          // Re-render at the selected instant. Adapt only a detached copy for ink on white.
          draw(t);
          const s = svg.cloneNode(true),
            navy = '#112952';
          const ink = (tag, attrs) => {
            const e = document.createElementNS(svg.namespaceURI, tag);
            for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
            s.append(e);
            return e;
          };
          for (const path of s.querySelectorAll(
            ':scope > rect,:scope > path[fill="url(#drill-turf)"],:scope > path[fill="#004e50"]',
          ))
            path.remove();
          for (const e of s.querySelectorAll(
            '[stroke="#e9fff7"], [stroke="#fff"], [stroke="#ffffff"],[stroke="#8eb0bf"],[stroke="#94ffe9"]',
          ))
            e.setAttribute('stroke', navy);
          for (const e of s.querySelectorAll('.roster, [fill="#102843"]')) e.setAttribute('fill', 'white');
          for (const e of s.querySelectorAll('[stroke="#b1d0d5"]')) e.setAttribute('stroke', navy);
          for (const e of s.querySelectorAll('path[fill="#fff"]')) e.setAttribute('fill', navy);
          const counters = s.querySelectorAll('[data-counter]');
          for (const tile of counters) {
            tile.querySelector('rect').setAttribute('fill', '#e4f2f1');
            for (const text of tile.querySelectorAll('text')) text.setAttribute('fill', navy);
          }
          for (const ball of s.querySelectorAll('circle[r="8.5"]')) ball.parentNode.parentNode.remove();
          for (const e of s.querySelectorAll(
            'g[letter-spacing], :scope > circle, :scope > ellipse, circle[r="8.5"]',
          ))
            e.remove();
          for (const e of s.querySelectorAll('rect[fill="#95ffe2"]')) {
            e.setAttribute('fill', '#299e99');
            e.setAttribute('opacity', '.18');
          }
          for (const e of s.querySelectorAll('circle[r="13.2"]')) {
            e.setAttribute('r', 15);
            if (e.getAttribute('fill') !== '#fff') e.setAttribute('fill', '#acebe3');
            e.nextElementSibling.setAttribute('font-size', 19);
          }
          const drawPath = ({ shots, position = pos }, index) => {
            const i = shotAt(shots, t),
              [start, who, a, k, , arc] = shots[i],
              next = shots[i + 1];
            const ring = (x, y) => {
              ink('ellipse', { cx: x, cy: y, rx: 16, ry: 8, fill: 'white', stroke: navy, 'stroke-width': 3 });
              ink('circle', { cx: x, cy: y, r: 3, fill: navy });
            };
            // For the initial print panel show the balls at rest, before either feed.
            if ((d.ballTracks || d.metrics || d.guide) && t < start) {
              const p = position(shots, i, t);
              ink('circle', {
                cx: p.x,
                cy: p.y - p.h,
                r: 10,
                stroke: navy,
                'stroke-width': 3,
                fill: '#f0ff47',
              });
            } else if (who && next) {
              const b = next[2],
                x = a[0],
                y = a[1] - a[2],
                stop = d.guide && !next[1] && k && position(shots,i,start+(next[0]-start)*k),
                u = stop ? stop.x : b[0],
                v = stop ? stop.y : b[1] - b[2];
              const land = k && position(shots, i, start + (next[0] - start) * k);
              const bend = x > 220 ? x + 90 : x - 90;
              const via = !stop && land && k !== 1 ? 'L' + land.x + ' ' + land.y : '';
              const path =
                'M' +
                x +
                ' ' +
                y +
                (arc > 80 ? 'Q' + bend + ' 75 ' + land.x + ' ' + land.y : via) +
                'L' +
                u +
                ' ' +
                v;
              for (const [w, color] of [
                [9, '#fff'],
                [4.4, navy],
              ])
                ink('path', {
                  d: path,
                  stroke: color,
                  'stroke-width': w,
                  fill: 'none',
                  ...(index && color === navy ? { 'stroke-dasharray': '11 6' } : {}),
                });
              // A short service-box lane can put the receiving racket right on
              // the bounce ring in projection. Point along the incoming segment.
              const lane = d.ballTracks && land;
              const tipX = lane ? x + (land.x - x) * 0.4 : u;
              const tipY = lane ? y + (land.y - y) * 0.4 : v;
              const angle =
                (Math.atan2(tipY - (!lane && via ? land.y : y), tipX - (!lane && via ? land.x : x)) * 180) /
                Math.PI;
              ink('path', {
                d: 'M0 0L-24 -10L-18 0L-24 10Z',
                transform: `translate(${tipX} ${tipY}) rotate(${angle})`,
                fill: navy,
              });
              ink('circle', { cx: x, cy: y, r: 10, stroke: navy, 'stroke-width': 2, fill: '#f0ff47' });
              if (k) {
                ring(land.x, land.y);
              }
              if (!d.guide && !next[1] && k !== 1) ring(u, v);
            } else if (!who && t - start < 1) ring(a[0], a[1]);
          };
          if (d.wall) {
            for(const e of s.querySelectorAll('[data-wall] > rect,[data-wall] > path')) {
              if(!e.getAttribute('fill')?.startsWith('url'))e.setAttribute('fill','white');
              e.setAttribute('stroke',navy);
            }
          }
          if (d.local) {
            const i=shotAt(d.shots,t), [start,who]=d.shots[i];
            if(who || t-start < (d.hold?.(start) ?? 0)){
              const {x,y,h}=d.position(d.shots,i,t);
              if(who && t>0)ink('path',{d:'M'+x+' '+(y-h)+'v-42l-7 11m7 -11l7 11',stroke:navy,'stroke-width':3,fill:'none'});
              ink('circle',{cx:x,cy:y-h,r:9,stroke:navy,'stroke-width':2,fill:'#f0ff47'});
            }
          } else if (!d.ballFree) (d.ballTracks || [d]).forEach(drawPath);
          if (d.metrics || d.guide) for (const e of s.querySelectorAll('text[fill="#fff"], text[fill="#f0ff47"]')) e.setAttribute('fill',navy);
          document.body.replaceChildren(s);
        };
        return d.panels && { panels: d.panels, summary: d.summary, qr: !!d.metrics || !!d.guide, ballFree: d.ballFree, note: d.note, printKey: d.printKey };
      }, id);
      if (metadata) {
        const frame = await sharp(await page.screenshot())
          .webp({ quality: 90 })
          .toBuffer();
        fs.writeFileSync('assets/drills/' + id + '-preview.webp', frame);
        fs.writeFileSync(dir + '/' + id + '.json', JSON.stringify({ ...metadata, activity: byId.get(id) }));
        for (const [i, [at]] of metadata.panels.entries()) {
          await page.evaluate((t) => window.panel(t), at);
          const data = await sharp(await page.screenshot())
            .png({ palette: true, colours: 256 })
            .toBuffer();
          fs.writeFileSync(dir + '/' + id + '-' + i + '.png', data);
          if (!i) fs.writeFileSync('assets/practice-plans/' + id + '-opening.png', data);
        }
        console.log(id, frame.length);
      } else if (process.argv.includes(id)) {
        fs.writeFileSync(
          'assets/drills/' + id + '-preview.webp',
          await sharp(await page.screenshot())
            .webp({ quality: 90 })
            .toBuffer(),
        );
      }
      await page.close();
    }
  } finally {
    server.close();
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
