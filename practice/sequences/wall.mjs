import { guide, sec } from './lesson.mjs?v=b1';

export function wall(volley,panels){
  const y=volley?354:445;
  const g=guide({A:[200,y]},volley?'Block the rebound before it drops. Aim for three volleys, then five.':
    'Use a permitted wall. Aim above the line and let every rebound bounce once.');
  g.cue(0,'Check the practice area',volley?'Start about three metres away or farther. Keep your swing short.':'Leave enough room for a comfortable one-bounce return.','Wall');
  g.cue(2.4,'Feed above the line',volley?'Send one gentle feed into the shaded area. Leave the feed out of the count.':'Drop-feed above the marked line. Count only the controlled returns.','Feed');
  let t=3,best=0;
  const segments=[];
  const lengths=volley?[3,5,1,2,1,1]:[2,3,1,2,1,1];
  for(const [i,n] of lengths.entries()){
    if(i)g.cue(t-1.6,i===5?'Next group':('Sequence '+(i+1)),
      i===5&&volley?'Change the starting face. Block before the bounce.':'Clear the dead ball, then restart from zero.',i===1?'Restart':i===5?'Next five':null);
    g.board(i?t-1.6:0,'Run '+(i%5+1),volley?'0 volleys':'0 · Best '+best);
    const gap=volley?1.67:2.55;
    for(let j=0;j<=n;j++){
      const side=i===5&&volley;
      const style=side?'back':volley?'volley':'drive';
      g.hit(t,'A',style,null,18,j?null:volley?'feed':'drop');
      const impact=sec(t+gap*.42);
      segments.push([impact,side?164:218+10*(j%3),volley?64:78,j===n]);
      if(j){
        best=Math.max(best,j);
        g.board(impact,'Run '+(i%5+1),volley?j+(j===1?' volley':' volleys'):j+' · Best '+best);
      }
      if(!i&&!j)g.cue(impact,'Read the rebound',volley?'Keep the racket quiet. Meet it before the floor.':'Give it one floor bounce, then send it back above the line.','Rebound');
      if(j===n){
        g.cue(impact+.29,volley?'Leave the wide ball':'Second bounce ends it',
          'Do not chase. Let it stop, then walk to retrieve.',!i?'Stop':null);
        g.end(sec(t+gap+.32),volley?372:301,volley?354:467,'Stop');
      }
      t=sec(t+gap);
    }
    if(i===4){
      g.cue(t+1,'Rest 30 seconds','Five sequences done. Take the full rest before restarting. Time condensed here.','Rest');
      g.board(t+1,'Rest 30 s',volley?'5 sequences':'Best '+best);
      t+=3.5;
    }
    t+=3.4;
  }
  g.print(panels);
  const d=g.finish(Math.ceil(t+1),{wall:true,printKey:'Shading = wall target     /     Arrow = flight     /     Ring = floor bounce',
    mountGuides(svg,add,attrs){
      for(const path of svg.querySelectorAll(':scope > path'))path.remove();
      const wall=add(svg,'g',{'data-wall':''});
      add(wall,'path',{d:'M24 226H416L440 465H0Z',fill:'#087b75',stroke:'#e9fff7'});
      add(wall,'rect',{x:24,y:51,width:392,height:175,rx:5,fill:'#24516a',stroke:'#8eb0bf','stroke-width':3});
      add(wall,'rect',{x:105,y:100,width:230,height:71,rx:5,fill:'url(#drill-hatch)',stroke:'#fff','stroke-width':2});
      add(wall,'path',{d:'M24 192H416',stroke:'#fff','stroke-width':3});
      const heading=add(wall,'text',{x:220,y:32,'text-anchor':'middle',fill:'#fff','font-size':18});
      heading.textContent='PRACTICE WALL';
      const spot=add(wall,'circle',{r:16,fill:'none',stroke:'#f0ff47','stroke-width':3});
      return time=>{
        const [when,x,h]=segments.findLast(([s])=>s<=time)??[-1,0,0];
        attrs(spot,{cx:x,cy:226-h,opacity:1-Math.min(1,(time-when)/.35)});
      };
    }
  });
  // Impact is a direction change, never a hitter or a floor bounce.
  let index=0;
  d.shots=d.shots.flatMap(s=>{
    if(!s[1])return [s];
    const [time,x,h,final]=segments[index++];
    const via=volley?null:[final?269:245,final?354:377,.61];
    return [s,[time,'wall',[x,226,h],volley?(final?1:0):.61,null,16,{via}]];
  });
  return d;
}