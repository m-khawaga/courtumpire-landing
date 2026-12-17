import { guide,legalServe } from './lesson.mjs?v=b1';

import { standing, mountFeet } from './walk.mjs?v=a1a1';
import { ease } from '../drill-motion.mjs?v=advanced1';
import { hinge, rotate } from './hinge.mjs?v=b11';

const starts=ad=>({A:[ad?167:245,475],B:[114,346],C:[170,ad?199:94],D:[322,ad?94:199]});
const g=guide(starts(false),'Return deep and advance in your half. Count balanced arrivals separately from points.',
  ['teal','orange','blue','pink']);
g.cue(0,'C receives deuce','A has two chances. B guards near left. D protects the other half beside the returner.','Serve');
let serving=0,receiving=0,approaches=0;
const arrivals=[];
function settle(at,id,partner,landing,side){
  const [x,y]=g.at(at,id),[px,py]=g.at(at,partner);
  const [u,v]=g.at(at-.32,id);
  const [bx,by]=landing;
  if(u!==x||v!==y||Math.abs(py-y)>4||side*(x-220)<=0||side*(px-220)>=0||
     Math.abs(x-px)<90||Math.abs(bx-220)>150||by<96||by>462|| (by-279)*(y-279)>=0)
    throw Error('Unbalanced approach or illegal return');
  arrivals.push([at,id]);
  approaches++;
  g.board(at,'Balanced',id==='A'?'AB approach '+approaches:'Approaches '+approaches);
}
for(const [i,t] of [3,18,35,47].entries()){
  const ad=Boolean(i%2),receiver=ad?'D':'C',partner=ad?'C':'D';
  if(i)g.set(t-2,starts(ad));
  g.board(i?t-2:0,'Point '+(i+1),'AB '+serving+' · '+receiving+' CD');
  g.cue(t-1.6,receiver+' takes '+(ad?'ad':'deuce'),'Return under control. Advance in your own half only after a legal return.',i===1?'Ad side':null);
  g.zones.push([i?t-2:0,t+7.5,ad?222:102,182,115,94]);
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
    if(!second){
      g.board(s-1.2,'Second serve',receiver+' receives');
      g.cue(s-1.2,'Second serve','Same box. Advance only after a legal return.');
    }
  }
  if(s===t+9)continue;
  const x=ad?322:170;
  g.hit(s,'A','serve',[ad?271:173,232,.62],19,'serve');
  const reply=[262,404,.64];
  g.hit(s+2,receiver,'drive',reply,55);
  g.move(s+2.7,s+4.22,receiver,x,199,true);
  g.cue(s+2.1,'Return, advance, settle',partner+' stays in the other half. Split before A hits. Call any middle ball.',!i?'Charge':null);
  settle(s+4.6,receiver,partner,reply,ad?1:-1);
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
g.cue(67.1,'A advances on the return','Stay right of B and split as D strikes. Count the approach separately.');
g.board(62,'New round','CD 0 · 0 AB');
g.cue(62,'D serves from the far end','A receives deuce and advances. B protects near left.','Restart');
g.zones.push([62,66.8,221,282,123,94]);
// D faces the viewer. Keep her stance and swing the racket arm up
// from preparation to extension, then down. Derive impact from the strings.
const pivot=[230,186],top=27;
const [cx,cy]=rotate([110,94],pivot,top);
const contact=[(cx-275)*.16*1.17,(486-cy)*.16*1.17];
g.strike(65,'D',{base:10,hit:12,contact},[283,329,.62],25,'serve','serve');
const reply=[163,157,.65];
g.hit(67,'A','drive',reply,51);
g.move(67.72,69.1,'A',238,346,true);
approaches=0;
settle(69.6,'A','B',reply,1);
g.hit(69.6,'D');
g.land(71,373,483);
g.board(71,'Long · AB +1','CD 0 · 1 AB');
g.print([[0,'Deuce to C','B guards near left. C takes deuce. D covers the right half.'],
[3.1,'Two chances','Serve diagonally. A double fault gives CD one rally point.'],
[5.1,'Deep return','C sends the ball towards A and moves forward in the left half.'],
[7.6,'Settle side by side','C settles level with D before A hits. Only the returner advances.'],
[9.2,'Call and cover','D takes this ball. Count a balanced approach separately from the point.'],
[65,'After four','Swap teams. D serves diagonally to A. B serves next for AB.']]);
export default g.finish(74,{
mountFeet(group,id,add,attrs){
  if(id==='A')return mountFeet(group,id,add,attrs);
  if(id!=='D')return;
  const swing=hinge(group,add,attrs,12,[275,486,.16],pivot,
    ['M0 214H221L239 188L221 165V0H512V512H0Z',
     'M0 0H221V164L247 197L217 219L0 210Z']);
  return (state,body,x,y)=>swing(body,x,y,state.serveAngle);
},
poseAt(t,id){
  if(id==='D'&&t>=63.65&&t<65.76){
    const u=t-65;
    return {...standing(12),serveAngle:-57+84*ease((u+.72)/.72)-110*ease((u-.04)/.62)};
  }
  const state=g.poseAt(t,id);
  for(const [at,l] of arrivals)if(l===id&&t>=at-.28&&t<=at+.22){
    const u=t-at;
    state.lift=3.6*Math.sin(Math.PI*ease((u+.21)/.21));
    state.stretch=1-.065*(1-ease(Math.abs(u-.035)/.17));
  }
  return state;
},
position(list,i,t){
  if(list[i]?.[0]===65&&t<65){
    const u=Math.min(1,(65-t)/1.3),[x,y,h]=list[i][2];
    return {x:x+43*u,y,h:h+(49-h)*u+61*u*(1-u)};
  }
  return g.position(list,i,t);
}});