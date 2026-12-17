// Separate coaching examples. Strings are stroke order (feeds included),
// then independently specified score/transition milestones.
const assert=require('node:assert/strict');
const expected=[
  [
    "serve-placement-ladder",
    "AAAAAAAAAAAA",
    "Deuce 3 / 6",
    "Ad 4 / 6",
    "Wrong half +0"
  ],
  [
    "cooperative-volley",
    "ABABABABAB",
    "6 volleys",
    "Both pause",
    "Feed · 0"
  ],
  [
    "down-the-line-target",
    "ABABABBA",
    "A 1 · B 2",
    "Outside lane",
    "A 3 · B 3"
  ],
  [
    "self-feed-drive-recovery",
    "AAAAAA",
    "Outside middle",
    "10 / 12"
  ],
  [
    "defensive-lob-and-recover",
    "BABABABABABAAB",
    "Short · home",
    "4 + 6 = 10"
  ],
  [
    "drop-shot-recover",
    "BABABABABABAAB",
    "Long +0",
    "6 + 4 = 10"
  ],
  [
    "serve-toss-and-catch",
    "AAAAAAAAAA",
    "Let it fall",
    "4 / 5 · 3 / 5",
    "Rest 20 s"
  ],
  [
    "racket-bounce-control",
    "AAAAAAA",
    "Done 4",
    "Stop · retrieve",
    "Rest 20 s"
  ],
  [
    "approach-split-step-rehearsal",
    "AAAAAAAA",
    "Backhand",
    "4 / 4",
    "Rest 20 s"
  ],
  [
    "self-feed-high-clearance-lob",
    "AAAAAA",
    "Short +0",
    "4 / 6"
  ],
  [
    "wall-consistency",
    "AwallAwallAwall",
    "3 · Best 3",
    "Rest 30 s"
  ],
  [
    "wall-soft-volley-control",
    "AwallAwallAwall",
    "3 volleys",
    "5 volleys",
    "Rest 30 s"
  ],
  [
    "two-against-one",
    "ABAACABACACA",
    "Solo 2 · Pair 2",
    "Solo 0 · Pair 0"
  ],
  [
    "challenger-singles",
    "ABBAABBACBCAAB",
    "A 2 : 2 B",
    "A scores",
    "B scores",
    "C scores"
  ],
  [
    "feeder-rally-rotation",
    "CBABABCBABCBABACAC",
    "4 · Best 4",
    "0 · Best 0"
  ],
  [
    "two-returner-serve-lanes",
    "ABAACAAACABACCA",
    "Double fault",
    "Legal 5/6",
    "B 2/3 · C 2/3"
  ],
  [
    "return-depth-observer",
    "ABAABAAABABABCA",
    "C: Out",
    "C: Short",
    "In 4 · Deep 3"
  ],
  [
    "call-the-direction",
    "BABABABABABAAC",
    "Wrong side",
    "5 pick · 4 in"
  ],
  [
    "three-player-poach-call",
    "ABCABCABCABCCAB",
    "C: Mine!",
    "4 + 3 = 7",
    "B: Mine!"
  ],
  [
    "middle-ball-call-volley",
    "ABACAACABACCA",
    "STOP · no call",
    "5 / 6",
    "A: Mine!"
  ],
  [
    "lob-cover-switch-trio",
    "ACAACACACCB",
    "Leave · replay",
    "4 + 3 = 7",
    "B: Mine!"
  ],
  [
    "short-deep-feeder-triangle",
    "BACABACABB",
    "4 complete",
    "Rest 20 s"
  ],
  [
    "rally-recover-relay",
    "CACBCBC",
    "8 / 8",
    "No feed",
    "B catches"
  ],
  [
    "passer-front-back-pair",
    "CACABCACACBC",
    "B: Mine!",
    "Solo 2 · Pair 2"
  ],
  [
    "service-box-angle-chess",
    "ABABAABBABABABA",
    "A 3 · B 3",
    "A 0 · B 0"
  ],
  [
    "four-corner-one-ball",
    "ACBDACBDACBDACBDACBDACBDC",
    "2 circuits",
    "Wrong receiver",
    "C feeds"
  ],
  [
    "touch-doubles-boxes",
    "ACBCBDBDDAADCBBCDBADC",
    "AB 4 · 4 CD",
    "AC 0 · 0 BD",
    "After 16 points"
  ],
  [
    "return-and-charge-pair",
    "ACADAADADAAADADDAD",
    "Double fault",
    "Approaches 3",
    "AB 1 · 3 CD",
    "CD 0 · 1 AB"
  ],
  [
    "alley-pass-and-protect",
    "ACABDBACADBDBCAC",
    "AB +2",
    "AB 3 · 2 CD",
    "CD +2"
  ]
];

