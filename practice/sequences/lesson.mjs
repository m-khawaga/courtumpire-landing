// A guide compiles to the existing define()/makeScene contract. Every value is
// indexed by court time, including changes of ends, so seeking needs no replay.
import { define } from './define.mjs?v=a1a1';
import { clip, mix, ease, pos } from '../drill-motion.mjs?v=advanced1';
import { tealBackhand, blueBackhand } from './strokes.mjs?v=advanced1';
import { walk, standing, mountFeet } from './walk.mjs?v=a1a1';

export const edge = y => 106 - (y-96)*29/366;
export const singles = (x,y) => y>=96 && y<=462 && x>=edge(y) && x<=440-edge(y);
export const deep = (x,y) => singles(x,y) && (y<=181 || y>=377);
export const box = (x,y) => singles(x,y) && y>=181 && y<=377;
export const legalServe = (x,y,ad) => box(x,y) && y<=279 && (ad ? x>=220 : x<=220);
export const sec = t => Math.round(t*1000)/1000;
const latest = (list,t) => list.findLast(e=>e[0]<=t);
const order = (a,b) => a[0]-b[0];

// Base, hitting pose and string centre, all on the original 512-unit canvas.
const extra = {
  25:[269,494,.196],26:[264,494,.162],28:[257,497,.16],29:[257,497,.16],
  30:[256,500,.17],31:[256,497,.17]
};
const faces = {
  teal:[[28,29,51,158],[0,1,438,270]],
  blue:[[3,4,71,235]],
  pink:[[10,13,64,261],[30,31,432,102]],
  orange:[null,[9,11,454,129]]
};
const centres = {1:[215,505,.196],4:[247,490,.16],11:[191,470,.18],
  12:[275,486,.16],13:[268,486,.159],...extra};
