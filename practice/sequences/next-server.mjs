import { ease, clip } from '../drill-motion.mjs?v=advanced1';
import { standing } from './walk.mjs?v=a1a1';

// The new server wears pink. Hinge the original p31 racket arm at
// its shoulder. One transform drives the strings and the toss endpoint.
const angle=-59*Math.PI/180,unit=.17*1.17;
const contact=[(14+162*Math.cos(angle)+52*Math.sin(angle))*unit,
  (343-162*Math.sin(angle)+52*Math.cos(angle))*unit+5];
export function restartServe(g,t,id,via){
  g.strike(t,id,{base:30,hit:31,contact,sample:u=>({
    ...standing(31),servePhase:u,lift:5*(1-ease(Math.abs(u)/.31)),
    placement:()=> 'scale('+unit+') translate(-256 -497)'
  })},via,22,'serve','serve');
}
export function serverRig(g,id){
  return (parent,l,add,attrs)=>{
    if(l!==id)return;
    const figure=add(parent,'g');
    const parts=['M0 0H270V124L288 177L270 205V512H0Z M270 210H512V512H270Z',
      'M270 0H512V202H270L288 177L270 124Z'].map((path,i)=>{
        const mask=add(figure,'clipPath',{id:'serve-arm-'+i});
        add(mask,'path',{d:path});
        return add(figure,'use',{href:'#drill-p31','clip-path':'url(#serve-arm-'+i+')'});
      });
    return (state,body,x,y)=>{
      const u=state.servePhase;
      attrs(body,{display:u===undefined?'inline':'none'});
      attrs(figure,{display:u===undefined?'none':'inline'});
      if(u===undefined)return;
      const turn=-59*ease((u+.58)/.58)+76*ease(u/.53);
      attrs(figure,{transform:'translate('+x+' '+(y-state.lift)+') scale('+unit+') translate(-256 -497)'});
      attrs(parts[1],{transform:'rotate('+turn+' 270 154)'});
    };
  };
}