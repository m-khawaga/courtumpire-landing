import { brand } from '../tools/brand.mjs?v=ux2';
import { byId } from './catalogue.mjs?v=advanced1';
import { activityLabel, total } from './core.mjs?v=advanced1';
import { illustrations, openingPath } from './illustrations.mjs?v=lanes1';

const navy = '#112952',
  teal = '#00766e',
  rule = '#afc5d6';
const line = (color = rule, width = 0.65) => ({
  canvas: [{ type: 'line', x1: 0, x2: 521, y1: 0, y2: 0, lineWidth: width, lineColor: color }],
});
const heading = (text, fontSize = 11) => ({ text, fontSize, bold: true, margin: [0, 0, 0, 3] });
// The bundled Roboto subset has no U+2192 glyph. Preserve the sequence on paper.
const printable = (value) => value.replaceAll('→', '->');
function printCourt(source) {
  const svg = source.cloneNode(true);
  svg.setAttribute('width', '612');
  svg.setAttribute('height', '680');
  for (const path of svg.querySelectorAll('path[stroke="#dfff00"]')) path.setAttribute('stroke', navy);
  for (const path of svg.querySelectorAll('marker path[fill="#dfff00"]')) path.setAttribute('fill', navy);
  for (const box of svg.querySelectorAll('rect[stroke-dasharray]')) {
    box.setAttribute('fill', teal);
    box.setAttribute('stroke', teal);
  }
  return svg;
}
const note = (title, body) => ({ stack: [heading(title), { text: printable(body) }] });

// Native save still receives a version 1 PDF. This module only builds the practice
// document definition, using the catalogue and the same session as the fallback.
export async function practiceDefinition(session, report, imageData) {
  const { blocks, settings: s } = session;
  const images = {};
  const png = async (element) => 'data:image/png;base64,' + (await imageData(element));
  images.qr = brand.qr;
  const club = report.querySelector('.report-club-logo');
  if (club) images.club = await png(club);
  const diagrams = report.querySelectorAll('.report-overview svg');
  const content = [];
  for (const [i, { id, minutes }] of blocks.entries()) {
    const a = byId.get(id);
    const illustrated = illustrations.has(id);
    if (!images[id]) {
      if (illustrated) {
        const panel = new Image();
        panel.src = openingPath(id);
        images[id] = await png(panel);
      } else images[id] = await png(printCourt(diagrams[i]));
    }
    const length = [...a.instructions, a.rotation, a.setup, a.scoring, a.mixed, a.safety].join('').length;
    const compact = length > 1250;
    const gap = compact ? 7 : 12;
    const separator = () => ({ ...line(), margin: [0, gap, 0, gap] });
    const pair = (left, right, first = '*') => ({ columns: [{ width: first, ...left }, right], columnGap: 20 });
    content.push({
      ...(i ? { pageBreak: 'before' } : {}),
      stack: [
        {
          columns: [
            {
              text: [{ text: String(i + 1).padStart(2, '0') + '  ', color: teal }, a.title],
              bold: true,
              fontSize: 18,
            },
            {
              width: 86,
              alignment: 'right',
              stack: [
                { text: minutes + ' min', bold: true, color: teal, fontSize: 18 },
                { text: 'IN THIS PLAN', bold: true, fontSize: 8 },
              ],
            },
          ],
          margin: [0, 0, 0, gap],
        },
        {
          columns: [
            {
              width: 181,
              stack: [
                { image: id, fit: [166, compact ? 131 : 153], alignment: 'center' },
                {
                  text: illustrated
                    ? 'Arrow = ball path · Ring = bounce'
                    : 'Letter = player · T = target\nSolid arrow = ball · Dashed = movement',
                  alignment: 'center',
                  fontSize: 8,
                  margin: [0, 4, 0, 0],
                },
              ],
            },
            {
              stack: [
                note('Purpose', a.objective),
                { ...note('Setup', a.setup), margin: [0, 9, 0, 0] },
                {
                  text:
                    (a.facilities.includes('wall') ? 'Permitted practice wall · ' : '') + a.focus.join(' · '),
                  color: teal,
                  bold: true,
                  fontSize: 9.5,
                  margin: [0, 9, 0, 5],
                },
                { text: 'Standalone suggestion: ' + a.suggested + ' min', fontSize: 9 },
              ],
              margin: [0, 6, 0, 0],
            },
          ],
          columnGap: 18,
        },
        separator(),
        heading('How to play', 13),
        ...a.instructions.map((text, j) => ({
          columns: [{ width: 18, text: j + 1 + '.', color: teal, bold: true }, { text: printable(text) }],
          margin: [0, compact ? 2 : 4, 0, 0],
        })),
        separator(),
        pair(note('Scoring or success', a.scoring), note('Rotation & roles', a.rotation)),
        separator(),
        pair(note('Make it easier', a.easier), note('Add a challenge', a.harder)),
        separator(),
        pair(note('Mixed levels', a.mixed), a.safety ? note('Safety & spacing', a.safety) : { text: '' }, 195),
      ],
    });
  }
  return {
    info: { title: 'Practice Plan', author: 'CourtUmpire' },
    images,
    content,
    pageSize: 'A4',
    pageMargins: [37, 95, 37, 80],
    defaultStyle: { font: 'Roboto', fontSize: 10.5, color: navy, lineHeight: 1.04 },
    header: () => ({
      margin: [37, 26, 37, 0],
      stack: [
        {
          columns: [
            { width: 132, text: ['Court', { text: 'Umpire', color: teal }], fontSize: 19, bold: true },
            ...(club ? [{ width: 78, image: 'club', fit: [72, 24] }] : []),
            {
              text: `PRACTICE PLAN   /   ${s.players} PLAYER${s.players === 1 ? '' : 'S'}   /   ${total(session)} MIN PLANNED`,
              color: teal,
              alignment: 'right',
              fontSize: 9,
              bold: true,
              margin: [0, 7, 0, 0],
            },
          ],
        },
        { ...line(teal, 1.5), margin: [0, 6, 0, 9] },
        {
          text: `${activityLabel(blocks.length)} · ${s.duration} min target · ${s.level} · Focus: ${s.focus || 'Varied practice'} · Goal: ${s.goal}`,
          fontSize: 9,
        },
      ],
    }),
    footer: (page, count) => ({
      margin: [37, 4, 37, 0],
      fontSize: 9,
      stack: [
        line(teal, 1.4),
        {
          text:
            page === count
              ? [
                  { text: 'End of practice   ', bold: true, color: teal },
                  'The listed scoring systems are optional practice rules.',
                ]
              : [
                  { text: '1 min transition   ', bold: true, color: teal },
                  'Retrieve, pause and change roles. Included in the total.',
                ],
          margin: [0, 6, 0, 5],
        },
        {
          columns: [
            { image: 'qr', width: 32, link: brand.url },
            { text: 'courtumpire.com', link: brand.url, margin: [6, 10, 0, 0] },
            {
              text: `Page ${page} of ${count}`,
              bold: true,
              color: teal,
              alignment: 'right',
              margin: [0, 10, 0, 0],
            },
          ],
        },
      ],
    }),
  };
}
