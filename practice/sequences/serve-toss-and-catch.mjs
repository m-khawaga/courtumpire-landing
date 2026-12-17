import { guide } from './lesson.mjs?v=b1';
import { standing, mountFeet } from './walk.mjs?v=a1a1';
import { clip, mix, ease } from '../drill-motion.mjs?v=advanced1';

import { hinge, rotate } from './hinge.mjs?v=b11';

const g=guide({A:[262,475]},'Use the tossing hand only. Let an uncomfortable toss fall without chasing.');
g.cue(0,'Relax your throwing arm','Racket stays quiet. Release with the tossing hand. Catch with that same hand.','Set up');
const shots=[], pivot=[207,172];
const angle=t=>{
  const a=shots.find(a=>t>=a.t-1.2&&t<a.end+1.05);
  if(!a)return -105;
  const lower=a.ok?a.end+.12:a.t+.32;
  return -105*(1-ease((t-a.t+1.12)/1.12)+ease((t-lower)/.87));
};
function palm(degrees){
  const [x,y]=rotate([175,52],pivot,degrees);
  return [(x-229)*.16*1.17,(500-y)*.16*1.17];
}
const hand=palm(0);
let count=0;
for(let i=0;i<10;i++){
  const t=2.5+i*4+(i>=5?4:0),ad=i>=5;
  if(i===5)count=0;
  const drift=[0,3,-68,2,0,1,-69,0,-70,0][i],ok=Math.abs(drift)<=5;
  const x=(ad?158:262)+hand[0],end=t+(ok?1.5:1.9);
  shots.push({t,x,end,drift,ok});
  g.board(i?t-1.25:0,(ad?'Ad ':'Deuce ')+(i%5+1)+'/5',count+' caught');
  g.strike(t,'A',{hit:7,base:0,contact:hand,sample:()=>standing(7)},null,45,'feed','release');
  if(ok)g.end(end,x,475,'Catch');
  else g.land(end,x+drift,475,'Leave');
  count+=Number(ok);
  if(i)g.cue(t-1.25,'Toss '+(i%5+1)+' of five','Use your own comfortable height. No racket swing.',i===5?'Ad side':null);
  g.cue(end,ok?'Same hand, no step':'Abandon the toss',ok?'Count the relaxed catch. Stay balanced.':'Do not stretch or chase. Retrieve once stopped.',i===0?'Catch':i===2?'Leave':null);
  g.board(end,ok?'Caught':'Let it fall',count+' / 5');
}
g.art.add(7);
g.move(21.3,24.8,'A',158,475,true);
g.cue(20.8,'Four on deuce','Walk across behind the baseline. Start a separate five on ad.','Change');
g.board(21,'Walk across','Deuce 4 / 5');
g.cue(45.2,'Rest for 20 seconds','Deuce 4, ad 3. Rest is shortened here. Finish the current attempt at time.','Rest');
g.board(45.2,'Rest 20 s','4 / 5 · 3 / 5');
g.print([[0,'Tossing hand','Stay behind the baseline. Racket stays quiet in your other hand.'],
[3,'Release','Send one ball up without forcing height or shoulder position.'],
[3.95,'Catch','Same hand, no step or stretch. Count comfortable tosses only.'],
[11.8,'Let it go','Abandon a drifting toss. Retrieve only when safe.'],
[23,'Change side','Five on deuce, then walk to ad for another five.'],
[46,'Rest after ten','Compare the two totals. Take 20 seconds, then repeat.']]);
const d=g.finish(50,{local:true,printKey:'Upright path = toss and catch     /     Ring = abandoned toss',
  hold:t=>shots.some(a=>a.end===t&&a.ok)?1.05:.9, caught:t=>shots.some(a=>a.end===t&&a.ok),
  mountFeet(group,id,add,attrs){
    const walk=mountFeet(group,id,add,attrs);
    const lift=hinge(group,add,attrs,7,[229,500,.16],pivot,
      ['M0 184H191L225 150V0H512V512H0Z','M0 0H224V163L193 187H0Z']);
    return (state,body,x,y)=>{
      lift(body,x,y,state.arm);
      walk(state,body,x,y);
      if(state.arm!==undefined)attrs(body,{display:'none'});
    };
  },
  poseAt(t,id){
    if(t>=21.3&&t<24.8)return g.poseAt(t,id);
    return {...standing(7),arm:angle(t)};
  },
  position(list,i,t){
    const a=shots[Math.floor(i/2)];
    if(t<a.t || (a.ok&&t>=a.end)){
      const [dx,h]=palm(angle(t));
      return {x:a.x-hand[0]+dx,y:475,h};
    }
    const f=clip((t-a.t)/(a.end-a.t));
    return {x:a.x+(a.ok?0:f*a.drift),y:475,h:mix(hand[1],a.ok?hand[1]:0,f)+4*(a.ok?53:74)*f*(1-f)};
  }
});
for(const [i,s] of shots.entries())if(s.ok)d.shots[2*i+1][2][2]=hand[1];
export default d;