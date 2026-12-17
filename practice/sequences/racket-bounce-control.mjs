import { guide } from './lesson.mjs?v=b1';
import { standing, mountFeet } from './walk.mjs?v=a1a1';
import { clip, mix, ease } from '../drill-motion.mjs?v=advanced1';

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
      ends.push({end,caught,side:i%2? -1:1});
      if(!caught){
        g.move(end+1,end+2.9,'A',286,366,true);
        g.move(end+3.45,end+5.4,'A',194,366,true);
      }
      if(caught)complete++;
      g.board(end,caught?'Catch at 5':'Stop · retrieve','Done '+complete);
      g.cue(end,caught?'Five and catch':'Ball escaped',caught?'One completed sequence. Change face.':'Let it stop. Walk to collect, then change face. No credit for a partial run.',i===0?'Catch':i===1?'Stop':null);
      t=end+(caught?3.1:7);
    }else t+=1.35;
  }
}
g.board(t-.5,'Rest 20 s','4 complete');
g.cue(t-.5,'Six sequences','Three per face. Four were complete. Take 20 seconds before repeating.','Rest');
g.print([[0,'Leave space','One ball. Two racket lengths clear all around.'],
[2.62,'Tap gently','Tap upwards to about waist height. Stay in the service box.'],
[3.3,'Floor bounce','Let the ball touch the court once between racket contacts.'],
[8.86,'Catch at five','Catch in the free hand. Only a full set counts.'],
[14.9,'Stop on escape','Walk to collect. Turn the racket over even after a miss.'],
[t-5.22,'Other face','Three sequences per face including misses. Rest for 20 seconds.']]);
const d=g.finish(Math.ceil(t+4),{local:true,printKey:'Short path = upward tap     /     Ring = court bounce',
  caught:t=>ends.some(e=>e.end===t&&e.caught),hold:t=>ends.find(e=>e.end===t)?.caught?1.12:3.26,
  mountFeet(group,id,add,attrs){
    const walk=mountFeet(group,id,add,attrs);
    const masks=['M0 0H512V351H350L342 362L365 411V512H0Z','M342 363L350 351H512V486H367L365 411Z'];
    const root=add(group,'g');
    const parts=masks.map((path,i)=>{
      const clip=add(root,'clipPath',{id:'tap'+i});
      add(clip,'path',{d:path});
      return add(root,'use',{href:'#drill-p6','clip-path':'url(#tap'+i+')'});
    });
    // A small grip-side mark rolls edge-on with the strings, then underneath.
    const tape=add(root,'path',{d:'M399 333Q427 303 456 335',fill:'none',stroke:'#eeff68','stroke-width':13,'stroke-linecap':'round'});
    return (state,body,x,y)=>{
      walk(state,body,x,y);
      attrs(root,{display:state.step?'none':'inline'});
      if(state.step)return;
      attrs(body,{display:'none'});
      attrs(root,{transform:'translate('+x+' '+y+') scale('+unit+') translate(-245 -499)'});
      // The frame has finite thickness even when the strings are edge-on.
      const thickness=Math.max(.18,.58*Math.abs(state.face));
      const grip='translate(335 353) rotate('+state.angle+') scale(1 '+(state.face<0?-thickness:thickness)+') ';
      attrs(parts[1],{transform:grip+'rotate(-35) translate(-335 -353)'});
      attrs(tape,{transform:grip+'translate(-335 -353)'});
    };
  },
  position(list,i,t){
    const [s,id,[x,y,h],k]=list[i];
    if(!id){
      const dt=t-s;
      if(d.caught(s))return {x,y,h};
      return {x,y,h:38*ease((dt-2.9)/.35)};
    }
    if(t<s){
      const drop=clip(1+(t-s)/.55);
      return {x:mix(223,x,drop),y,h:mix(45,h,drop*drop)};
    }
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
  const stance=g.poseAt(t,'A');
  if(stance.step)return stance;
  const previous=ends.findLast(e=>e.end<=t);
  const turn=previous?ease((t-previous.end-(previous.caught ? .91:5.42))/.94):0;
  const face=previous?previous.side*Math.cos(turn*Math.PI):1;
  const u=taps.map(s=>t-s).find(v=>v>=-.42&&v<=.56)??0;
  return {...standing(6),face,angle:-11*Math.sin(Math.PI*u/.55)-(42-5*face)*Math.sin(Math.PI*turn)};
};
export default d;