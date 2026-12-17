import { guide, deep } from './lesson.mjs?v=b1';

const g=guide({A:[220,475],B:[248,183]},'Turn towards the feed. Lob deep and recover as the feeder lets it land.');
g.zones.push([0,57,108,99,224,79],[57,70,88,381,264,78]);
g.cue(0,'B feeds one corner','A starts behind the baseline. Turn and move, never run backwards.','Feed');
let depth=0,home=0;
for(const [i,t] of [3,12,21,30,39,48,60].entries()){
  const swap=i===6,right=i%2===0,def=swap?'B':'A',feed=swap?'A':'B';
  if(swap){depth=home=0;g.set(57,{A:[178,379],B:[220,93]})}
  const x=right?295:140, y=swap?411:i===1||i===4?204:133;
  const start=swap?93:475;
  g.board(swap?57.5:i?t-1.6:0,def+' · '+(i%6+1)+'/6',depth+' deep · '+home+' home');
  g.hit(t,feed,'drive',[x,swap?145:411,.71],55,'feed');
  g.move(t-.1,t+1.66,def,right?266:174,start,true);
  g.hit(t+2.5,def,right!==swap?'drive':'back',null,111);
  g.land(t+5,swap?170:190,y);
  g.move(t+3.26,t+4.94,def,220,start,true);
  if(i)g.cue(t-1.6,feed+' feeds '+(right?'right':'left'),'Wait until retrieval is over. Change the fed corner every time.',swap?'Restart':i===1?'Other corner':null);
  g.cue(t+2,def+' lifts after one bounce',feed+' lets it land. No smash. Recover towards centre during the high flight.',i===0?'Lob':null);
  const inT=deep(swap?170:190,y);
  depth+=Number(inT);
  home+=Number(g.at(t+5,def)[0]===220);
  g.board(t+5,inT?'Deep + home':'Short · home',depth+' + '+home+' = '+(depth+home));
  g.cue(t+5,inT?'Deep and balanced':'Short but balanced','End at the bounce. Retrieve only after it stops. Walk back before feeding.');
}
g.change(54.5,'AFTER SIX · 10 / 12','Swap jobs','A feeds · B defends');
g.cue(54.5,'Change on a dead ball','Walk to the new positions. The target switches to the near backcourt.','Rotate');
g.print([[0,'One ball','B starts near the service line. A defends the near baseline.'],
[3.1,'Gentle feed','Alternate corners. A turns towards this ball and lets it bounce.'],
[5.7,'Lift deep','Aim behind the far service line. B never smashes the lob.'],
[7.1,'Regain centre','Move towards centre while the ball travels. Let it land.'],
[14.7,'Other side','Short lob here. Balanced recovery still earns its point.'],
[60.1,'Swap after six','Retrieve only on a dead ball. A feeds, B now lobs.']]);
export default g.finish(69);