(async()=>{
const {loadDrill}=await import('../practice/drill-loader.mjs');
const {byId}=await import('../practice/catalogue.mjs');
const {singles,box,legalServe,deep}=await import('../practice/sequences/lesson.mjs');
assert(box(220,181)&&!box(220,180.99)&&deep(220,181));
assert(legalServe(122,201,false)&&!legalServe(122,201,true)&&!singles(72,311));
for(const [id,prefix,...states] of expected.slice(Number(process.argv[2]||1)-1,Number(process.argv[3]||expected.length))){
 const d=await loadDrill(id),n=byId.get(id).players[0], log=d.ledger.flat().join('|');
 assert.equal(Object.keys(d.roles).length,n);
 assert.equal(d.panels.length,6);
 assert.equal(d.chapters[0][0],0);
 assert(d.shots.map(s=>s[1]).join('').startsWith(prefix),id+' stroke order');
 for(const s of states)assert(log.includes(s),id+' missing '+s);
 for(const [t,left,right] of d.ledger){
   assert.equal(d.status(t),left,id+' at '+t);
   assert.equal(d.score(t),right,id+' at '+t);
 }
 // Landing, restarts and rotations are checked separately from the score text.
 if(id==='serve-placement-ladder'){
  const serves=d.shots.filter(s=>s[1]);
  assert.equal(serves.length,12);
  const result=serves.map(([t,l,p,k,kind,arc,e],i)=>{
   assert.equal(kind,'serve');
   assert.equal(Math.sign(p[0]-220),i<6?1:-1);
   assert.match(d.score(t-1.25),i%2?/T2 centre/:/T1 wide/);
   const [x,y]=e.via;
   const half=i<6?x:440-x;
   assert.equal(d.status(t+1.261),['Hit +1','Wrong half +0','Hit +1','Out +0','Wrong half +0','Hit +1','Hit +1','Hit +1','Out +0','Hit +1','Hit +1','Out +0'][i]);
   return [half<160?'wide':'centre',legalServe(x,y,i>=6)]
  });
  assert.deepEqual(result[1],['wide',true]);
  assert.deepEqual(result[11],['wide',false]);
 }
 if(d.wall){
  const rebounds=d.shots.filter(s=>s[1]==='wall');
  assert(rebounds.length>10);
  for(const [, , [x,y,h],k] of rebounds){
   assert(x>=105&&x<=335&&y===226&&y-h<192);
   if(id==='wall-consistency')assert(k>0&&k<1);
   else assert(k===0||k===1);
  }
 }
 if(id==='approach-split-step-rehearsal')assert(d.ballFree);
 if(id==='middle-ball-call-volley')assert.deepEqual(d.shots.filter(([t,l])=>l&&t>=19&&t<27).map(e=>e[1]),['A']);
 if(id==='four-corner-one-ball'){
  assert.deepEqual(d.shots.filter(s=>s[4]).map(s=>s[1]),['A','B','A','B','C']);
  assert.equal(d.shots.slice(-7,-1).map(s=>s[1]).join(''),'CADBCA');
 }
 if(id==='touch-doubles-boxes'){
  assert.equal(d.shots.filter(s=>s[4]).map(s=>s[1]).join(''),'ACBDACBDA');
  const ends=t=>Object.entries(d.positions(t)).filter(([,p])=>p[1]>279).map(([l])=>l).join('');
  assert.deepEqual([ends(1),ends(81),ends(90)],['AB','BD','BC']);
 }
 if(id==='alley-pass-and-protect'){
  const awards=d.ledger.filter(([,a])=>/\+[12]$/.test(a));
  assert.deepEqual(awards.map(r=>r[1]),['AB +2','AB +1','CD +1','CD +1','CD +2']);
 }
 const snapshots=[];
 const times=[0,...d.chapters.map(c=>c[0]),...d.panels.map(c=>c[0]),d.duration];
 let lowest=Infinity;
 for(const [i,[t,who,p,k,type,,stroke]] of d.shots.entries()){
   if(i)assert(t>d.shots[i-1][0],id+' time order');
   if(!who)continue;
   const next=d.shots[i+1];
   if(d.ballFree)continue;
   assert(next,id+' unfinished flight');
   const end=next[0];
   times.push(t-.01,t,t+.01,end-.01,end);
   const get=s=>d.position(d.shots,i,s);
   if(who!=='wall'){
     const [x,y]=d.positions(t)[who];
     assert(Math.hypot(p[0]-x-stroke.contact[0],p[1]-y,p[2]-stroke.contact[1])<.01,id+' contact '+t);
     assert.equal(d.poseAt(t,who).pose,stroke.hit,id+' pose '+t);
   }
   for(const [s,v] of [[t,p],[end,next[2]]]){
     const a=get(s);
     assert(Math.hypot(a.x-v[0],a.y-v[1],a.h-v[2])<.01,id+' discontinuity '+s);
   }
   if(k){
     const bounce=t+(end-t)*k,land=get(bounce);
     assert(Math.abs(land.h)<.001,id+' bounce '+t);
     times.push(bounce-.01,bounce,bounce+.01);
   }
   if(!d.wall&&!d.local){
     let a=get(t);
     for(let step=1;step<=150;step++){
       const b=get(t+(end-t)*step/150);
       if((a.y-279)*(b.y-279)<=0){
         lowest=Math.min(lowest,a.h,b.h);
         assert(lowest>27,id+' net clearance '+lowest+' on '+t);
       }
       a=b;
     }
   }
 }
 const sample=t=>{
   const positions=d.positions(t);
   assert.equal(Object.keys(positions).length,n);
   for(const [l,[x,y,b]] of Object.entries(positions)){
     assert(x>=0&&x<=440&&y>=75&&y<=490,id+' anchor '+t);
     assert(Math.abs(x+b[0]-220)<207,id+' badge '+l+' '+t);
     const state=d.poseAt(t,l);
     assert(d.art.includes(state.pose),id+' artwork '+state.pose);
     if(state.previous!=null&&state.alpha<1)assert(d.art.includes(state.previous),id+' fade');
   }
   return [positions,d.status(t),d.score(t)];
 };
 for(let i=0;i<d.duration*15;i++)sample(i/15);
 for(const t of times)snapshots.push(sample(t));
 for(let i=times.length-1;i>=0;i--)assert.deepEqual(sample(times[i]),snapshots[i]);
 console.log(id,d.duration,'seconds',d.chapters.length,'chapters',d.shots.length,'events',Math.round(lowest),'net height');
}
})().catch(err=>{console.error(err);process.exitCode=1});
