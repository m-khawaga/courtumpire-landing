import {clip, ease, mix} from '../drill-motion.mjs?v=advanced1';

// A leading half step, alternating full steps, then bring the trailing
// shoe home. The supporting ankle stays fixed even during a backward seek.
export function walk(from, to, phase, steps = 9) {
  const clock = clip(phase) * steps;
  const i = Math.min(steps - 1, Math.floor(clock)), u = clock - i;
  const left = (to < from) === (i % 2 === 0);
  const a = i / (steps - 1);
  const b = mix(Math.max(0, i - 1), Math.min(steps - 1, i + 1), ease(u)) / (steps - 1);
  const offset = (to - from) * (b - a) * (left ? 1 : -1) / 2;
  return {x: mix(from, to, (a + b) / 2), left, offset, rise: 3.6 * Math.sin(Math.PI * u) ** 2};
}

export const standing = (pose = 0) => ({pose, alpha:1, flip:1, tilt:0, stretch:1, lift:0});

// Use the original rear ready pose. Overlap the three masks inside the
// navy shorts, with independent ankle and hip constraints in court units.
export function mountFeet(parent, letter, add, attrs) {
  const rig = add(parent,'g'), unit = 0.196 * 1.17, height = (506 - 352) * unit;
  const parts = [[0,0,512,356],[0,350,253,162],[253,350,259,162]].map(([x,y,width,h],i)=>{
    const id = 'step-' + letter + i;
    const mask = add(rig,'clipPath',{id});
    add(mask,'rect',{x,y,width,height:h});
    const group = add(rig,'g');
    add(group,'use',{href:'#drill-p0', 'clip-path':'url(#'+id+')',
      transform:'scale('+unit+') translate(-269 -352)'});
    return group;
  });
  return ({step},body,x,y)=>{
    attrs(body,{display:step?'none':'inline'});
    attrs(rig,{display:step?'inline':'none'});
    if (!step) return;
    const {rise,left,offset} = step, dip = 1.5 - rise * .28;
    attrs(rig,{transform:'translate('+x+' '+(y-height+dip)+')'});
    attrs(parts[0],{transform:'rotate('+(left?-1:1)*rise*.52+')'});
    for (const [part,dx,up] of [[parts[1],offset,left?rise:0],[parts[2],-offset,left?0:rise]]) {
      attrs(part,{transform:'matrix(1 0 '+ dx/height+' '+(1-(dip+up)/height)+' 0 0)'});
    }
  };
}
