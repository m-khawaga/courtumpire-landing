import { guide } from './lesson.mjs?v=b1';
import { standing } from './walk.mjs?v=a1a1';
import { clip, mix } from '../drill-motion.mjs?v=advanced1';

// Turn the existing racket about the grip. The face is foreshortened
// towards the court. Both faces keep the same right hand.
const g=guide({A:[194,366]},'Tap to waist height, bounce once on court, then cushion the next tap.');
const ends=[],taps=[],unit=.185*1.17;
const grip=[(335-245)*unit,(499-353)*unit],radius=91*unit;
g.art.add(6);
g.cue(0,'Check both sides','Two racket lengths clear. Hold the face level and keep the tap low.','Set up');
let t=2.5,complete=0;
for(const [i,n] of [5,2,5,5,3,5].entries()){
  const face='Face '+(i%2+1);
  if(i)g.cue(t-1.3,'Turn the racket over','Switch faces even after a miss. Restart the contact count at zero.',i===1?'Other face':null);
  g.board(i?t-1.3:0,face+' · 0','Done '+complete);
  for(let j=1;j<=n;j++){
    taps.push(t);
    const caught=j===n&&n===5;
    g.strike(t,'A',{base:0,hit:6,contact:[grip[0]+radius,grip[1]],sample:()=>standing(6)},
      j<n?[194+grip[0]+radius,366,.65]:null,23,'feed','tap');
    g.board(t,face+' · '+j,'Done '+complete);
    if(i===0&&j===1)g.cue(t,'One court bounce','Tap up again after the floor bounce. Count racket contacts only.','Bounce');
    if(j===n){
      const end=t+(caught?.78:1.05);
      if(caught)g.end(end,223,366,'Catch');
      else g.land(end,317,367,'Loose');
      ends.push({end,caught});
      if(caught)complete++;
      g.board(end,caught?'Catch at 5':'Stop · retrieve','Done '+complete);
      g.cue(end,caught?'Five and catch':'Ball escaped',caught?'One completed sequence. Change face.':'Let it stop. Walk to collect, then change face. No credit for a partial run.',i===0?'Catch':i===1?'Stop':null);
      t=end+3.1;
    }else t+=1.35;
  }
}
g.board(t-.5,'Rest 20 s','4 complete');
g.cue(t-.5,'Six sequences','Three per face. Four were complete. Take 20 seconds before repeating.','Rest');
g.print([[0,'Leave space','One ball. Two racket lengths clear all around.'],
[2.62,'Tap gently','Tap upwards to about waist height. Stay in the service box.'],
[3.3,'Floor bounce','Let the ball touch the court once between racket contacts.'],
[7.94,'Catch at five','Only complete sequences count. Turn the face over.'],
[13.5,'Stop on escape','Wait, walk to collect, change face and restart from zero.'],
[t-4,'Six sequences','Three per face including misses. Take a 20-second rest.']]);
const d=g.finish(Math.ceil(t+4),{local:true,printKey:'Short path = upward tap     /     Ring = court bounce',
  caught:t=>ends.some(e=>e.end===t&&e.caught),hold:()=>0,
  poseAt:()=>standing(6),
  mountFeet(group,id,add,attrs){
    const masks=['M0 0H512V351H350L342 362L365 411V512H0Z','M342 363L350 351H512V486H367L365 411Z'];
    const root=add(group,'g');
    const parts=masks.map((path,i)=>{
      const clip=add(root,'clipPath',{id:'tap'+i});
      add(clip,'path',{d:path});
      return add(root,'use',{href:'#drill-p6','clip-path':'url(#tap'+i+')'});
    });
    return (state,body,x,y)=>{
      attrs(body,{display:'none'});
      attrs(root,{transform:'translate('+x+' '+y+') scale('+unit+') translate(-245 -499)'});
      attrs(parts[1],{transform:'translate(335 353) rotate('+state.angle+') scale(1 .52) rotate(-35) translate(-335 -353)'});
    };
  },
  position(list,i,t){
    const [s,id,[x,y,h],k]=list[i];
    if(!id)return {x,y,h};
    if(t<s)return {x,y,h:h+13*(1-clip(1+(t-s)/.65))};
    const [end,,[u,v,z]]=list[i+1],f=clip((t-s)/(end-s));
    if(k===.65){
      const a=f/.65,b=(f-.65)/.35;
      return {x,y,h:f<.65?h*(1-a)+4*27*a*(1-a):h*b+4*10*b*(1-b)};
    }
    return {x:mix(x,u,f),y:mix(y,v,f),h:mix(h,z,f)+4*18*f*(1-f)};
  }
});
for(const shot of d.shots)if(d.caught(shot[0]))shot[2][2]=45;
d.poseAt=t=>{
  const u=taps.map(s=>t-s).find(v=>v>=-.42&&v<=.56)??0;
  return {...standing(6),angle:-14*Math.sin(Math.PI*u/.55)};
};
export default d;