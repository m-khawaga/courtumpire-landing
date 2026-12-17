import { guide, box } from './lesson.mjs?v=b1';

const g=guide({A:[155,392],B:[255,166]},'Allow one bounce. Both opposite service boxes count. Play six points and change ends.');
g.zones.push([0,72,100,182,240,94],[0,72,91,282,258,94]);
g.cue(0,'Two boxes at each end','Use soft angles inside singles width. Each shot must bounce once before a hit.','Boxes');
let a=0,b=0;
for(const [i,t] of [3,14,24,34,44,54,67].entries()){
  const [order,x,y]=[['ABA',116,235],['BA',245,158],['AB',289,339],['BAB',306,332],
    ['ABA',311,239],['BA',61,221],['AB',161,332]][i];
  const early=i===2;
  if(i===6)a=b=0;
  g.board(i===6?63.5:i?t-1.6:0,'Point '+(i%6+1),'A '+a+' · B '+b);
  g.cue(t-.4,order[0]+' drop-feeds',early?'Watch B take the ball too soon.':'Either opposite box. Let it bounce before you play.',i===1?'Alternate':early?'Volley fault':null);
  const end=g.rally(t,order,[x,y],{gap:1.55,via:early?[null]:[]});
  if(i===6)g.second(end,[x,y]);
  const legal=!early&&box(x,y);
  if(legal&&i!==6)g.second(end,[x,y]);
  const award=early?t+1.55:end+(legal?.7:0);
  const winner=(order.at(-1)==='A')===legal?'A':'B';
  if(winner==='A')a++;else b++;
  g.board(award,winner+' +1','A '+a+' · B '+b);
  g.cue(award,early?'Volley loses the point':legal?'Second bounce':y<181?'Beyond the service line':'Outside singles',
    early?'Stop on contact. The bounce is compulsory.':'One point. Retrieve only when safe, then change feeder.',!i?'Angle':null);
}
g.change(59.5,'SIX POINTS · DRAW','3 – 3','Change ends',4);
g.cue(59.5,'Pause and walk round','Keep the ball dead. The view follows A to the new end.','Change ends');
g.cue(64,'A starts again','Six more points. When time runs out, finish the point in play.','Restart');
g.print([[0,'Short court','Stand outside the service lines. Play in either shaded box opposite.'],
[3.1,'Drop-feed','A starts. Let every shot bounce once before hitting.'],
[6.15,'Open the angle','Find space with touch. A second bounce ends the point.'],
[15.6,'Too deep','B feeds next. A loses this point beyond the service line.'],
[25.55,'No volleys','B hits too early. Point to A, even if the volley lands in.'],
[67.1,'Change ends','After six points pause and walk round. A starts again in this view.']]);
export default g.finish(73);