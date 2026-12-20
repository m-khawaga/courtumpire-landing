import {readFileSync} from 'node:fs';
import {join} from 'node:path';

// Always read current source. No generated module, import cache or writes.
export function weeklyPublicAssets(root = '.') {
  const read = file => readFileSync(join(root,file),'utf8').replaceAll('\r\n','\n');
  let shell=read('weekly/index.html');
  shell=shell.replace(/<title>[\s\S]*?<\/title>/,'<title>__TITLE__</title>').replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,'').replace(/<link rel="(?:canonical|alternate)"[^>]*>/g,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'').replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/,'$1__BODY__</main>').replace('</head>','__HEAD__<script type="module" src="/weekly/weekly.mjs"></script></head>');
  const assets={};
  for(const [url,file,type] of [
    ['/weekly/weekly.css','weekly/weekly.css','text/css'],
    ['/weekly/weekly.mjs','weekly/weekly.mjs','text/javascript'],
    ['/weekly/engagement.mjs','weekly/engagement.mjs','text/javascript'],
    ['/weekly/dates.mjs','weekly/dates.mjs','text/javascript'],
    ['/weekly/embedded.mjs','weekly/embedded.mjs','text/javascript'],
    ['/weekly/embedded.css','weekly/embedded.css','text/css'],
    ['/weekly/privacy/','weekly/privacy/index.html','text/html']
  ]) assets[url]={body:read(file),type};
  // Existing practice tools import this public navigation module through practice/routes.mjs.
  // The /weekly/* Worker route must serve it as well as the article assets.
  assets['/weekly/routes.mjs']={body:read('weekly/routes.mjs'),type:'text/javascript'};
  const staticSitemap=read('sitemap.xml').replace(/<url><loc>https:\/\/courtumpire.com\/weekly\/[\s\S]*?<\/url>/g,'');
  const analytics=read('analytics.js');
  return {shell,assets,staticSitemap,analytics};
}
