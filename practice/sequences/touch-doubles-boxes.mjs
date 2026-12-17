import { guide,box } from './lesson.mjs?v=b1';

const g=guide({A:[107,393],B:[244,393],C:[173,167],D:[330,167]},
  'Call early, allow one bounce and defend separate halves. Eight points per partnership.',
  ['teal','orange','blue','pink']);
g.zones.push([0,88,100,182,240,94],[0,88,91,282,258,94]);
g.cue(0,'AB against CD','One bounce. No volleys. Use only the two shaded service boxes at each end.','Boxes');
let left=0,right=0;
for(const [i,t] of [3,13,22,31,40,49,58,67,81].entries()){
  const swap=i===8,order=swap?'ADC':['ACB','CBD','BD','DA','AD','CB','BC','DB'][i];
  const [x,y]=[[311,218],[125,328],[160,397],[245,157],[316,318],[62,229],[213,404],[118,229],[185,321]][i];
  const caller=order[1],team=swap?'AC':'AB',other=swap?'BD':'CD';
  if(swap){
    g.set(78,{A:[177,164],C:[320,164],B:[245,392,[46,-41]],D:[107,392]});
    left=right=0;
  }
  g.board(swap?78:i?t-1.6:0,'Point '+(i%8+1),team+' '+left+' · '+right+' '+other);
  if(swap)g.cue(84.1,'C finds the gap','D returns across to C. Watch the second bounce between B and D.');
  g.cue(t-.4,order[0]+' feeds next','Feed A → C → B → D. Call before the bounce and keep one half each.',i===1?'Feed order':swap?'Restart':null);
  g.cue(t+.4,caller+' calls mine','Partner holds the other half. Keep the shot gentle and leave room.',!i?'Cover':null);
  const end=g.rally(t,order,[x,y],{gap:1.55});
  const legal=box(x,y);
  if(legal)g.second(end,[x,y]);
  const won=team.includes(order.at(-1))===legal;
  left+=+won;right+=+!won;
  const award=end+(legal?.7:0);
  g.board(award,(won?team:other)+' +1',team+' '+left+' · '+right+' '+other);
  g.cue(award,legal?'Second bounce':'Outside the boxes','One point. Both pairs stop and clear the ball before the next feed.',i===2?'Miss':null);
}
g.change(74,'EIGHT POINTS · DRAW','AC v BD','4 – 4 · change teams',4,'ACBD');
g.cue(74,'Regroup on a dead ball','A joins C on the far side. D joins B near. Walk round the posts.','Change');
g.change(88,'SEVEN MORE POINTS','AD v BC','Next feeder A',5.1,'ADBC');
g.board(88,'After 16 points','Reset to 0 – 0');
g.cue(88,'After eight with AC and BD','Seven points later. Now A joins D, B joins C for the next eight. Finish the point at time.','Third teams');
g.print([[0,'Compact court','AB face CD. Use only service boxes. Leave space between partners.'],
[3.1,'Gentle feed','A starts. Change feeder every point in order A, C, B, D.'],
[4.6,'One bounce','C calls early. D protects the other half. A volley loses the point.'],
[6.15,'Soft angle','B finds space. A second bounce wins this rally.'],
[23.59,'Too deep','A first bounce beyond the service line loses the point.'],
[84.2,'New partners','AC face BD. A feeds, D returns, C finds the gap. After eight more: AD v BC.']]);
export default g.finish(93);