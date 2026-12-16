import { illustrations, openingPath } from './illustrations.mjs?v=lanes1';
import { getClubLogo } from '../tools/club-logo.mjs';
import { brand } from '../tools/brand.mjs?v=ux2';
import { byId } from './catalogue.mjs?v=advanced1';
import { activityLabel, total } from './core.mjs?v=advanced1';
import { court, escape as e } from './render.mjs?v=ux2';

// The first approved coaching panel of each handout. Never load the animation player to print.
const qr = new Image();
qr.src = brand.qr;
const images = new Map();
const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = new URL('./browser-plan.css', import.meta.url).href;
let layoutReady = false;
const styled = new Promise((resolve) => {
  style.onload = () => {
    layoutReady = true;
    resolve();
  };
  style.onerror = resolve;
});
document.head.append(style);

// beforeprint is synchronous, including Ctrl+P. Use the catalogue court if the panel
// is unavailable or still downloading, and the original report if CSS isn't ready.
export function warm(session) {
  for (const { id } of session.blocks) {
    if (!illustrations.has(id) || images.has(id)) continue;
    const image = new Image();
    image.src = openingPath(id);
    images.set(id, image);
  }
}

export async function readyForPrint(session) {
  warm(session);
  const pending = session.blocks.map(({ id }) => images.get(id)).filter(Boolean);
  await Promise.all([styled, qr.decode().catch(() => {}), ...pending.map((image) => image.decode().catch(() => {}))]);
}

function diagram(a) {
  const panel = images.get(a.id);
  if (!panel?.naturalWidth) return court(a);
  return `<figure class="court-figure"><img src="${panel.src}" alt="${illustrations.get(a.id)}">
    <figcaption>Arrow = ball path · Ring = bounce</figcaption></figure>`;
}

function note(label, text) {
  return `<div><h3>${label}</h3><p>${e(text)}</p></div>`;
}

export function browserReport(session) {
  if (!layoutReady) return '';
  const { settings: s, blocks } = session;
  const logo = getClubLogo();
  const players = s.players === 1 ? '1 player' : `${s.players} players`;
  const planned = total(session);
  const pages = blocks.map(({ id, minutes }, i) => {
    const a = byId.get(id);
    const last = i === blocks.length - 1;
    return `<section class="report-activity">
      <header class="plan-mast">
        <strong>Court<span>Umpire</span></strong>
        ${logo ? `<img src="${e(logo.src)}" alt="Club logo">` : ''}
        <b>Practice plan &nbsp; / &nbsp; ${players} &nbsp; / &nbsp; ${planned} min planned</b>
      </header>
      <div class="plan-summary${i === 0 ? ' report-metadata' : ''}">
        ${activityLabel(blocks.length)} · ${s.duration} min target · ${e(s.level)} · Focus: ${e(s.focus || 'Varied practice')} · Goal: ${e(s.goal)}
      </div>
      <div class="plan-heading">
        <h2><span>${String(i + 1).padStart(2, '0')}</span> ${e(a.title)}</h2>
        <div><strong>${minutes} min</strong><small>In this plan</small></div>
      </div>
      <div class="plan-overview">
        ${diagram(a)}
        <div>
          ${note('Purpose', a.objective)}
          ${note('Setup', a.setup)}
          <p class="plan-focus">${a.facilities.includes('wall') ? 'Permitted practice wall · ' : ''}${a.focus.map(e).join(' · ')}</p>
          <p class="plan-reference">Standalone suggestion: ${a.suggested} min</p>
        </div>
      </div>
      <div class="plan-steps"><h3>How to play</h3>
        <ol>${a.instructions.map((step) => `<li>${e(step)}</li>`).join('')}</ol>
      </div>
      <div class="plan-pair">${note('Scoring or success', a.scoring)}${note('Rotation &amp; roles', a.rotation)}</div>
      <div class="plan-pair">${note('Make it easier', a.easier)}${note('Add a challenge', a.harder)}</div>
      <div class="plan-pair plan-care">${note('Mixed levels', a.mixed)}${a.safety ? note('Safety &amp; spacing', a.safety) : ''}</div>
      <div class="plan-end">
        <div>${
          last
            ? '<b>End of practice</b> The listed scoring systems are optional practice rules.'
            : '<b>1 min transition</b> Retrieve, pause and change roles. Included in the total.'
        }</div>
        <div class="plan-folio"><a href="${brand.url}" style="display:flex"><img src="${brand.qr}" alt="QR code for ${brand.url}"></a><a href="${brand.url}" style="color:inherit;text-decoration:none">courtumpire.com</a> <b>Page ${i + 1} of ${blocks.length}</b></div>
      </div>
    </section>`;
  });
  return `<div id="print-report" class="browser-plan">${pages.join('')}</div>`;
}
