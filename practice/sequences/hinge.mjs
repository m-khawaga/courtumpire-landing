// Pivot a cut-out of the original 512-unit sprite, with the feet left in
// the unrotated layer. Also used for the tossing hand and racket calibration.
export function hinge(parent,add,attrs,pose,origin,pivot,paths){
  const rig=add(parent,'g');
  const parts=paths.map((path,i)=>{
    const id='hinge-'+pose+'-'+i;
    const mask=add(rig,'clipPath',{id});
    add(mask,'path',{d:path});
    return add(rig,'use',{href:'#drill-p'+pose,'clip-path':'url(#'+id+')'});
  });
  const [u,v,z]=origin,[cx,cy]=pivot;
  return (body,x,y,angle)=>{
    const visible=angle!==undefined;
    attrs(body,{display:visible?'none':'inline'});
    attrs(rig,{display:visible?'inline':'none'});
    if(!visible)return;
    attrs(rig,{transform:'translate('+x+' '+y+') scale('+z*1.17+') translate('+-u+' '+-v+')'});
    attrs(parts[1],{transform:'rotate('+angle+' '+cx+' '+cy+')'});
  };
}
export function rotate([x,y],[u,v],degrees){
  const a=degrees*Math.PI/180;
  return [u+(x-u)*Math.cos(a)-(y-v)*Math.sin(a),v+(x-u)*Math.sin(a)+(y-v)*Math.cos(a)];
}