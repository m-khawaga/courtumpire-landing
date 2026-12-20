import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync,execFileSync} from 'node:child_process';
import {readFileSync as read,existsSync,copyFileSync,mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {weeklyPublicAssets} from '../scripts/weekly-public-assets.mjs';
import collectSnapshot from '../scripts/weekly-live-snapshot.mjs';
import {compareAssets,verifyBundle,verifyConfig,verifySnapshot,manifestFor,sha} from '../scripts/weekly-integrity.mjs';

const json=name=>JSON.parse(read('backend/'+name,'utf8'));
const lock=json('weekly-production.lock.json');
const config=json('wrangler.jsonc');
const plan=json('direct-publishing-routes.proposed.json');
const now=Date.parse('2026-12-20T12:00:00Z');
const fresh=()=>({...structuredClone(lock.production),observedAt:new Date(now).toISOString()});

test('one public target, guarded local build and reviewed routes',()=>{
  assert.equal(existsSync('backend/wrangler.direct-publishing.proposed.jsonc'),false);
  verifyConfig(config,plan,lock);
  const guard=spawnSync(process.execPath,['scripts/weekly-preflight.mjs','guard'],{env:{...process.env,CU_WEEKLY_LOCAL:''},encoding:'utf8'});
  assert.equal(guard.status,1);
  assert.match(guard.stderr,/blocked/);
  for (const change of [
    c=>c.vars.PUBLISHING_WRITES_OPEN='true', c=>c.vars.PUBLISHING_WRITES_OPEN='false',
    c=>c.keep_vars=false,c=>c.vars.DIRECT_PUBLISHING='false',c=>c.main='src/worker.mjs',
    c=>c.limits.cpu_ms++,c=>c.routes.pop(),c=>c.routes.shift(),c=>c.triggers.crons.pop(),
    c=>c.d1_databases[0].database_id='other',c=>c.compatibility_flags.pop(),c=>delete c.build
  ]) {
    const copy=structuredClone(config);change(copy);
    assert.throws(()=>verifyConfig(copy,plan,lock));
  }
  assert.throws(()=>verifyConfig(config,{...plan,bypassRoutes:[]},lock));
});

test('v23 is the sole serving version and the fallback for the next release',()=>{
  const version='36e758a9-55a8-474c-bcec-2ef9323c0f54';
  const prod=lock.production;
  assert.equal(prod.deployment,'cabc36ba-767e-443d-b201-f8707d7e3cd3');
  assert.deepEqual(prod.allocation,[{version_id:version,percentage:100}]);
  assert.equal(prod.latest,version);
  assert.equal(prod.rollback,version);
  assert.equal(prod.moduleHash,'c0b85b343e326b67c188c8f45d3ffbce0d8b7c64a5446c940a9257aec81f3476');
  assert.equal(lock.candidateModule,prod.moduleHash);
  assert.equal(prod.writes,'true');
  assert.equal(prod.direct,'true');
});

test('rollback, binding and publication gates fail closed on changed or stale state',()=>{
  verifySnapshot(fresh(),lock,now);
  for(const change of [
    v=>v.latest='other',v=>v.rollback='',v=>delete v.deployment,v=>v.allocation[0].percentage=50,
    v=>v.deployment='other',v=>v.allocation[0].version_id='other',v=>v.allocation.push({version_id:'other',percentage:0}),
    v=>v.rollback=v.latest=v.allocation[0].version_id='4ba82634-f55b-4b85-be23-f59b6b3e7828',
    v=>v.writes=true,v=>v.unexpected=true,v=>v.workersDev=true,
    v=>v.moduleHash='other',v=>v.count--,v=>v.bindings='changed',v=>v.writes='false',
    v=>delete v.writes,v=>v.direct='false',v=>v.handlers.pop(),v=>v.runtime.limits.cpu_ms++,
    v=>v.crons.pop(),v=>v.routes.pop(),v=>v.domains.pop(),v=>v.previews=true,
    v=>v.observedAt='invalid',v=>v.observedAt=new Date(now-300001).toISOString(),
    v=>v.observedAt=new Date(now+60000).toISOString()
  ]) {
    const copy=fresh();change(copy);
    assert.throws(()=>verifySnapshot(copy,lock,now));
  }
});

test('snapshot hashes the serving module even when a different version is staged',async t=>{
  const path='/accounts/test/workers/scripts/courtumpire-weekly';
  const active='/accounts/test/workers/workers/courtumpire-weekly/versions/live';
  const bindings=[{type:'plain_text',name:'PUBLISHING_WRITES_OPEN',text:'true'}];
  const bytes=Buffer.from('export default "Tennis — 40–0";\r\n');
  const entry={name:'public-entry.js',content_type:'application/javascript+module',content_base64:bytes.toString('base64')};
  const responses={
    '/zones':[{account:{id:'test'},id:'zone',status:'active'}],
    [path+'/deployments']:{deployments:[{id:'d',versions:[{version_id:'live',percentage:100}]}]},
    [path+'/versions/live']:{resources:{bindings,script:{handlers:['fetch']},script_runtime:{}}},
    [path+'/settings']:{bindings},
    [active]:{id:'live',bindings,main_module:entry.name,modules:[entry]},
    '/zones/zone/workers/routes':[], '/accounts/test/workers/domains':[],
    [path+'/schedules']:{schedules:[]},[path+'/subdomain']:{},[path+'/versions']:{items:[{id:'staged'}]}
  };
  t.after(()=>{delete globalThis.cloudflare;delete globalThis.accountId;});
  globalThis.accountId='test';
  globalThis.cloudflare={request:async({method,path,query})=>{
    assert.equal(method,'GET');
    assert.ok(Object.hasOwn(responses,path),path);
    if(path===active) assert.equal(query.include,'modules');
    return {result:responses[path]};
  }};
  const snapshot=await collectSnapshot();
  assert.equal(snapshot.latest,'staged');
  assert.equal(snapshot.rollback,'live');
  assert.equal(snapshot.moduleHash,sha(bytes));
  assert.throws(()=>verifySnapshot(snapshot,lock),/single-version rollback/);
  responses[active].id='staged';
  await assert.rejects(collectSnapshot,/Unexpected active version/);
  responses[active].id='live';
  responses[active].bindings=[{...bindings[0],text:'false'}];
  await assert.rejects(collectSnapshot,/bindings differ/);
});

test('deterministic manifest distinguishes exact bytes, normalized text and approved scope',()=>{
  const base={shell:'a\nb',staticSitemap:'map',analytics:'test',assets:{}};
  const left=manifestFor(base),right=manifestFor({...base,shell:'a\r\nb'});
  assert.deepEqual(left,manifestFor(base));
  assert.equal(left.shell.normalized,right.shell.normalized);
  assert.notEqual(left.shell.sha256,right.shell.sha256);
  assert.deepEqual(compareAssets(lock.candidate,lock),[]);
  assert.throws(()=>compareAssets(lock.candidate,{...lock,allowedChanges:['shell']}),/asset change scope/);
  for(const change of [
    m=>delete m.analytics,m=>m.extra=m.shell,m=>m['/weekly/privacy/'].normalized='stale',
    m=>m.shell.sha256='unreviewed',m=>m.analytics.normalized='unreviewed'
  ]){
    const copy=structuredClone(lock.candidate);change(copy);
    assert.throws(()=>compareAssets(copy,lock));
  }
  assert.throws(()=>verifyBundle(Buffer.from('unreviewed code'),lock));
});

function reviewedAssets(root) {
  const content=weeklyPublicAssets(root);
  assert.deepEqual(compareAssets(manifestFor(content),lock),[]);
  return content;
}

test('v23 includes the reviewed Practice links and analytics vocabulary relative to historical v22',()=>{
  const content=reviewedAssets();
  const {shell,analytics,assets}=content;
  const oldShell=shell.replace(/<a href="\/practice-planner\/#ready-made-plans"( ?)>Quick Practice — 60 &amp; 90 min<\/a>(?:<\/li><li>)?<a href="\/practice-planner\/#build-your-own" ?>Build your own practice<\/a>/g,
    '<a href="/practice-planner/"$1>Build a practice</a>');
  const oldAnalytics=analytics.replace(
    "placement:['header','hero','download_section','practice_plan','practice_hub','drill_end','score_sheet','tiebreak_tool','result_card','rotation_tool','scoreboard_tool']",
    "placement:['header','hero','download_section']");
  assert.equal(sha(shell),lock.liveAssets.shell);
  assert.equal(sha(analytics),lock.liveAssets.analytics);
  assert.equal(sha(oldShell),'f434b537246adca41099d6d5b028a401bc00d457e51dc463d421a7dabb66833e');
  assert.equal(sha(oldAnalytics),'6058b2dfcd262df8b57882c54f342e67d6919f512e33579c1df26cbda7a8e5b2');
  assert.throws(()=>compareAssets(manifestFor({...content,analytics:oldAnalytics}),lock),/unreviewed asset analytics/);
  assert.equal(sha(assets['/weekly/privacy/'].body),lock.liveAssets['/weekly/privacy/']);
  for(const id of ['ready-made-plans','build-your-own']){
    assert.ok(read('practice-planner/index.html','utf8').includes('id="'+id+'"'));
  }
  for(const file of ['privacy.html','weekly/privacy/index.html']){
    const s=read(file,'utf8');
    assert.match(s,/20 December 2026/);
    assert.match(s,/Squarespace/);
    assert.match(s,/Mailgun/);
    assert.ok(s.includes(file==='privacy.html'?'22 June 2026':'mailto:info@courtumpire.com?subject=CourtUmpire%20data%20deletion%20request'));
  }
});

test('clean checkout and stale outputs always validate the current Weekly navigation',t=>{
  const root=mkdtempSync(join(tmpdir(),'weekly-source-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  // A source-only fixture. The real builder writes only inside this test directory.
  for(const {source} of Object.values(lock.candidate)){
    const file=join(root,source);
    mkdirSync(dirname(file),{recursive:true});
    copyFileSync(source,file);
  }
  const output=join(root,'backend/src/public-assets.generated.mjs');
  const manifest=join(root,'output/weekly-review/manifest.json');
  const nav=join(root,'weekly/index.html');
  const approved=read(nav,'utf8');
  const changed=approved.replace('#ready-made-plans','#unexpected-navigation');
  assert.notEqual(changed,approved);
  const check=()=>reviewedAssets(root);
  assert.equal(existsSync(output),false);
  const clean=check();
  assert.equal(existsSync(output),false);
  assert.equal(existsSync(manifest),false);
  writeFileSync(nav,changed);
  assert.throws(check,/unreviewed asset shell/);

  writeFileSync(nav,approved);
  mkdirSync(dirname(output),{recursive:true});
  execFileSync(process.execPath,[resolve('scripts/weekly-public-build.mjs')],{cwd:root});
  const generated=read(output,'utf8');
  assert.ok(generated.includes(JSON.stringify(clean.shell)));
  assert.deepEqual(JSON.parse(read(manifest,'utf8')),lock.candidate);
  writeFileSync(nav,changed);
  assert.throws(check,/unreviewed asset shell/);
  assert.equal(read(output,'utf8'),generated);
  execFileSync(process.execPath,[resolve('scripts/weekly-public-build.mjs')],{cwd:root});
  const stale=read(output,'utf8');
  assert.notEqual(stale,generated);
  assert.throws(check,/unreviewed asset shell/);
  writeFileSync(nav,approved);
  assert.deepEqual(check(),clean);
  assert.equal(read(output,'utf8'),stale);
});
