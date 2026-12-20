import test,{before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Miniflare} from 'miniflare';
import {createHandler} from '../backend/src/worker.mjs';

const admin='https://owner.example.invalid',site='https://court.example.invalid';
const path='/admin/api/remove-email',articleId='cu-weekly-2026-10-23';
const id=()=>crypto.randomUUID();
const original={articleId,name:'Court Reader',body:'Synthetic discussion text.',email:'reader@example.invalid',key:id(),trap:'',token:'fixture'};
const request=(route,body,headers={})=>new Request(admin+route,{
  method:body?'POST':'GET',headers:{origin:route.startsWith('/admin')?admin:site,
    'content-type':'application/json','cf-connecting-ip':'192.0.2.89','x-csrf-token':csrf,...headers},
  body:body?JSON.stringify(body):undefined
});
let mf,env,db,csrf='',commentId;
const handle=createHandler({owner:async()=> 'synthetic-owner',turnstile:async()=>{}});
const call=(route,body,headers)=>handle(request(route,body,headers),env);
const row=key=>db.prepare('SELECT * FROM comments WHERE id=?').bind(key).first();
const count=async key=>(await db.prepare("SELECT count(*) n FROM audit WHERE target=? AND action='remove-email'").bind(key).first()).n;
const remove=key=>call(path,{id:key,confirm:true});
before(async()=>{
  mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response()}}',compatibilityDate:'2026-08-06',d1Databases:['DB']});
  db=await mf.getD1Database('DB');
  for(const file of ['0001_weekly','0002_comment_reactions','0003_retention_health']){
    await db.exec(fs.readFileSync('backend/migrations/'+file+'.sql','utf8').replace(/\n/g,' '));
  }
  env={DB:db,PUBLIC_ORIGIN:site,ADMIN_ORIGIN:admin,SIGNING_SECRET:id()};
  await db.prepare("INSERT INTO articles(id,path,comments_enabled,reactions_enabled) VALUES(?,'/weekly/example/',1,1)").bind(articleId).run();
  csrf=(await (await call('/admin/api/session')).json()).csrf;
  const posted=await call('/api/comment',original);
  assert.equal(posted.status,201);
  commentId=(await posted.json()).id;
});
after(async()=>{await mf?.dispose()});

test('email removal requires authorization, CSRF, POST, one UUID and affirmative confirmation',async()=>{
  const body={id:commentId,confirm:true};
  assert.equal((await createHandler()(request(path,body),env)).status,403);
  assert.equal((await call(path,body,{'x-csrf-token':'invalid'})).status,403);
  assert.equal((await call(path,body,{origin:site})).status,403);
  assert.ok((await call(path)).status>=400);
  for(const invalid of [{id:commentId},{...body,confirm:1},{...body,id:'invalid'},{...body,ids:[id()]},{...body,email:original.email}]){
    assert.equal((await call(path,invalid)).status,400);
  }
  assert.equal((await remove(id())).status,404);
  assert.equal((await row(commentId)).email,original.email);
  assert.equal(await count(commentId),0);
});

test('failed update rolls the audit insert back with the database batch',async()=>{
  await db.prepare("CREATE TRIGGER block_change BEFORE UPDATE OF email ON comments BEGIN SELECT RAISE(ABORT,'fixture failure'); END").run();
  try{
    const response=await remove(commentId);
    assert.ok(response.status>=500);
    assert.ok(!(await response.text()).includes(original.email));
    assert.equal((await row(commentId)).email,original.email);
    assert.equal(await count(commentId),0);
  }finally{await db.prepare('DROP TRIGGER block_change').run()}
});

test('remove only email, retain public and related records, resist retries and audit once',async()=>{
  const other=id();
  await db.prepare("UPDATE comments SET status='approved' WHERE id=?").bind(commentId).run();
  await db.prepare("INSERT INTO comments SELECT ?,article_id,name,body,email,created_at,status,suspected_spam,? FROM comments WHERE id=?").bind(other,id(),commentId).run();
  await db.prepare("INSERT INTO comment_reactions VALUES(?,'demo',1,1,NULL,'now')").bind(commentId).run();
  await db.prepare("INSERT INTO comment_reaction_ops VALUES(?,'demo','key',1,0,1,4102444800)").bind(commentId).run();
  await db.prepare("INSERT INTO reports VALUES(?,'demo','now')").bind(commentId).run();
  await db.prepare("INSERT INTO reactions VALUES(?,'demo',1,1,NULL,'now')").bind(articleId).run();
  const related=async()=>Promise.all(['reports','reactions','comment_reactions','comment_reaction_ops'].map(async table=>(await db.prepare('SELECT * FROM '+table).all()).results));
  const unchanged=await related(),otherRow=await row(other),prior=await row(commentId);
  const beforePublic=await (await call('/api/article?id='+articleId)).json();
  const responses=await Promise.all([remove(commentId),remove(commentId)]);
  const results=await Promise.all(responses.map(r=>r.json()));
  assert.deepEqual(results.map(r=>r.removed).sort(),[false,true]);
  assert.equal(JSON.stringify(results).includes(original.email),false);
  assert.deepEqual(await row(commentId),{...prior,email:null});
  assert.deepEqual(await row(other),otherRow);
  assert.deepEqual(await related(),unchanged);
  assert.equal(await count(commentId),1);
  assert.ok(!JSON.stringify((await db.prepare('SELECT * FROM audit').all()).results).includes(original.email));
  const visible=await (await call('/api/article?id='+articleId)).json();
  assert.deepEqual(visible.comments,beforePublic.comments);
  assert.ok(visible.comments.some(c=>c.id===commentId&&c.body===original.body&&c.displayName===original.name));
  assert.equal((await call('/api/comment',original)).status,409);
  assert.equal((await call('/api/comment',{...original,email:''})).status,200);
  assert.equal((await row(commentId)).email,null);
  assert.equal((await db.prepare('SELECT count(*) n FROM comments').first()).n,2);
  assert.equal((await call('/admin/api/moderate',{ids:[commentId],action:'delete',confirm:true})).status,200);
  assert.equal(await row(commentId),null);
  assert.equal((await remove(commentId)).status,404);
  assert.deepEqual(await row(other),otherRow);
});

test('pending and hidden comments keep their status even during a simultaneous original retry',async()=>{
  for (const status of ['pending','hidden']){
    const b={...original,key:id(),body:'Another synthetic comment '+status};
    const posted=await (await call('/api/comment',b)).json();
    if(status==='hidden')assert.equal((await call('/admin/api/moderate',{ids:[posted.id],action:'hide',confirm:true})).status,200);
    const [redaction,retry]=await Promise.all([remove(posted.id),call('/api/comment',b)]);
    assert.equal(redaction.status,200);
    assert.ok([200,409].includes(retry.status));
    const remaining=await row(posted.id);
    assert.equal(remaining.status,status);
    assert.equal(remaining.email,null);
    assert.equal(await count(posted.id),1);
  }
});
