import { guide, box } from './lesson.mjs?v=b1';

const g=guide({A:[220,475],B:[250,178]},'Reach the short feed on one bounce and stop in balance before the net.');
g.cue(0,'Feed short','B gives A time to approach the near deuce box. One ball only.','Feed');
let touch=0,stops=0;
for(const [i,t] of [3,13,23,33,43,53,66].entries()){
  const swap=i===6,right=i%2===0,def=swap?'B':'A',feed=swap?'A':'B';
  if(swap){touch=stops=0;g.set(63,{A:[166,380],B:[220,94]})}
  const x=right?154:285,y=swap?336:i===1||i===4?158:226;
  g.zones.push([i?t-2:0,t+5.25,right?103:223,swap?290:185,113,swap?82:59]);
  g.board(i?t-2:0,def+' · '+(i%6+1)+'/6',stops+' stop · '+touch+' hit');
  g.hit(t,feed,'drive',[swap?275:right?290:146,swap?222:338,.68],65,'feed');
  g.move(t-.15,t+2.3,def,right?250:182,swap?200:361,true);
  g.hit(t+3.1,def,right!==swap?'drive':'back',null,36);
  g.land(t+4.7,x,y);
  g.move(t+5.2,t+7.6,def,220,swap?94:475,true);
  if(i)g.cue(t-2,feed+' alternates sides','Reset behind the baseline. Wait until the hitter is ready.',swap?'Restart':i===1?'Ad box':null);
  stops+=Number(Math.abs(g.at(t+3.1,def)[1]-279)>60);
  g.cue(t+2.1,'Stop before the net','Stay balanced. Play softly across the net after one bounce.',i===0?'Touch':null);
  g.board(t+3.1,'Balance +1',stops+' stop · '+touch+' hit');
  const good=box(x,y)&&((x<220)===right);
  touch+=Number(good);
  g.board(t+4.7,good?'Box +1':'Long +0',stops+' + '+touch+' = '+(stops+touch));
  g.cue(t+4.7,good?'In the opposite box':'Past the service line','Stop on the first bounce. Walk back while the feeder clears the dead ball.');
}
g.change(61,'SIX FEEDS · 10 / 12','Trade roles','A feeds · B approaches');
g.cue(61,'Now change jobs','Complete the walking reset. Aim into the opposite near box.','Swap');
g.print([[0,'Allow time','A starts behind the baseline. B feeds from the service line.'],
[3.2,'Short and soft','Feed into the near deuce box. Move forward to the bounce.'],
[6.15,'Stop in balance','Reach after one bounce. Do not crowd the net.'],
[6.6,'Place softly','Aim into the shaded opposite box. End at first landing.'],
[16.2,'Alternate sides','This touch goes long. Keep the point for the balanced stop.'],
[66.1,'Change roles','After six, A feeds and B approaches. Reset between balls.']]);
export default g.finish(75);