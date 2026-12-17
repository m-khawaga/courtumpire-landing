import { guide, singles } from './lesson.mjs?v=b1';

const g=guide({A:[253,94],B:[134,359],C:[266,360, [54,-41]]},
  'Choose one voice and one racket. Stop both partners if responsibility is unclear.',
  ['teal','orange','pink']);
g.zones.push([0,60,172,99,96,79]);
g.cue(0,'Agree responsibility','The nearer partner calls first. A feeds gently, just left or right of centre.','Agree');
let score=0;
for(const [i,t] of [3,11,19,27,35,43,55].entries()){
  const swap=i===6,right=i%2===1,caller=right?'C':swap?'A':'B',other=right?'B':swap?'B':'C';
  if(swap){
    score=0;
    g.set(52,{A:[168,358],B:[270,359,[58,-40]],C:[254,94]});
  }
  g.hit(t,swap?'C':'A','drive',null,36,'feed');
  g.board(swap?52:i?t-1.6:0,'Feed '+(i%6+1),score+' / 6');
  if(i===2){
    g.land(t+2.1,205,340);
    g.board(t+.9,'STOP · no call','No swing');
    g.cue(t+.9,'No call, both stop','Let it bounce. No swing, no point. Clear the ball without crossing rackets.','Stop');
    g.board(t+2.1,'No point',score+' / 6');
    continue;
  }
  g.board(t+.65,caller+': Mine!',other+' covers');
  g.cue(t+.65,caller+' calls early',other+' gives space and covers. Volley safely into the central backcourt.',i===0?'Left':i===1?'Right':null);
  const x=g.at(t,caller)[0],y=g.at(t,caller)[1];
  g.move(t+.72,t+1.48,caller,right?213:swap?177:146,y,true);
  g.hit(t+2,caller,'volley');
  const aim=right?240:209;
  g.land(t+3.8,aim,143);
  score+=+singles(aim,143);
  g.board(t+3.8,'Safe volley',score+' / 6');
  g.move(t+4.4,t+5.7,caller,x,y);
}
g.change(49,'AFTER SIX · 5 / 6','C feeds','A left · B right');
g.cue(49,'Rotate on a dead ball','A takes B, B takes C. C walks around to feed. Reset the score.','Rotate');
g.cue(53,'New middle pair','Wait until A and B have space before C starts.','Restart');
g.print([[0,'Agree the call','A faces B and C. Nearest to the feed line calls first.'],
[3.85,'Left of centre','B calls mine. C stays clear. Only B takes this volley.'],
[5.15,'One safe volley','Aim centrally. A clear call and one safe in-court volley earn one.'],
[13.1,'Right of centre','Now C volleys, B protects the other half.'],
[20.3,'No call','Both stop. Do not swing or chase. No point, no penalty.'],
[55.1,'After six','C takes the feed, A and B share the middle.']]);
export default g.finish(62);