// One-time Worker build assets, never a per-article deployment.
import fs from 'node:fs';
import {manifestFor} from './weekly-integrity.mjs';

// Serialize the same bytes from LF and CRLF worktrees.
const read = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
let shell=read('weekly/index.html');
shell=shell.replace(/<title>[\s\S]*?<\/title>/,'<title>__TITLE__</title>').replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,'').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'').replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/,'$1__BODY__</main>').replace('</head>','__HEAD__<script type="module" src="/weekly/weekly.mjs"></script></head>');
const assets={};for(const [url,file,type]of [['/weekly/weekly.css','weekly/weekly.css','text/css'],['/weekly/weekly.mjs','weekly/weekly.mjs','text/javascript'],['/weekly/engagement.mjs','weekly/engagement.mjs','text/javascript'],['/weekly/dates.mjs','weekly/dates.mjs','text/javascript'],['/weekly/embedded.mjs','weekly/embedded.mjs','text/javascript'],['/weekly/embedded.css','weekly/embedded.css','text/css'],['/weekly/privacy/','weekly/privacy/index.html','text/html']])assets[url]={body:read(file),type};
// Existing practice tools import this public navigation module through practice/routes.mjs.
// The /weekly/* Worker route must serve it as well as the article assets.
assets['/weekly/routes.mjs']={body:read('weekly/routes.mjs'),type:'text/javascript'};
const staticSitemap=read('sitemap.xml').replace(/<url><loc>https:\/\/courtumpire.com\/weekly\/[\s\S]*?<\/url>/g,'');
const analytics=read('analytics.js');
const manifest=manifestFor({shell,assets,staticSitemap,analytics});
const moduleText = Object.entries({shell,assets,staticSitemap,analytics})
  .map(([name,value])=>'export const '+name+'='+JSON.stringify(value)+';\n').join('');
fs.writeFileSync('backend/src/public-assets.generated.mjs','// Generated public allowlist only.\n'+moduleText);
fs.mkdirSync('output/weekly-review',{recursive:true});
fs.writeFileSync('output/weekly-review/manifest.json', JSON.stringify(manifest,null,2)+'\n');
console.log('Public assets and local review manifest generated. Nothing deployed.');
