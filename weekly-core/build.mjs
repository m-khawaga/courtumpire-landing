import {snapshot,comparisonFor,rankingErrors} from './rankings.mjs';
import {readHistory} from './ranking-store.mjs';
import {Resvg} from '@resvg/resvg-js';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {loadEditions,published} from './store.mjs';
import {article,archive,teaser,metadata,social,editionPath,esc} from './render.mjs';
import config from './config.mjs';
import {archiveGroups,monthLinks} from './archive.mjs';
const editions=published(loadEditions());
export const homeTeaser=()=>teaser(editions[0]);
export function buildWeekly({page,write,read}){
  page('/weekly/','CourtUmpire Weekly','The week turned here. Selected tennis stories, results and the weekend ahead.',monthLinks(editions)+archive(editions),'weekly');
  // The checked-in notice is also served directly by the Weekly public Worker.
  const privacy = read('weekly/privacy/index.html').match(/<!-- weekly-privacy:start -->[\s\S]*?<!-- weekly-privacy:end -->/)?.[0];
  if (!privacy) throw new Error('Missing Weekly privacy notice or boundary markers');
  page('/weekly/privacy/','Weekly privacy and participation','How CourtUmpire Weekly handles comments, reactions and optional media.',privacy,'weekly');
  for(let i=2;i<=Math.ceil(editions.length/8);i++)page(`/weekly/page/${i}/`,`Weekly archive — Page ${i}`,'Earlier editions of CourtUmpire Weekly.',archive(editions,i),'weekly');
  for(const group of archiveGroups(editions))for(let i=1;i<=Math.ceil(group.editions.length/8);i++)page(group.path+(i===1?'':`page/${i}/`),`Weekly — ${group.month} — ${i}`,`CourtUmpire Weekly editions from ${group.month}.`,monthLinks(editions)+archive(group.editions,i,8,group.path),'weekly');
  editions.forEach((a,i)=>{
    const comparison=comparisonFor(a,editions.map(snapshot),readHistory());const errors=rankingErrors(a,comparison);if(errors.length)throw Error(errors.map(e=>e.path+': '+e.message).join('\n'));

    page(editionPath(a),a.title,a.seoDescription,article(a,{comparison,previous:editions[i+1],next:editions[i-1],config}),'weekly');
    const file=editionPath(a).slice(1)+'index.html';let html=read(file).replace('property="og:type" content="website"','property="og:type" content="article"').replaceAll('https://courtumpire.com/assets/social-card.jpg','https://courtumpire.com'+editionPath(a)+'social.png').replaceAll('CourtUmpire tennis app icon','CourtUmpire Weekly edition cover').replace('</head>',`<script type="application/ld+json">${JSON.stringify(metadata(a)).replaceAll('<','\\u003c')}</script><script type="module" src="/weekly/weekly.mjs"></script></head>`);write(file,html);write(editionPath(a).slice(1)+'social.svg',social(a));fs.writeFileSync(editionPath(a).slice(1)+'social.png',new Resvg(social(a),{font:{defaultFontFamily:'Arial'}}).render().asPng());
  });
  for(const route of ['/weekly/',...Array.from({length:Math.max(0,Math.ceil(editions.length/8)-1)},(_,i)=>`/weekly/page/${i+2}/`)]){const f=route.slice(1)+'index.html';write(f,read(f).replace('</head>','<link rel="alternate" type="application/rss+xml" title="CourtUmpire Weekly" href="/weekly/feed.xml"></head>'));}
  write('weekly/feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>CourtUmpire Weekly</title><link>https://courtumpire.com/weekly/</link><description>The week turned here.</description><language>en</language>${editions.slice(0,30).map(a=>`<item><guid isPermaLink="false">${a.id}</guid><title>${esc(a.title)}</title><description>${esc(a.deck)}</description><link>https://courtumpire.com${editionPath(a)}</link><pubDate>${new Date(a.publishedAt).toUTCString()}</pubDate></item>`).join('')}</channel></rss>`);
  const articles=editions.map(a=>({id:a.id,title:a.title,path:editionPath(a),commentsEnabled:a.commentsEnabled,reactionsEnabled:a.reactionsEnabled}));const version=createHash('sha256').update(JSON.stringify(articles)).digest('hex');write('weekly/registry.json',JSON.stringify({schemaVersion:2,version,articles},null,2));
  const redirects=JSON.parse(fs.readFileSync('weekly-core/redirects.json','utf8'));for(const [slug,id]of Object.entries(redirects)){if(!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(slug))throw Error('Unsafe redirect slug');const a=editions.find(a=>a.id===id);if(editions.some(a=>a.slug===slug))throw Error('Redirect conflicts with current slug');if(a)write(`weekly/${slug}/index.html`,`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Edition moved | CourtUmpire</title><meta name="robots" content="noindex, follow"><link rel="canonical" href="https://courtumpire.com${editionPath(a)}"><meta http-equiv="refresh" content="0;url=${editionPath(a)}"></head><body><p><a href="${editionPath(a)}">Continue to the edition</a></p></body></html>`);}
}
