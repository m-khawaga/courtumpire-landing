// Court and award constraints come from the published rules, independently of lesson.rally.
const assert=require('node:assert/strict');
const ids=["serve-placement-ladder","cooperative-volley","down-the-line-target","self-feed-drive-recovery","defensive-lob-and-recover","drop-shot-recover","serve-toss-and-catch","racket-bounce-control","approach-split-step-rehearsal","self-feed-high-clearance-lob","wall-consistency","wall-soft-volley-control","two-against-one","challenger-singles","feeder-rally-rotation","two-returner-serve-lanes","return-depth-observer","call-the-direction","three-player-poach-call","middle-ball-call-volley","lob-cover-switch-trio","short-deep-feeder-triangle","rally-recover-relay","passer-front-back-pair","service-box-angle-chess","four-corner-one-ball","touch-doubles-boxes","return-and-charge-pair","alley-pass-and-protect"];
const issues=[];
function check(ok,...why){ if(!ok) issues.push(why.join(' ')); }
(async()=>{
const {loadDrill}=await import('../practice/drill-loader.mjs');
for(const [index,id] of ids.entries()){
 const d=await loadDrill(id), n=index+1, shots=d.shots;
 const test=(ok,...args)=>check(ok,id,...args);
 const board=t=>[d.status(t),d.score(t)].join(' | ');
 for(const [i,[t,who,p,k,type]] of shots.entries()){
  if(!who||d.ballFree)continue;
  const [end,other,b]=shots[i+1];
  const sample=u=>d.position(shots,i,t+u*(end-t));
  const lane=n===3?(t>=50?1:-1):0;
  let last=sample(0),cross=0,inside=true;
  for(let j=1;j<=120;j++){
   const a=sample(j/120);
   if(lane && other)inside&&=(a.x-220)*lane>=0 && Math.abs(a.x-220)<=114+(a.y-96)*29/366;
   if((a.y-279)*(last.y-279)<0){cross++;test(Math.min(a.h,last.h)>27,'net',t)}
   last=a;
  }
  test(inside,'outside lane in live rally',t);
  if(d.wall){
   if(who==='wall'){
    test(p[1]===226&&p[2]>34&&sample(.05).y>226,'wall reflection',t);
    if(other)test(n===11?k>0&&k<1:k===0,'wall floor rule',t);
   }else test(other==='wall'&&k===0,'outbound to wall',t);
   continue;
  }
  if(d.local){
   if(n===7)test(!other&&d.poseAt(t,who).arm===0&&d.positions(t)[who][0]===d.positions(end)[who][0],'planted release',t);
   if(n===8&&other)test(k>0&&k<1&&Math.abs(sample(k).h)<.01,'floor between taps',t);
   continue;
  }
  if(n===2&&other)test(!k,'cooperative volley without bounce',t);
  if(n===1){
   const {x,y}=sample(k);
   const half=114+(y-96)*29/366;
   const legal=y>=181&&y<=279&&Math.abs(x-220)<=half&&(x-220)*(p[0]-220)<0;
   const wide=i%4===0;
   const earned=legal&&(wide?Math.abs(x-220)>=half/2:Math.abs(x-220)<=half/2);
   test(d.status(t+1.259)!=='Hit +1'&&(d.status(t+1.26)==='Hit +1')===earned,'called half',t);
  }
  if([4,5,6,10,18,19,20].includes(n)&&!other){
   test(board(end-.001)!==board(end)&&board(end)===board(end+.001),'first bounce decision',end);
  }
  if(n===28&&type==='serve'){
   const {x,y}=sample(k);
   const ok=y>=181&&y<=377&&(x-220)*(p[0]-220)<0&&(y-279)*(p[1]-279)<0;
   test(ok===Boolean(other),'serve classification',t);
  }
  if(other){
   test((p[1]-279)*(b[1]-279)<0 && cross===1,'same end',who,other,t);
   if(n===25&&t===24)test(k===0&&d.status(25.55)==='A +1','intentional illegal volley');
   else if([3,21,23,25,26,27].includes(n))test(k>0&&k<1,'mandatory bounce',t);
  }
  if(k>0&&k<1){
   const {x,y,h}=sample(k);
   test(Math.abs(h)<.001,'floor',t);
   if((x-p[0])*(x-b[0])>1)test(false,'lateral reversal',t,...[p[0],x,b[0]].map(Math.round));
   if(other)test(y>=96 && y<=462 && Math.abs(x-220)<=114+(y-96)*29/366,'live landing outside singles',t);
   if(other)test((p[1]-279)*(y-279)<0,'own half bounce',t);
   if(n===27)test(y>=181&&y<=377 && Math.abs(x-220)<=114+(y-96)*29/366,'boxes',t);
  }
  test(!d.rounds.some(([s,e])=>s<end&&e>t),'live rotation',t);
 }
 for(const [,end] of d.rounds){
  if(n===23&&end===33){test(board(end)==='Rest 20 s | 8 / 8','time cut must show the completed run');continue}
  const next=shots.find(s=>s[1]&&s[0]>=end);
  if(!next)continue;
  const baseline=board(next[0]-.05);
  test(board(end+.001)===baseline,'old ledger at court return',end,board(end+.001),'expected',baseline);
 }
 if(n===9)test(d.ballFree&&d.score(53)==='4 / 4','four shadows');
 if([2,3,14,25,26,27,29].includes(n)){
  const order={2:'ABABAB',3:'ABABAB',14:'ABABCCA',25:'ABABABA',26:'ABABC',27:'ACBDACBDA',29:'ABABC'};
  const feeds=shots.filter(s=>s[4]).map(s=>s[1]).join('');
  test(feeds===order[n],'opening order',feeds);
 }
 if(n===27){
  test(d.score(78)==='AC 0 · 0 BD','restart',board(78));
  test(d.score(86.34)==='AC 0 · 0 BD'&&d.score(86.35)==='AC 1 · 0 BD','winning second bounce',board(86.35));
 }
 if(n===21)for(const [t,c,h,hit] of [[10.5,1,0,1],[31.5,2,1,1],[44.5,3,2,0],[57.5,4,2,1],[74.5,1,0,1]]){
  for(const u of [t-2.5,t-.001])test(d.score(u)===c+' call · '+h+' hit','before landing',u,board(u));
  for(const u of [t,t+.001])test(d.score(u)===c+' + '+(h+hit)+' = '+(c+h+hit),'after landing',u,board(u));
 }
 if(n===28){
  for(const [t,l] of [[7.6,'C'],[27.1,'D'],[51.6,'D'],[69.6,'A']]){
   const at=u=>d.poseAt(t+u,l);
   test(at(-.1).lift>1 && at(.01).lift<.2 && at(.04).stretch<1,'split',t);
   test(!/Balanced/.test(board(t-.1))&&/Balanced/.test(board(t+.01)),'balance credit',t);
  }
  for(const t of [23.74,66.24])test(d.zones.some(([a,b])=>a<=t&&t<b),'missing serve zone',t);
  test(shots.find(s=>s[0]===65)[6].style==='serve'&&d.poseAt(65,'D').serveAngle>=25,'D volley masquerading as serve');
 }
 if(n===3){
   test(shots.filter(s=>s[4]).map(s=>s[1]).join('')==='ABABAB','alternate feeds');
   for(const [t,left,right] of [[3,0,0],[50,1,2]]){
    const score=(a,b)=>'A '+a+' · B '+b;
    test(d.score(t+6.15)===score(left,right)&&d.score(t+6.16)===score(left+1,right+1),'four returns',t);
    test(d.score(t+9.23)===score(left+1,right+1)&&d.score(t+9.24)===score(left+1+Number(t===50),right+1+Number(t===3)),'depth only on landing');
   }
   for(const [t,l,[x]] of shots)if(!l&&x>220&&t<42)test(d.status(t)==='Outside lane','awarded lane miss');
 }
 if(n===23)for(const [t,l,w] of [[3,'A','B'],[17,'B','A'],[54,'C','A']]){
   const at=u=>d.positions(t+u);
   test(at(7.99)[l][0]>381&&at(7.99)[l][1]>480&&at(7.99)[w][0]>390&&at(11.6)[w][0]===123,'clear before entry',t);
 }
 if(n===7)test(d.poseAt(0,'A').arm!==d.poseAt(2.5,'A').arm&&d.poseAt(47,'A').arm===d.poseAt(0,'A').arm,'no lift and lower');
 if(n===8){
  test(d.poseAt(2.5,'A').face!==d.poseAt(11.78,'A').face,'same face');
  test(d.poseAt(21.18,'A').face===1&&d.positions(17.2).A[0]>280,'walk and turn after miss');
  test(d.hold(8.68)>.3,'no catch hold');
 }
}
console.log(issues.join('\n'));assert.equal(issues.length,0);console.log('29 guides passed');
})().catch(err=>{console.error(err);process.exitCode=1});