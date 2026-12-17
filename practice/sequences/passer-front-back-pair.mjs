import { guide, singles } from './lesson.mjs?v=b1';

const g=guide({A:[183,475],B:[172,218],C:[304,94]},
  'Use singles width against a staggered pair. Pass with placement and no lobs.');
g.zones.push([0,47,193,111,66,100]);
g.cue(0,'Find the gap','C drop-feeds. B guards the front left. Use singles width for both teams.','Set up');
let solo=0,pair=0;
for(const [i,t] of [3,12,22,32,45].entries()){
  const swap=i===4;
  if(swap){g.set(42,{A:[173,214],B:[306,94],C:[186,475]});solo=pair=0}
  const order=['CA','CAB','CA','CAC','BC'][i];
  const [x,y]=[[240,138],[147,412],[382,149],[52,391],[253,137]][i];
  g.board(swap?42:i?t-1.5:0,'Point '+(i%4+1),'Solo '+solo+' · Pair '+pair);
  const stop=g.rally(t,order,[x,y],{gap:1.75,via:i===1?[undefined,null]:[]});
  if(i===1)g.move(t+1.6,t+2.62,'C',237,94,true);
  if(i===1)g.move(t+5.9,t+7.55,'C',304,94);
  g.cue(t-.85,order[0]+' feeds',i===1?'B calls mine and intercepts within reach. C covers behind.':'One bounce, then choose a low passing lane away from the net player.',i===1?'Intercept':swap?'Restart':i===0?'Pass':null);
  if(i===1)g.board(t+2.1,'B: Mine!','C covers');
  const inside=singles(x,y);
  if(inside)g.second(stop,[x,y]);
  const win=(order.at(-1)===(swap?'C':'A'))===inside;
  solo+=+win;pair+=+!win;
  g.board(stop+(inside?.7:0),inside?'Two bounces':'Outside singles','Solo '+solo+' · Pair '+pair);
  g.cue(stop+(inside?.7:0),win?'Solo point':'Pair point','A lob loses the point here. Stop if partners risk a collision.',i===2?'Width':null);
}
g.change(39,'AFTER FOUR · SOLO 2','C plays solo','A front · B back');
g.cue(39,'Record the solo total','Walk around the posts and rotate. Mirror the stagger after all three roles.','Rotate');
g.print([[0,'Stagger','A uses singles width against B at net and C deep. No lobs.'],
[3.1,'C drop-feeds','Allow one bounce. Keep away from B’s body.'],
[4.9,'Find a lane','Pass beside B. The shaded gap is one option, not a required target.'],
[15.6,'B intercepts','B takes a comfortable volley. C covers behind.'],
[23.9,'Singles only','This ball goes wide. One point for the pair.'],
[45.1,'Rotate at four','Record the solo score. B feeds, C plays solo and A guards the net.']]);
export default g.finish(52);