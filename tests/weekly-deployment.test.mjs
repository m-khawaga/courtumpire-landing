import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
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

test('rollback, binding and publication gates fail closed on changed or stale state',()=>{
  verifySnapshot(fresh(),lock,now);
  for(const change of [
    v=>v.latest='other',v=>v.rollback='',v=>delete v.deployment,v=>v.allocation[0].percentage=50,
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

test('deterministic manifest distinguishes exact bytes, normalized text and approved scope',()=>{
  const base={shell:'a\nb',staticSitemap:'map',analytics:'test',assets:{}};
  const left=manifestFor(base),right=manifestFor({...base,shell:'a\r\nb'});
  assert.deepEqual(left,manifestFor(base));
  assert.equal(left.shell.normalized,right.shell.normalized);
  assert.notEqual(left.shell.sha256,right.shell.sha256);
  assert.deepEqual(compareAssets(lock.candidate,lock),['analytics','shell']);
  for(const change of [
    m=>delete m.analytics,m=>m.extra=m.shell,m=>m['/weekly/privacy/'].normalized='stale',
    m=>m.shell.sha256='unreviewed',m=>m.analytics.normalized=lock.liveAssets.analytics
  ]){
    const copy=structuredClone(lock.candidate);change(copy);
    assert.throws(()=>compareAssets(copy,lock));
  }
  assert.throws(()=>verifyBundle(Buffer.from('unreviewed code'),lock));
});

test('W1 permits only the new Practice links and placement vocabulary relative to production',async()=>{
  const {shell,analytics,assets}=await import('../backend/src/public-assets.generated.mjs');
  const oldShell=shell.replace(/<a href="\/practice-planner\/#ready-made-plans"( ?)>Quick Practice — 60 &amp; 90 min<\/a>(?:<\/li><li>)?<a href="\/practice-planner\/#build-your-own" ?>Build your own practice<\/a>/g,
    '<a href="/practice-planner/"$1>Build a practice</a>');
  const oldAnalytics=analytics.replace(
    "placement:['header','hero','download_section','practice_plan','practice_hub','drill_end','score_sheet','tiebreak_tool','result_card','rotation_tool','scoreboard_tool']",
    "placement:['header','hero','download_section']");
  assert.equal(sha(oldShell),lock.liveAssets.shell);
  assert.equal(sha(oldAnalytics),lock.liveAssets.analytics);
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
