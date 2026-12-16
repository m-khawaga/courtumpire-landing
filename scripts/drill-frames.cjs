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
          s.querySelector('circle[r="8.5"]').parentNode.parentNode.remove();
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
          const i = shotAt(d.shots, t),
            [start, who, a, k, , arc] = d.shots[i],
            next = d.shots[i + 1];
          const ring = (x, y) => {
            ink('ellipse', { cx: x, cy: y, rx: 16, ry: 8, fill: 'white', stroke: navy, 'stroke-width': 3 });
            ink('circle', { cx: x, cy: y, r: 3, fill: navy });
          };
          if (who && next) {
            const b = next[2],
              x = a[0],
              y = a[1] - a[2],
              u = b[0],
              v = b[1] - b[2];
            const land = k && pos(d.shots, i, start + (next[0] - start) * k);
            const bend = x > 220 ? x + 90 : x - 90;
            const via = land && k !== 1 ? 'L' + land.x + ' ' + land.y : '';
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
              ink('path', { d: path, stroke: color, 'stroke-width': w, fill: 'none' });
            const angle = (Math.atan2(v - (via ? land.y : y), u - (via ? land.x : x)) * 180) / Math.PI;
            ink('path', {
              d: 'M0 0L-24 -10L-18 0L-24 10Z',
              transform: `translate(${u} ${v}) rotate(${angle})`,
              fill: navy,
            });
            ink('circle', { cx: x, cy: y, r: 10, stroke: navy, 'stroke-width': 2, fill: '#f0ff47' });
            if (k) {
              ring(land.x, land.y);
            }
            if (!next[1] && k !== 1) ring(u, v);
          } else if (!who && t - start < 1) ring(a[0], a[1]);
          document.body.replaceChildren(s);
        };
        return d.panels && { panels: d.panels, summary: d.summary, note: d.note };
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
