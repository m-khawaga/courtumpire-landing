import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import Ajv from 'ajv/dist/2020.js';
import {fixture} from './weekly-fixture.mjs';
import {validate,assertValid,schema,eligible} from '../weekly-core/contract.mjs';
import {article,archive,teaser,metadata,social} from '../weekly-core/render.mjs';
import {hash,updateEdition,published,loadEditions} from '../weekly-core/store.mjs';
test('shared JSON schema and runtime agree on exact contract and field-specific errors',()=>{const a=fixture();assert.deepEqual(validate(a),[]);const validateSchema=new Ajv({strict:false}).compile(schema);assert.ok(validateSchema(a));for(const mutation of [a=>delete a.deck,a=>a.sections[0].videos=null,a=>a.commentsEnabled='true',a=>a.unknown='private',a=>a.sections[0].paragraphs[0].kind='story']){const b=structuredClone(a);mutation(b);assert.equal(validateSchema(b),false);assert.ok(validate(b).length);}assert.match(validate({...a,title:''})[0].path,/title/);});
test('source references, timestamps, result status, ranking scope and interactive bounds fail usefully',()=>{for(const [change,pattern]of [[a=>a.sections[0].paragraphs[0]={text:'Unsourced fact',kind:'fact',sourceIds:[]},/Facts require/],[a=>a.sections[0].paragraphs[0].sourceIds=['missing'],/Unknown source/],[a=>a.coverageEnd=a.coverageStart,/Require start/],[a=>a.issueDate='2026-02-30',/calendar date/],[a=>a.publishedAt='2026-10-22T00:00:00Z',/precede/],[a=>a.sections[3].tables[0].rows[0].cells.status='ongoing',/completed, retired/],[a=>a.sections[3].tables[0].rows[0].cells.status='walkover',/no played score/],[a=>a.sections[4].tables[0].asOf='2026-10-19',/Rankings need/],[a=>a.sections[0].reveal=a.sections[2].reveal,/At most one/],[a=>a.sections[2].timeline.pop(),/three to five/],[a=>a.title='<img src=x onerror=alert(1)>',/plain text/]]){const a=fixture();change(a);assert.match(validate(a).map(e=>e.message).join('\n'),pattern);}});
test('all issue weekdays and extended coverage pass the shared validator', () => {
  for (let day = 23; day <= 29; day++) {
    const issueDate = '2026-10-' + day;
    const draft = {...fixture(), issueDate, id:'cu-weekly-' + issueDate, slug:issueDate + '-fictional-edition'};
    for (const days of [7, 9, 14, 35]) {
      const coverageStart = new Date(Date.parse(draft.coverageEnd) - days * 86_400_000).toISOString().replace('.000Z', 'Z');
      assert.deepEqual(validate({...draft, coverageStart}), [], `${issueDate}, ${days} days`);
    }
  }
});
test('flexible dates still enforce calendar validity, identity and cutoff ordering', () => {
  const draft = fixture();
  for (const [changes, field] of [
    [{issueDate:'2026-02-30', id:'cu-weekly-2026-02-30', slug:'2026-02-30-fictional-edition'}, 'issueDate'],
    [{coverageStart:'2026-09-31T16:00:00+02:00'}, 'coverageStart'],
    [{issueDate:'2026-10-26'}, 'id'],
    [{issueDate:'2026-10-26', id:'cu-weekly-2026-10-26'}, 'slug'],
    [{coverageStart:'2026-10-24T16:00:00+02:00'}, 'coverageEnd'],
    [{coverageEnd:'2026-10-23T16:15:00+02:00'}, 'coverageEnd'],
    [{coverageEnd:'2026-10-23T17:00:00+02:00', plannedCutoff:'2026-10-23T17:00:00+02:00'}, 'coverageEnd']
  ]) {
    const errors = validate({...draft, ...changes});
    assert.ok(errors.some(error => (error.path === field || error.path === 'edition.' + field)), JSON.stringify({changes, errors}));
  }
});
test('archive describes each edition’s reporting period', () => {
  const html = archive([]);
  assert.match(html, /Each edition shows its reporting period and factual cutoff/);
  assert.doesNotMatch(html, /Friday cutoff|seven-day coverage/i);
});
test('eligibility and immutable publication fields, versions, revisions and escaping',()=>{const draft=fixture(),a={...draft,status:'published',editionNumber:1,publishedAt:'2026-10-23T18:00:00+02:00'};assertValid(a);assert.equal(eligible(draft),false);assert.equal(eligible({...a,publishedAt:'2099-01-01T00:00:00Z'}),false);assert.deepEqual(published([draft,a]).map(x=>x.id),[a.id]);const next={...a,title:'A genuine revision',updatedAt:'2026-10-24T12:00:00Z'};assert.equal(updateEdition(a,next,hash(a)).publishedAt,a.publishedAt);assert.throws(()=>updateEdition(a,next,'stale'),/Concurrent/);assert.throws(()=>updateEdition(a,{...next,editionNumber:2},hash(a)),/Immutable/);const malicious={...a,title:'<script>bad()</script>',deck:'" & <img onerror=bad()>'};const html=article(malicious);assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>bad'));assert.ok(!html.includes('<img onerror'));assert.ok(html.includes('<table>')&&html.includes('<details>')&&html.includes('Show answer'));assert.ok(!html.includes('<iframe'));assert.ok(archive([]).includes('still being prepared'));assert.equal(teaser(null),'');assert.equal(metadata(a).author['@type'],'Organization');assert.ok(social(a).includes('CourtUmpire'));});
test('build, public packaging, latest, feeds, pagination, redirects and unpublishing use only eligible sources',()=>{
  const base=process.cwd(),tmp=path.join(base,'.weekly-private','build-test-'+crypto.randomUUID());fs.mkdirSync(tmp,{recursive:true});
  for(const e of fs.readdirSync(base,{withFileTypes:true})){if(['.git','node_modules','.weekly-private','.local-review','dist','output'].includes(e.name))continue;fs.cpSync(path.join(base,e.name),path.join(tmp,e.name),{recursive:true});}
  const run=(name,args=[])=>{const r=spawnSync(process.execPath,[name,...args],{cwd:tmp,encoding:'utf8'});assert.equal(r.status,0,r.stdout+'\n'+r.stderr);};
  try{
    const draft=fixture();fs.mkdirSync(path.join(tmp,'.weekly-private'),{recursive:true});fs.writeFileSync(path.join(tmp,'.weekly-private/secret-draft.json'),JSON.stringify({...draft,title:'PRIVATE_SENTINEL'}));
    const a={...draft,status:'published',editionNumber:1,publishedAt:'2026-10-23T18:00:00+02:00'};fs.writeFileSync(path.join(tmp,'content/weekly',a.id+'.json'),JSON.stringify(a));run('scripts/weekly-build.mjs');run('scripts/weekly-package.mjs');const out=p=>fs.readFileSync(path.join(tmp,'dist',p),'utf8');assert.match(out('index.html'),/Read this edition/);assert.ok(out('index.html').indexOf('Read this edition')<out('index.html').indexOf('Who’s on court'));assert.ok(out('weekly/feed.xml').includes(a.title));assert.ok(out('sitemap.xml').includes(a.slug));assert.ok(out('site-map/index.html').includes(a.slug));assert.ok(out('analytics.js').includes('/weekly/'+a.slug+'/'));assert.ok(fs.statSync(path.join(tmp,'dist/weekly',a.slug,'social.png')).size>1000);assert.equal(JSON.parse(out('weekly/registry.json')).articles.length,1);
    for (const file of ['privacy.html', 'weekly/privacy/index.html']) {
      const main = html => html.replaceAll('\r\n', '\n').match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
      const approved = main(fs.readFileSync(path.join(base, file), 'utf8'));
      const expected = file === 'privacy.html' ? 'href="/weekly/privacy/">Request deletion' : 'id="request-deletion"';
      assert.ok(approved?.includes(expected), file);
      assert.equal(main(out(file)), approved, 'Weekly build must preserve ' + file);
    }
    for(const forbidden of ['content','authoring','backend','tests','scripts','.weekly-private','weekly-core'])assert.equal(fs.existsSync(path.join(tmp,'dist',forbidden)),false,forbidden);
    const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);for(const f of walk(path.join(tmp,'dist')).filter(f=>/\.(json|html|xml|js|mjs)$/.test(f)))assert.ok(!fs.readFileSync(f,'utf8').includes('PRIVATE_SENTINEL'),f);
    const revised={...a,slug:'2026-10-23-new-demo-slug',updatedAt:'2026-10-24T12:00:00Z'};fs.writeFileSync(path.join(tmp,'revision.json'),JSON.stringify(revised));run('scripts/weekly-import.mjs',['update','revision.json','--expected',hash(a)]);run('scripts/weekly-package.mjs');assert.match(out('weekly/'+a.slug+'/index.html'),/http-equiv="refresh"/);assert.equal(JSON.parse(out('weekly/registry.json')).articles[0].id,a.id);
    fs.writeFileSync(path.join(tmp,'revision.json'),JSON.stringify(revised));run('scripts/weekly-import.mjs',['unpublish','revision.json','--expected',hash(revised)]);run('scripts/weekly-package.mjs');assert.ok(!out('index.html').includes('Read this edition'));assert.equal(JSON.parse(out('weekly/registry.json')).articles.length,0);assert.ok(!out('weekly/feed.xml').includes(a.title));assert.equal(fs.existsSync(path.join(tmp,'dist/weekly',a.slug)),false);assert.equal(fs.existsSync(path.join(tmp,'dist/weekly',revised.slug)),false);
    assert.ok(fs.readFileSync(path.join(tmp,'_config.yml'),'utf8').includes('  - backend'));
    // Enough history to exercise static page boundaries and year/month filters.
    for(let i=0;i<16;i++){
      const date=new Date(Date.UTC(2026,5,5+i*7)).toISOString().slice(0,10),start=new Date(Date.UTC(2026,5,-2+i*7)).toISOString().slice(0,10),item=fixture();
      Object.assign(item,{id:'cu-weekly-'+date,slug:date+'-fictional-archive-test',title:'Fictional archive test '+i,issueDate:date,status:'published',editionNumber:i+2,coverageStart:start+'T16:00:00+02:00',coverageEnd:date+'T16:00:00+02:00',plannedCutoff:date+'T16:00:00+02:00',factsCheckedAt:date+'T16:30:00+02:00',publishedAt:date+'T18:00:00+02:00'});
      item.sources[0].accessedAt=item.factsCheckedAt;const result=item.sections.find(s=>s.id==='results').tables[0];result.asOf=date;result.rows[0].cells.date=date;for(const t of item.sections.find(s=>s.id==='rankings').tables)t.note='No verified ranking evidence in this fictional archive fixture.';
      fs.writeFileSync(path.join(tmp,'content/weekly',item.id+'.json'),JSON.stringify(item));
    }
    run('scripts/weekly-build.mjs');run('scripts/weekly-package.mjs');assert.equal((out('weekly/index.html').match(/Read this edition →/g)||[]).length,8);assert.ok(out('weekly/page/2/index.html').includes('Fictional archive test 0'));assert.ok(out('weekly/index.html').includes('/weekly/month/2026-06/'));assert.ok(out('index.html').includes('Fictional archive test 15'));assert.ok(out('weekly/month/2026-06/index.html').includes('Fictional archive test 0'));
    fs.unlinkSync(path.join(tmp,'content/weekly/cu-weekly-2026-06-05.json'));run('scripts/weekly-build.mjs');run('scripts/weekly-package.mjs');assert.equal(fs.existsSync(path.join(tmp,'weekly/2026-06-05-fictional-archive-test/index.html')),false,'fresh-checkout unpublishing removes legacy public HTML');assert.equal(fs.existsSync(path.join(tmp,'dist/weekly/month/2026-06/index.html')),false,'unneeded archive filter output is removed');
  }finally{const resolved=path.resolve(tmp);assert.ok(resolved.startsWith(path.join(base,'.weekly-private')+path.sep));fs.rmSync(tmp,{recursive:true,force:true});}
});
