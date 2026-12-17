import { guide,legalServe } from './lesson.mjs?v=b1';

const starts=ad=>({A:[ad?167:245,475],B:[114,346],C:[170,ad?199:94],D:[322,ad?94:199]});
const g=guide(starts(false),'Return deep and advance in your half. Count balanced arrivals separately from points.',
  ['teal','orange','blue','pink']);
g.cue(0,'C receives deuce','A has two chances. B guards near left. D protects the other half beside the returner.','Serve');
let serving=0,receiving=0,approaches=0;
for(const [i,t] of [3,18,35,47].entries()){
  const ad=Boolean(i%2),receiver=ad?'D':'C',partner=ad?'C':'D';
  if(i)g.set(t-2,starts(ad));
  g.board(i?t-2:0,'Point '+(i+1),'AB '+serving+' · '+receiving+' CD');
  g.cue(t-1.6,receiver+' takes '+(ad?'ad':'deuce'),'Return under control. Advance in your own half only after a legal return.',i===1?'Ad side':null);
  g.zones.push([i?t-2:0,t+5.4,ad?222:102,182,115,94]);
  let s=t;
  for(const [x,y] of [[],[[298,161]],[[251,236],[179,165]],[]][i]){
    if(legalServe(x,y,ad))throw Error('Fault lands in');
    g.hit(s,'A','serve',null,20,'serve');
    g.land(s+1.4,x,y);
    const second=s!==t;
    if(second)receiving++;
    g.board(s+1.4,second?'Double fault':'Fault',second?'CD +1':'Second serve');
    g.cue(s+1.4,second?'CD win the point':'Same receiver','No approach. '+(second?'Move to ad.':'Clear the ball before the second serve.'),second?'Double fault':null);
    s+=4.5;
  }
  if(s===t+9)continue;
  const x=ad?322:170;
  g.hit(s,'A','serve',[ad?271:173,232,.62],19,'serve');
  g.hit(s+2,receiver,'drive',[262,404,.64],55);
  g.move(s+2.7,s+4.22,receiver,x,199,true);
  g.cue(s+2.1,'Return, advance, settle',partner+' stays in the other half. Split before A hits. Call any middle ball.',!i?'Charge':null);
  if(g.at(s+4.4,receiver)[1]===g.at(s+4.4,partner)[1])approaches++;
  g.board(s+4.4,'Balanced','Approaches '+approaches);
  g.hit(s+4.6,'A');
  const cover=i===0?'D':receiver;
  g.cue(s+4.9,cover+' calls mine','One racket. Cover the other half. The approach count is separate from the rally.');
  g.hit(s+6.1,cover,'volley');
  const winner=i!==1,target=winner?[371,421]:[177,481];
  g.land(s+7.6,...target);
  if(winner)g.second(s+7.6,target);
  serving+=+!winner;receiving+=+winner;
  g.board(s+7.6+(winner?.7:0),winner?'CD +1':'Long · AB +1','AB '+serving+' · '+receiving+' CD');
}
g.change(58,'AB 1 – 3 CD · 3 ARRIVALS','CD serve','D serves · B next for AB',4,'CDAB');
g.cue(58,'Swap jobs after four','Change the server in each team next time it serves. Finish the current point at time.','Teams');
g.set(62,{D:[179,93],C:[308,193],A:[235,475],B:[114,346]});
g.board(62,'New round','CD 0 · 0 AB');
g.cue(62,'D serves from the far end','A receives deuce and advances. B protects near left.','Restart');
g.zones.push([62,66.1,221,282,123,94]);
g.hit(65,'D','volley',[283,329,.62],25,'serve');
g.hit(67,'A','drive',[163,157,.65],51);
g.move(67.72,69.1,'A',238,346,true);
g.board(69.25,'Balanced','AB approach 1');
g.hit(69.6,'D');
g.land(71,373,483);
g.board(71,'Long · AB +1','CD 0 · 1 AB');
g.print([[0,'Deuce to C','B guards near left. C takes deuce. D covers the right half.'],
[3.1,'Two chances','Serve diagonally. A double fault gives CD one rally point.'],
[5.1,'Deep return','C sends the ball towards A and moves forward in the left half.'],
[6.22,'Settle side by side','C settles level with D before A hits. Only the returner advances.'],
[9.2,'Call and cover','D takes this ball. Count a balanced approach separately from the point.'],
[65.1,'After four','Alternate C and D as receivers. Swap teams. D serves, B next for AB.']]);
export default g.finish(74,{position(list,i,t){
  if(list[i]?.[0]===65&&t<65){
    const u=Math.min(1,(65-t)/1.3),[x,y,h]=list[i][2];
    return {x:x+34*u,y,h:h+(46-h)*u+77*u*(1-u)};
  }
  return g.position(list,i,t);
}});