function identity(colour,y) {
  return faces[colour][Number(y>279)] || faces[colour].find(Boolean);
}
function action(colour,y,style) {
  let [base,hit,x,v]=identity(colour,y);
  if(style==='serve') return {base,hit:2,contact:[24.453,108.48]};
  if(style==='back' && base===0) return {...tealBackhand,base,hit:19};
  if(style==='back' && base===3) return {...blueBackhand,base,hit:20};
  if(style==='volley'){
    if(base===0) [hit,x,v]=[25,365,284];
    if(base===3) [hit,x,v]=[26,139,281];
    if(base===10) [hit,x,v]=[12,110,94];
  }
  const [u,w,z]=centres[hit];
  return {base,hit,contact:[(x-u)*1.17*z,(w-v)*1.17*z]};
}
function placement(id) {
  const [x,y,z]=extra[id] || centres[id] || ({0:[269,506,.196],3:[264,489,.16]})[id];
  return 'scale('+z*1.17+') translate('+-x+' '+-y+')';
}
function pose(a,t) {
  if(a.sample)return a.sample(t,0,1);
  const {base,hit}=a;
  const keys=hit===2 ? [[-1.32,7],[-.16,2],[.18,8],[.72,0]]:
    [[-.28,hit],[.32,base===0 && hit===1?8:base===3 && hit===4?5:base],[.68,base]];
  const i=keys.findLastIndex(([at])=>t>=at-.06);
  const state=standing(i<0?base:keys[i][1]);
  if(i>=0){
    state.previous=i?keys[i-1][1]:base;
    state.alpha=ease((t-keys[i][0]+.06)/.12);
  }
  if(extra[base]||hit===25||hit===26)state.placement=placement;
  const load=Math.sin(Math.PI*clip((t+.72)/.66));
  state.stretch=1-.045*load;
  state.tilt=(a.contact[0]>0?1:-1)*(3*load-3*Math.sin(Math.PI*clip((t-.05)/.64)));
  if(hit===2)state.lift=6*(1-ease(Math.abs(t)/.28));
  return state;
}
export function guide(start, summary, colours=['teal','blue','pink','orange']) {
  const ids=Object.keys(start), cast=Object.fromEntries(ids.map((id,i)=>[id,colours[i]]));
  const keys={}, art=new Set(), hits=[], actions=[], cues=[], labels=[], moves=[], zones=[], rounds=[], panels=[];
  const set=(t,points)=>{
    for(const [id,p] of Object.entries(points)){
      (keys[id]??=[]).push([sec(t),p]);
      art.add(identity(cast[id],p[1])[0]);
    }
  };
  set(0,start);
  function move(t,end,id,x,y,arrow=false){
    const from=keys[id].at(-1)[1];
    if(arrow)moves.push([t,end,from[0],from[1]-7,x,y-7]);
    keys[id].push([t,from],[end,[x,y],true]);
    art.add(identity(cast[id],y)[0]);
  }
  function at(t,id){
    const list=keys[id],k=list.findLastIndex(([s])=>s<=t);
    const [s,a]=list[k],next=list[k+1];
    if(!next?.[2])return a;
    const [end,b]=next,f=(t-s)/(end-s);
    return [mix(a[0],b[0],ease(f)),mix(a[1],b[1],ease(f)),null,f,b[0]-a[0],b[1]-a[1]];
  }
  function locate(t){
    const roster=rounds.find(([s,e])=>s<=t&&t<e);
    return Object.fromEntries(ids.map((id,i)=>{
      const slot=roster?.[5]?.indexOf(id)??i;
      const [x,y,b]=roster ? [ids.length===1?220:slot%2?308:132,slot<2?170:454] : at(t,id);
      const sign=x<80?1:x>360?-1:identity(cast[id],y)[0]===3||y<279?1:-1;
      return [id,[x,y,b||[sign*47,-41]]];
    }));
  }
  function hit(t,id,style='drive',via=null,arc=43,feed=null) {
    const [,y]=at(t,id), a=action(cast[id],y,style);
    return strike(t,id,a,via,arc,feed,style);
  }
  function strike(t,id,a,via,arc,feed,style){
    const event={...a,via,style};
    actions.push([sec(t),id,event]);
    art.add(a.hit);art.add(a.base);
    if(a.hit===2){art.add(7);art.add(8)}
    if(a.hit===1)art.add(8);
    if(a.hit===4)art.add(5);
    hits.push([sec(t),id,via ? via[2]??.69 : 0,feed,arc,null,event]);
    return event;
  }
  function end(t,x,y,reason='Dead ball'){
    hits.push([sec(t),'',x,y,reason]);
  }
  function land(t,x,y,reason='Landing'){
    hits.at(-1)[2]=1;
    end(t,x,y,reason);
  }
  function position(list,i,t){
    const [time,id,a,k,type,arc,e]=list[i],next=list[i+1];
    if(!id)return pos(list,i,t);
    if(t<time){
      if(t<time-1.2 && time===list[0][0] && type!=='serve'){
        const [x,y]=at(t,id);
        return {x:x+e.contact[0]-(type==='drop'?Math.sign(e.contact[0])*20:12),y,h:type==='drop'?39:43};
      }
      const f=clip(1+(t-time)/1.2);
      if(type==='serve')return {x:mix(a[0]-36,a[0],f),y:a[1],h:mix(87,a[2],f)+132*f*(1-f)};
      if(type==='drop')return {x:a[0]-Math.sign(e.contact[0])*20*(1-f),y:a[1],
        h:f<.55?39*(1-(f/.55)**2):a[2]*Math.sin((f-.55)*Math.PI/.9)};
      return {x:a[0]-12*(1-f),y:a[1],h:mix(43,a[2],f)};
    }
    if(!next||!e.via||k===1)return pos(list,i,t);
    const f=clip((t-time)/(next[0]-time)),before=f<k;
    const u=before?f/k:(f-k)/(1-k),[x,y]=e.via,b=next[2];
    return before?{x:mix(a[0],x,u),y:mix(a[1],y,u),h:a[2]*(1-u)+4*arc*u*(1-u)}:
      {x:mix(x,b[0],u),y:mix(y,b[1],u),h:b[2]*u+4*(b[2]?18:21)*u*(1-u)};
  }
  function poseAt(t,id){
    const [x,y,,f,dx,dy]=at(t,id);
    const base=identity(cast[id],y)[0], state=standing(base);
    if(extra[base])state.placement=placement;
    if(f!==undefined){
      const steps=Math.max(2,Math.ceil(Math.hypot(dx,dy)/24));
      const step=walk(0,dx,f,steps);
      if(base===0&&id==='A'||base===30&&id==='C')state.step=step;
      else {state.stretch=1-.024*step.rise/3.6;state.tilt=(dx>=0?1:-1)*step.rise*.78}
      return state;
    }
    const event=actions.find(([s,l,a])=>l===id&&t>=s-(a.hit===2?1.4:.77)&&t<=s+.74);
    return event?pose(event[2],t-event[0]):state;
  }
  function cue(t,title,text,chapter){cues.push([sec(t),title,text,null,chapter])}
  function board(t,left,right){labels.push([sec(t),left,right])}
  function panel(t,title,note){panels.push([sec(t),title,note])}
  function change(t,heading,title,sub,span=3,slots){
    rounds.push([t,t+span,heading,title,sub,slots]);
  }
  function finish(duration,options={}){
    for(const k of Object.values(keys))k.sort(order);
    cues.sort(order);labels.sort(order);hits.sort(order);panels.sort(order);
    const d=define({duration,summary,customTarget:true,panels,art:[...art],hits,cues,zones,moves,rounds,
      roleMap:cast,locate,poseAt,position,ledger:labels,guide:true,
      mountFeet:(g,id,...args)=>((id==='A'&&art.has(0))||(id==='C'&&art.has(30)))?mountFeet(g,id,...args):null,
      status:t=>latest(labels,t)[1],result:t=>latest(labels,t)[2],...options});
    return d;
  }
  // A leg ends either at the next player's strings or at a terminal landing.
  // Optional entries override the bounce point (null means a volley).
  function rally(t,letters,target,{gap=1.65,feed='drop',via=[],style=[],arc=[],onHit}={}){
    const events=[];
    for(const [i,id] of [...letters].entries()){
      const time=sec(t+i*gap);
      const a=hit(time,id,style[i]??(i && via[i-1]===null?'volley':'drive'),via[i],arc[i]??43,i?null:feed);
      const [x,y]=at(time,id);
      const point=[x+a.contact[0],y];
      if(i && via[i-1]===undefined){
        const prev=events.at(-1);
        prev.a.via=[mix(prev.point[0],point[0],.78),mix(y,279,.31),.69];
        hits.at(-2)[2]=.69;
      }
      events.push({time,point,a,id});
      onHit?.(time,id,i);
    }
    const last=events.at(-1);
    const stop=sec(last.time+gap);
    land(stop,...target);
    return stop;
  }
  function print(rows){for(const row of rows)panel(...row)}
  function second(t,[x,y]){
    const [start,,,,,,a]=hits.at(-2);
    hits.at(-2)[2]=(t-start)/(t+.7-start);
    a.via=[x,y];
    hits.pop();
    end(t+.7,x,y+(y>279?21:-21),'Second bounce');
  }
  return {second,rally,print,hit,strike,set,move,at,end,land,position,poseAt,art,cue,board,panel,change,finish,moves,zones,actions,hits};
}