import {practiceHead,initialChoices,initialFields} from './practice-start.mjs';
import { loadDrill } from '../practice/drill-loader.mjs';
import { illustrations, preview, correctedGuides } from '../practice/illustrations.mjs';
import {picker} from '../practice/practice-home.mjs';
import {plans, sessionFor, readyPlans} from './practice-plans.mjs';
import { buildWeekly, homeTeaser } from '../weekly-core/build.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { activities } from '../practice/catalogue.mjs';
import { card, court, editorial, video, escape } from '../practice/render.mjs';
import { navigation, playerPages, playUrl } from '../practice/site-config.mjs';
import { defaults, activityCounts, goals, levels, focuses } from '../practice/core.mjs';
import { buildToolPages } from '../tools/pages.mjs';
import { routeDefinitions, routeByPath, publicPaths, canonicalPaths, canonicalUrl, ancestors } from '../practice/routes.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const write = (name, value) => { fs.mkdirSync(path.dirname(path.join(root,name)),{ recursive:true }); fs.writeFileSync(path.join(root,name),value.replace(/[ \t]+$/gm,'')); };
// Use compact posters only on the long discovery list. The first two cards can
// paint above the fold, so let the preload scanner discover their images.
function libraryCard(activity, index) {
  const html = card(activity);
  if (!illustrations.has(activity.id)) return html;
  const poster = html.replace('/assets/drills/', '/assets/drills/posters/');
  return index < 2 ? poster.replace('loading="lazy"', 'fetchpriority="high"') : poster.replace('loading="lazy"', 'loading="lazy" decoding="async"');
}
function navFor(section='',route='/') {
  return `<nav aria-label="Main navigation">${navigation.map(n => n.children ? `<details name="primary-navigation" class="nav-group ${section===n.section?'active':''}"><summary aria-expanded="false" aria-controls="menu-${n.section}"><span class="nav-indicator" aria-hidden="true">▸</span><span>${escape(n.label)}</span></summary><div class="nav-submenu" id="menu-${n.section}">${n.children.map(child=>`<a href="${child.href}" ${child.href===route?'aria-current="page" class="active"':''}>${escape(child.label)}</a>`).join('')}</div></details>` : `<a ${n.app ? 'class="button small-button" data-play-placement="header" target="_blank" rel="noopener noreferrer"' : ''} href="${n.href}">${escape(n.label)}</a>`).join('')}</nav>`;
}
function footerMarkup(){return `<footer class="site-footer"><div class="container footer-columns"><div><strong>Court<span class="accent-text">Umpire</span></strong><p>Practice, play and every point counted.</p></div>${navigation.filter(n=>n.children).map(n=>`<div><h2>${escape(n.label)}</h2><ul>${n.children.map(c=>`<li><a href="${c.href}">${escape(c.label)}</a></li>`).join('')}</ul></div>`).join('')}</div><div class="container footer-bottom"><div class="footer-links"><a href="/site-map/">Site map</a><a href="/privacy.html">Privacy Policy</a><a href="/impressum.html">Impressum / Legal Notice</a><a href="/contact.html">Contact</a><button type="button" class="analytics-settings" data-analytics-settings hidden>Analytics settings</button></div></div></footer>`;}
const options = (values, any = '', selected) => (any ? `<option value="">${any}</option>` : '') + values.map(v => `<option${v===selected?" selected":""}>${escape(v)}</option>`).join('');
function playerCards(level=3) { return `<div class="player-grid">${playerPages.map(p => `<a class="player-card" href="/tennis-drills/${p.slug}/"><span class="player-number" aria-hidden="true">0${p.count}</span><h${level}>${p.title}</h${level}><p>${p.subtitle}</p></a>`).join('')}</div>`; }
for (const name of ['index.html','contact.html','privacy.html','impressum.html']) {
  let html = read(name).replace(/<nav aria-label="Main navigation">[\s\S]*?<\/nav>/,navFor());
  if (!html.includes('practice/practice.css')) html = html.replace('</head>','  <link rel="stylesheet" href="/practice/practice.css"><link rel="stylesheet" href="/tools/tools.css">\n  <script type="module" src="/practice/site.mjs"></script>\n</head>');
  if(!html.includes('href="/site-map/"')) html=html.replace('<div class="footer-links">','<div class="footer-links"><a href="/site-map/">Site map</a>');
  if (name === 'index.html') {
    const section = id => html.match(new RegExp(`<section class="[^"]*" id="${id}">[\\s\\S]*?<\\/section>`))?.[0];
    const features=section('features'), screenshots=section('screenshots'), appFeatures=section('app-features'), download=section('testing');
    const faq=html.match(/<section class="section faq-section"[\s\S]*?<\/section>/)?.[0];
    if(!features || !screenshots || !appFeatures || !download || !faq) throw new Error('Existing app sections missing');
    const home=`<main id="main-content" tabindex="-1"><section class="hero home-intro"><div class="container"><p class="eyebrow">More play. Better practice. Every point counted.</p><h1>Tennis practice tools and an <span>Android scoring app.</span></h1><p class="lead">Plan a session or find illustrated drills for 1–4 players on the website. Use the CourtUmpire Android app to keep score during a match.</p><div class="button-row"><a class="button secondary" href="/practice-planner/">Plan a practice</a><a class="text-link" href="/tennis-drills/">Find a drill →</a><a class="text-link" href="#features">Score with the Android app →</a></div></div></section>${homeTeaser()}<section class="section" id="practice-resources"><div class="container"><p class="eyebrow">Practice · for one court and your kind of group</p><h2>Who’s on court today?</h2><p class="lead">Choose your group size for suitable games, useful rotations and complete illustrated instructions.</p>${playerCards()}<p class="section-followup"><a class="text-link" href="/practice/">Explore Practice →</a></p></div></section><div class="home-app" id="the-app">${features}${screenshots}${appFeatures}${faq}${download}</div><section class="section compact-resources"><div class="container"><p class="eyebrow">Before you head out</p><h2>A few useful resources.</h2><ul><li><a href="/clubs-coaches/session-checklist/">Prepare your session checklist</a></li><li><a href="/practice-planner/#session-area">Print an illustrated plan from your saved session</a></li><li><a href="/contact.html">Get in touch with CourtUmpire</a></li></ul></div></section></main>`;
    html=html.replace(/<main id="main-content"[\s\S]*?<\/main>/,home);
    const title=routeByPath.get('/').title, desc='Free illustrated tennis practice for 1–4 players, plus CourtUmpire match scoring for Android and connected Wear OS.';
    html=html.replace(/<title>[\s\S]*?<\/title>/,`<title>${title}</title>`).replace(/(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*/,`$1${desc}`).replace(/(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*/g,`$1${title}`);
    html=html.replace(/(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*/g,`$1${desc}`);
  }
  html=html.replace(/<footer class="site-footer">[\s\S]*?<\/footer>/,footerMarkup());
  if(!html.includes('/tools/tools.css')) html=html.replace('</head>','<link rel="stylesheet" href="/tools/tools.css"></head>');
  if(!html.includes('/weekly/weekly.css'))html=html.replace('</head>','<link rel="stylesheet" href="/weekly/weekly.css"></head>');
  write(name,html.replaceAll('href="index.html"','href="/"').replace(/[ \t]+$/gm,''));
}
const original = read('index.html');
const header = original.match(/<header class="site-header">[\s\S]*?<\/header>/)[0];
const footer = footerMarkup();
const routes = [];
// One invitation per useful workflow. Screenshots load only after public presentation is confirmed.
const invitations = {
  activity: ['drill_end','Ready to play a match?', 'Let CourtUmpire announce the score, track the server and remind you when to change ends during a singles match.'],
  practice: ['practice_hub','Ready to play a match?', 'Keep score from your Android phone or Wear OS watch. Hear the score and see who serves next in singles.'],
  planner: ['practice_plan','Practice complete? Take it to the match.', 'Keep score in singles from your Android phone or Wear OS watch. Hear the score announced and revisit your match history.'],
  'score-sheet': ['score_sheet','Spend less time keeping score.', 'Keep your paper record, or score a singles match on Android and hear each score announced.'],
  helper: ['tiebreak_tool','Who serves next?', 'CourtUmpire tracks the server in a singles tiebreak and reminds you when to change ends.'],
  result: ['result_card','Review your next match.', 'Keep score during singles, hear the score announced and review your performance afterwards.'],
  rotation: ['rotation_tool','Courts assigned? Time to play.', 'When you play singles, CourtUmpire tracks the server and announces the score from your Android phone.'],
  scoreboard: ['scoreboard_tool','Spend less time keeping score.', 'Hear the score during your singles match and review your match history on Android.']
};
function matchInvite(kind) {
  const invite = invitations[kind];
  if (!invite) return '';
  const [placement,title,copy] = invite;
  const watch = kind==='planner'||kind==='practice';
  const picture=watch?'watch-scoring-latest':'07-landscape-scoreboard';
  return `<aside class="match-invite" hidden>
    <div><h2>${escape(title)}</h2><p>${escape(copy)}</p>
    <a class="button" href="${playUrl}" data-play-placement="${placement}" target="_blank" rel="noopener noreferrer">Get CourtUmpire on Google Play</a></div>
    <template><img src="/assets/screenshots/display/${picture}.webp" width="${watch?454:640}" height="${watch?454:295}" alt="${watch?'CourtUmpire match point on a Wear OS watch':'CourtUmpire live singles scoreboard on Android'}" loading="lazy"></template>
  </aside>`;
}
function planLinks(count) {
  if (count !== 2 && count !== 4) return '';
  const format = count === 2 ? 'singles' : 'doubles';
  return [60, 90].map(minutes =>
    `<a class="practice-shortcut plan-jump" href="/practice-planner/#${format}-${minutes}">${minutes}-minute ${format} plan</a>`
  ).join('');
}

function fourPlayerChoices() {
  const choices = [
    ['team-consistency', 'Build a rally together', 'Aim for eight returns with all four players touching the ball.'],
    ['doubles-serve-return', 'Practise the first two shots', 'Alternate deuce and ad serves for four points before changing server.'],
    ['doubles-partner-rotation', 'Try every partnership', 'Change partners after each six-point round.']
  ];
  return `<h2>Which practice game fits your group?</h2><ul class="practice-choices">${choices.map(([id, aim, tip]) => {
    const a = activities.find(item => item.id === id);
    return `<li><strong>${aim}</strong> · <a class="text-link" href="/tennis-drills/${a.slug}/">${escape(a.title)}</a> (${a.level}, ${a.suggested} min). ${tip}</li>`;
  }).join('')}</ul>`;
}

const drillIntroductions = {
  'crosscourt-rally': {
    description: 'Watch a crosscourt tennis drill for two players. Count five returns, alternate feeds and switch diagonals. Download the illustrated drill sheet.',
    lead: 'Work together to keep a diagonal rally going. B’s first return counts as shot one. Keep playing past five if you can.'
  },
  'doubles-serve-return': {
    description: 'Watch a doubles drill for four players. Practise serves and returns, alternate sides and rotate the server after four points. Includes a printable guide.',
    lead: 'A and B play C and D. A serves to C on deuce, then to D on ad. After the return, play the point freely. The volley exchange is one example.'
  }
};
function drillDescription(a) {
  const players = a.players.join(' or ') + (a.players.length === 1 && a.players[0] === 1 ? ' player' : ' players');
  return drillIntroductions[a.id]?.description ?? `${a.description} Illustrated instructions for ${players}, with scoring, rotations and variations.`;
}

function page(route, title, description, body, kind) {
  if(kind==='planner')body+=`<section class="tool-explanation">
<h2>How this tennis practice planner works</h2>
<p>Choose 1–4 players for one court, 15–180 minutes and 3–8 activities. Your level, goal and focus guide the selection. The session time includes a one-minute transition between activities. If the drills and transitions need more time, the planner suggests a feasible option.</p>
<h3>Sample 30-minute practice for two players</h3>
<p>Beginner level. Bring two rackets and tennis balls to one court with clear space around the lines. The court lines mark the targets.</p>
<ol>
<li><strong>0–6 min:</strong> <a href="/tennis-drills/crosscourt-rally/">Crosscourt rally challenge</a>. Start with gentle diagonal rallies and count how many shots you can keep in play together.</li>
<li><strong>6–7 min:</strong> Pick up balls and move to the service lines.</li>
<li><strong>7–18 min:</strong> <a href="/tennis-drills/cooperative-volley/">Cooperative volley rally</a>. Keep the volleys soft and within reach.</li>
<li><strong>18–19 min:</strong> Pick up balls and move back to the baselines.</li>
<li><strong>19–30 min:</strong> <a href="/tennis-drills/down-the-line-target/">Down-the-line target challenge</a>. Build a straight rally before aiming deep.</li>
</ol>
<p>Add the drills from their activity pages to assemble this example, or generate a plan above. Adjust the minutes and order in your session, then choose <strong>Print / Save PDF</strong> (or <strong>Save PDF</strong> in the app) for the illustrated instructions. This sample has yet to be tested on court.</p>
<p>This planner builds a practice for a group sharing one court. The <a href="/clubs-coaches/rotation-planner/">social tennis rotation planner</a> assigns players to courts, rounds and rest slots.</p>
</section>`;
  if (kind==='planner') body=body.replace('<section class="tool-explanation">',matchInvite(kind)+'<section class="tool-explanation">');
  else if(kind==='activity') body=body.replace('<section class="related">',matchInvite(kind)+'<section class="related">');
  else body += matchInvite(['players','library'].includes(kind)?'practice':kind);
  routes.push(route);
  const definition=routeByPath.get(route);
  if(!definition) throw new Error('Register route before generating: '+route);
  title=definition.title || title;
  const canon = canonicalUrl(route);
  // A form without an action inherits the complete current URL. Keep local tool
  // destinations public and query-free, including automatic form metadata.
  body = body.replace(/<form\b[^>]*>/g, tag => /\saction\s*=/i.test(tag) ? tag : tag.replace(/>$/, ` action="${route}">`));
  const canonicalTag=definition.noindex?'<meta name="robots" content="noindex, follow">':`<link rel="canonical" href="${canon}">`;
  const trail=ancestors(route);
  const breadcrumbData=definition.noindex||definition.sitemap===false?'':`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:trail.map((r,i)=>({'@type':'ListItem',position:i+1,name:r.label,item:canonicalUrl(r.path)}))}).replaceAll('<','\\u003c')}</script>`;
  const breadcrumbs=ancestors(route).map((r,i,list)=>i===list.length-1?`<span aria-current="page">${escape(r.label)}</span>`:`<a href="${r.path}">${escape(r.label)}</a><span aria-hidden="true">/</span>`).join('');
  const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${escape(title)} | CourtUmpire</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${canon}"><meta property="og:type" content="website"><meta property="og:site_name" content="CourtUmpire"><meta property="og:title" content="${escape(title)} | CourtUmpire"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${canon}"><meta property="og:image" content="https://courtumpire.com/assets/social-card.jpg"><meta property="og:image:alt" content="CourtUmpire tennis app icon"><meta name="twitter:card" content="summary"><meta name="twitter:title" content="${escape(title)} | CourtUmpire"><meta name="twitter:description" content="${escape(description)}"><meta name="twitter:image" content="https://courtumpire.com/assets/social-card.jpg"><meta name="twitter:image:alt" content="CourtUmpire tennis app icon"><meta name="referrer" content="strict-origin-when-cross-origin"><link rel="icon" href="/assets/favicon-32.png"><link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/weekly/weekly.css"><link rel="stylesheet" href="/practice/practice.css"><link rel="stylesheet" href="/tools/tools.css"><script src="/analytics.js" defer></script><script type="module" src="/practice/site.mjs"></script></head>
<body data-page="${kind}" data-section="${definition.section}"><a class="skip-link" href="#main-content">Skip to content</a>${header.replace(/<nav aria-label="Main navigation">[\s\S]*?<\/nav>/,navFor(definition.section,route)).replaceAll('href="index.html"','href="/index.html"').replaceAll('src="assets/','src="/assets/')}
<main id="main-content" class="container ${kind==='weekly'?'weekly-page':'practice-page'}" tabindex="-1"><div class="breadcrumbs" aria-label="Breadcrumb">${breadcrumbs}</div>${body}<noscript><p class="notice">Instructions and navigation remain available without JavaScript. Enable JavaScript to use interactive tools and save changes in this browser.</p></noscript></main>${footer}</body></html>`;
  // Keep the new poster, layout and player together for returning visitors.
  // Update the complete preview import chain together, including pages with only schematic cards.
  const hasPreviews = body.includes('<cu-rally');
  let output = html;
  if (['practice','planner','library','activity','players','helper','scoreboard','result','quiz','rotation','checklist','kit','rules','score-sheet'].includes(kind) || hasPreviews || body.includes('class="activity-card"') || body.includes('class="drill-still"')) {
    output = output.replace('/practice/practice.css"', '/practice/practice.css?v=ux2"')
      .replace('/practice/site.mjs"', '/practice/site.mjs?v=ux2"');
  }
  if (['practice','planner','library','activity','players'].includes(kind)) {
    output = output.replace('<title>', practiceHead(kind)+'<title>')
      .replace('/practice/site.mjs?v=ux2', '/practice/site.mjs?v=ux521');
  }
  if (['practice','planner','library'].includes(kind)) {
    // Home and the library use only the embedded rules from weekly.css. Request them directly
    // and preload the shared practice entry without raising its priority.
    if (kind === 'practice' || kind === 'library') output = output.replace('/weekly/weekly.css','/weekly/embedded.css');
    output = output.replace('</head>', '<link rel="modulepreload" fetchpriority="low" href="/practice/app.mjs?v=ux521"></head>');
    if (kind === 'planner') output = output.replace('</head>', '<link rel="modulepreload" fetchpriority="low" href="/practice/practice-home.mjs?v=ux521"></head>');
    if (kind === 'library') output = output.replace('</head>', `<style media="screen">
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}*,*::before,*::after{animation:none!important;transition:none!important}}
#library-filters[data-pending-fields] ~ :is(.filter-bottom,#results) {display:none}
#library-filters[data-pending-fields] ~ #library-notice {display:block;margin-bottom:100vh}
#library-filters[data-pending-fields] ~ #library-notice::before {content:"Finding matching drills…"}
</style></head>`);
    if (kind !== 'library') output = output.replace('</head>', '<link rel="stylesheet" href="/practice/practice-home.css?v=ux521"></head>');
  }
  if (['library','players','activity','planner'].includes(kind)) {
    output = output.replace('</head>', '<link rel="stylesheet" href="/practice/discovery.css?v=a14" media="screen"></head>');
  }
  if (hasPreviews) {
    const control = '<button class="preview-toggle" type="button" hidden>Pause autoplay</button>';
    const slot = kind === 'planner' ? '<!-- preview preference -->' : '<div class="activity-grid"';
    output = kind === 'library'
      ? output.replace('<!-- preview preference -->', control)
      : output.replace(slot, control+slot);
    output = output.replace('</head>', '<script type="module" src="/practice/inline-drills.mjs?v=b11"></script></head>');
  }
  write(route.endsWith('/')?route.slice(1)+'index.html':route.slice(1),output.replace(`<link rel="canonical" href="${canon}">`,canonicalTag).replace('</head>',breadcrumbData+(body.includes('data-drill=')?'<link rel="stylesheet" href="/practice/drill.css?v=session1">':'')+'</head>'));
}
function practiceNav(planner = false) {
  const base = planner ? '' : '/practice-planner/';
  return `<nav class="practice-nav practice-shortcut" aria-label="Practice options">
    <a href="${base}#ready-made-plans">Quick Practice</a>
    <a href="/tennis-drills/"${planner?'':' aria-current="location"'}>Browse Drills</a>
    <a href="${base}#build-your-own">Build a Practice</a>
  </nav>`;
}
const intro = (eyebrow,title,description,heading='h1') => `<div class="practice-intro"><p class="eyebrow">${eyebrow}</p><${heading}>${title}</${heading}><p class="lead">${description}</p></div>`;
const taskCard=(number,title,copy,href,label)=>`<article class="task-card"><p class="eyebrow">${number}</p><h2>${title}</h2><p>${copy}</p><div class="card-actions"><a class="button" href="${href}">${label}</a></div></article>`;
function mapChildren(parent) {
  const children=routeDefinitions.filter(r=>r.parent===parent && r.htmlMap!==false && r.sitemap!==false);
  return children.length?`<ul>${children.map(r=>`<li><a href="${r.path}">${escape(r.label)}</a>${mapChildren(r.path)}</li>`).join('')}</ul>`:'';
}
page('/site-map/','Site map','Find your way around CourtUmpire: the app, practice planner, illustrated drills, player collections, scoring tools, club resources and support.',
  intro('Find your way','CourtUmpire site map','Browse the pages and resources available today. Practice and browser scoring tools are free to use. Explore the Android app, club resources and support pages too.')+
  `<div class="html-site-map"><section><h2><a href="/">Home</a></h2><ul><li><a href="${navigation[0].href}">${navigation[0].label}</a></li></ul></section><section><h2><a href="/practice/">Practice</a></h2>${mapChildren('/practice/')}</section><section><h2><a href="/play-score/">Play & Score</a></h2>${mapChildren('/play-score/')}</section><section><h2><a href="/clubs-coaches/">Clubs & Coaches</a></h2>${mapChildren('/clubs-coaches/')}</section><section><h2><a href="/weekly/">CourtUmpire Weekly</a></h2>${mapChildren('/weekly/')}</section><section><h2>Information & support</h2><ul>${routeDefinitions.filter(r=>['legal','information'].includes(r.section)&&r.htmlMap!==false).map(r=>`<li><a href="${r.path}">${escape(r.label)}</a></li>`).join('')}</ul></section></div>`,'sitemap');
page('/practice/','Practice','Plan a tennis practice or find an illustrated drill for your group. Free practice resources for 1–4 players on one court.',
  picker(plans.map(plan => ({plan:sessionFor(plan),objective:plan.objective})))+initialChoices+
  '<details class="practice-help"><summary>About the planner and drill library</summary>'+
  intro('Practice','A plan for your next hit.','Start with your available time, or with an activity you want to try. The planner and library share one locally saved session.','h2')+
  `<section class="quick-entry practice-shortcut"><div><p class="eyebrow">Quick Practice</p><h2>60 or 90 minutes on court?</h2><p>Choose a singles or doubles session, from the warm-up to the final points.</p></div><a class="button" href="/practice-planner/#ready-made-plans">Choose a practice</a></section><div class="task-grid">${taskCard('01 · Plan','Build a Practice','Choose players, time, level and focus. Adjust your session, take it courtside or print the complete instructions.','/practice-planner/#build-your-own','Build a session')}${taskCard('02 · Explore','Browse Drills',`Search ${activities.length} illustrated activities by group size, focus and level. Add your choices to the same practice plan.`,'/tennis-drills/','Browse Drills')}</div></details><section id="player-collections" class="practice-collections"><h2>Find your group.</h2><p class="lead">These collections explain useful formats and fair rotations for the people on your court.</p>${playerCards()}</section>`,'practice');
page('/practice-planner/','Build your next tennis practice','Choose a 60-minute tennis practice plan or a 90-minute singles or doubles session. Edit drills, adjust times and print a plan for 1–4 players.',
  `<template id="group-picker">${picker(null)}</template>${initialChoices}<div class="practice-intro"><h1>Tennis practice planner <span>for 1–4 players.</span></h1><p class="lead">Start with a plan or choose your own drills.</p></div>`+
  `${readyPlans(practiceNav(true))}<div class="notice" id="planner-notice" role="status" tabindex="-1"></div><div class="planner-layout" id="build-your-own"><form id="planner-form" class="planner-form" autocomplete="off">
    <h2>Build a practice</h2>
    <fieldset><legend>Players</legend>
      ${segments('players','Players in practice',[1,2,3,4],2,['1','2','3','4'])}
    </fieldset>
    <fieldset><legend>Practice time</legend>
      ${segments('duration','Practice time',[30,45,60,90,'custom'],60,['30 min','45 min','60 min','90 min','Custom'])}
      <label id="custom-duration-label" hidden>Custom minutes (15–180)<input type="number" inputmode="numeric" name="custom" required min="15" max="180" step="1" value="60"></label>
    </fieldset>
    <div class="planner-pair">
      <label>Drills<select name="activityCount">${activityCounts.map(count=>`<option value="${count}">${count}</option>`).join('')}</select></label>
      <label>Practice level<select name="level" aria-describedby="level-help">${options(levels)}</select></label>
    </div>
    <p id="level-help">Practice level can include easier drills. Library difficulty matches the exact drill level.</p>
    <label>Skill focus<select name="focus" aria-describedby="planner-priorities">${options(focuses,'Any skill')}</select></label>
    <label>Training goal<select name="goal" aria-describedby="planner-priorities">${options(goals,'',defaults.goal)}</select></label>
    <label class="check-label" hidden><input type="checkbox" name="wall" disabled value="1">Permitted practice wall available</label>
    <div id="builder-feedback" role="status" aria-atomic="true"></div>
    <button id="adjust-plan" type="button" class="secondary" hidden></button>
    <button class="button" type="submit" disabled>Review practice</button>
    <details><summary>Court, equipment &amp; planning notes</summary>
      <p>One court, rackets and balls. No basket or markers needed. Activity time includes ball retrieval and short pauses.</p>
      <p id="planner-priorities">Goal sets the overall emphasis. Focus gives matching activities extra priority within a varied plan.</p>
      <p>Advanced uses harder variations. Mixed uses each activity’s mixed-level guidance.</p>
      <p>Saved locally on this device. No account needed.</p>
    </details>
  </form><section id="builder-review" hidden></section>${initialFields}<section id="session-area" aria-label="Your practice plan"><div id="session-summary"></div><div id="session-controls" class="plan-toolbar"></div><div class="print-heading"><h2>CourtUmpire practice plan</h2><p id="print-summary"></p></div><div id="session-blocks"><div class="empty"><p class="eyebrow">Make time for a good hit</p><h2>Your next practice, mapped out.</h2><p>Generate a plan with an introductory activity, main practice and a finish. One-minute transitions between activities fit within your session time.</p><p>Use the library to add your own choices, then adjust, swap or reorder.</p></div></div></section></div>`,'planner');
page('/tennis-drills/','Tennis games and drills for 1–4 players',`Find ${activities.length} illustrated tennis drills and practice games. Filter by players, level, focus and activity type, then add them to your practice plan.`,
  `<div class="library-title"><h1>Drill library</h1><button type="button" id="view-switch" hidden></button></div>
  <form class="filters" id="library-filters" autocomplete="off">
    <input name="search" type="search" aria-label="Search activities" placeholder="Search drills or skills">
    ${segments('players','Players', ['',1,2,3,4], '', ['All','Solo','2','3','4'])}
    <select name="focus" aria-label="Skill focus">${options(focuses,'All skills')}</select>
    <select name="level" aria-label="Exact drill difficulty">${options(['Beginner','Intermediate'],'All difficulties')}</select>
    <details class="filter-options"><summary>Filters<span></span></summary><div>
      <label>Guide<select name="guide"><option value="">All guides</option><option value="animated">Animated</option></select></label>
      <label>Equipment<select name="equipment"><option value="">Any equipment</option><option value="balls">Rackets and balls</option><option value="none">No ball needed</option><option value="pair">Two balls required</option></select></label>
      <label>Facility<select name="wall"><option value="">Any facility</option><option value="exclude">No wall needed</option><option value="required">Wall required</option></select></label>
      <label>Drill type<select name="type">${options(['Cooperative drill','Competitive game','Match format'],'Any type')}</select></label>
    </div><p>Difficulty matches the drill exactly. Practice level can include easier drills.</p></details>
    <!-- preview preference -->
  </form>${initialFields}
  <div class="filter-bottom"><h2 id="result-count" class="library-results-heading" role="status">${activities.length} drills</h2><button class="secondary" type="button" id="reset-filters" hidden>Clear filters</button></div>
  <div id="library-notice" class="notice" role="status" tabindex="-1"></div><div class="activity-grid" id="results">${activities.map(libraryCard).join('')}</div>
  <section class="library-more"><h2>Tennis games and drills for 1–4 players</h2><p>Search by player count or focus. Each drill includes instructions and variations.</p>${practiceNav()}${playerCards()}</section>`,'library');

function segments(name, label, values, active, labels) {
  return `<div class="segments" role="group" aria-label="${label}">
    <select aria-label="${label}" name="${name}">${values.map((n,i)=>`<option value="${n}" ${active===n?'selected':''}>${labels[i]}</option>`).join('')}</select>
    ${values.map((n,i)=>`<button type="button" data-choice-value="${n}" aria-label="${name==='players' && n ? (n===1 ? (labels[i]==='Solo'?'Solo, 1 player':'1 Solo player') : n+' players') : labels[i]}" aria-pressed="${active===n}">${name==='players' && label==='Players in practice' ? `<b>${n}</b> ${n===1?'Solo':'players'}` : labels[i]}</button>`).join('')}
  </div>`;
}
for (const p of playerPages) page(`/tennis-drills/${p.slug}/`,`Tennis games and drills for ${p.count} player${p.count>1?'s':''}`,p.count === 4 ? 'Choose tennis drills and practice games for 4 players on one court. Compare cooperative rallies, doubles serve and return, and partner rotations by level and time.' : p.intro,
  intro(`On court with ${p.count}`,`Tennis drills for ${p.count} player${p.count>1?'s':''}<br><span>Make every minute count.</span>`,p.intro)+
  `${practiceNav()}<section class="practice-banner" id="player-introduction">${p.count === 4 ? fourPlayerChoices() : `<h2>${p.count === 3 ? 'A turn for everyone.' : 'Before your first ball.'}</h2>`}<p>${p.advice}</p><a class="button" href="/practice-planner/?players=${p.count}">Plan a ${p.count}-player session</a><a class="text-link" href="/tennis-drills/?players=${p.count}">Filter these drills →</a>${planLinks(p.count)}</section><h2>Activities for ${p.count === 1 ? 'solo practice' : `${p.count} players`}</h2><div id="library-notice" class="notice" role="status" tabindex="-1"></div><div class="activity-grid">${activities.filter(a=>a.players.includes(p.count)).map(card).join('')}</div>`,'players');
const drills = Object.fromEntries(await Promise.all([...illustrations.keys()].map(async id => [id,await loadDrill(id)])));
function drillDemo(a) {
  if (!illustrations.has(a.id)) return court(a);
  const drill=drills[a.id], {duration, chapters}=drill;
  const shell=`<svg viewBox="0 0 440 518" role="img" aria-label="Illustrated drill"></svg>
 <div class="drill-track"><input type="range" min="0" step="0.01" value="0" max="${duration}" aria-label="Move through the drill"><span></span></div>
 <div class="drill-controls"><button type="button">Play</button><button type="button">Restart</button><button type="button" title="Toggle half speed">1× speed</button></div>
 <div class="drill-cue" role="status" aria-atomic="true"><small></small><strong></strong><span></span></div>
 <div class="drill-chapters" role="group" aria-label="Jump to a step">${chapters.map(([, label], i) => `<button type="button">0${i + 1} ${label}</button>`).join('')}</div>
 <small>Yellow badge = hitter · Ring = bounce${drill.footwork ? ' · Dashes = reset' : ''}</small>`;
  return `<div class="drill-demo">
    <div class="drill-options"><a class="text-link" hidden download href="/assets/drills/${a.id}.pdf?v=${correctedGuides.has(a.id) ? 'b11' : ['solo-serve-targets','three-player-volley','shadow-recovery'].includes(a.id) ? 'a12' : 'advanced1'}">Download drill PDF</a></div>
    ${preview(a.id,true)}<div class="drill-player">${shell}</div>${court(a)}
    <div class="drill-status" role="status"></div>
  </div>`;
}
// Offer the two-lane alternative beside the corresponding one-ball pattern.
function relatedDrills(a) {
  const preferred = a.id === 'four-corner-one-ball' ? 'parallel-lane-pairs' : null;
  const rank = b => b.id === preferred ? 2 : Number(b.focus.some(f => a.focus.includes(f)));
  return activities.filter(b => b.id !== a.id && b.players.some(n => a.players.includes(n)))
    .sort((x,y) => rank(y) - rank(x) || x.id.localeCompare(y.id)).slice(0,3);
}
function coaching(a) {
  const section = (name, body) => `<details><summary>${name}</summary>${body}</details>`;
  return `<div class="written-instructions">
    ${section('Setup &amp; instructions', `<p>${escape(a.objective)}</p><p>${escape(a.setup)}</p>
      <dl class="activity-requirements">
        <div><dt>Equipment</dt><dd>${a.equipment.map(escape).join(', ')}${a.equipment.includes('balls')?'':' (no ball used)'}</dd></div>
        <div><dt>Space</dt><dd>${a.facilities.includes('wall')?'Permitted practice wall and clear rebound area':'One tennis court with clear run-off space'}</dd></div>
        <div><dt>Minimum time</dt><dd>${a.minimum} minutes</dd></div>
      </dl><h3>How to play</h3><ol>${a.instructions.map(step=>`<li>${escape(step)}</li>`).join('')}</ol>`)}
    ${section('Scoring &amp; rotation', `<h3>${escape(a.type)}</h3><p>${escape(a.scoring)}</p><h3>Rotation &amp; roles</h3><p>${escape(a.rotation)}</p>`)}
    ${section('Easier &amp; harder variations', `<h3>Make it easier</h3><p>${escape(a.easier)}</p><h3>Add a challenge</h3><p>${escape(a.harder)}</p>`)}
    ${section('Coaching &amp; safety', `<h3>Mixed levels</h3><p>${escape(a.mixed)}</p>${a.safety?`<h3>Safety &amp; spacing</h3><p>${escape(a.safety)}</p>`:''}`)}
  </div>`;
}
for (const a of activities) page(`/tennis-drills/${a.slug}/`,a.title,drillDescription(a),
  intro(`${a.players.join(' / ')} player${a.players[0]>1?'s':''} · ${a.level} · ${a.suggested} min suggested`,escape(a.title),escape(drillIntroductions[a.id]?.lead ?? a.description))+
  `<section id="complete-instructions" aria-label="Drill instructions">
    <h2 class="drill-link-name">Drill instructions</h2>
    <div class="detail-grid"${illustrations.has(a.id) ? ` data-drill="${a.id}"` : ''}>
      ${drillDemo(a)}
      <div class="guide-copy">
        <button class="button" data-add="${a.id}" type="button" hidden>Add to session</button>
        <p id="assigned-times" role="status"></p>
        <div id="library-notice" class="notice" role="status" tabindex="-1"></div>
        <p class="guide-meta">${a.equipment.includes('balls')?'Rackets &amp; balls':'Rackets · no ball needed'}${a.facilities.includes('wall')?' · Wall required':''} · ${a.focus.join(' · ')}</p>
        ${coaching(a)}
        ${illustrations.has(a.id)?'':video(a)}${editorial(a)}
        <a class="text-link" href="/practice-planner/">Open practice planner →</a>
      </div>
    </div>
  </section><section class="related"><h2>Keep the session going.</h2>${practiceNav()}<div class="activity-grid">${relatedDrills(a).map(card).join('')}</div></section>`,'activity');
page('/tools/','Free tennis practice tools','Free tennis practice planner, illustrated drill instructions and printable session plans for one to four players.',
  intro('Your existing link still works','Practice resources<br><span>have a new home.</span>','The planner, drill library and player-count collections now belong together in Practice.')+`<p><a class="button" href="/practice/">Go to Practice</a></p><p class="muted">This older resources URL stays available for bookmarks. Club and coach guidance is in <a href="/clubs-coaches/">Clubs & Coaches</a>.</p>`,'tools');
buildToolPages({page,intro,taskCard,playerCards});
buildWeekly({page,write,read});
if(routes.length!==publicPaths.length-4) throw new Error('Route registry and generated pages disagree');
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${canonicalPaths.map(p=>`  <url><loc>${canonicalUrl(p)}</loc></url>`).join('\n')}\n</urlset>\n`);
write('practice/routes.json',JSON.stringify(publicPaths,null,2)+'\n');
// Extend only the existing path allowlist; consent, identifiers and event policy are unchanged.
write('analytics.js',read('analytics.js').replace(/const paths = new Set\(\[[^\n]+\]\);/,`const paths = new Set(${JSON.stringify([...publicPaths,'/index.html'])});`));
console.log(`Generated ${routes.length} static practice routes. No hosting or network operations.`);
