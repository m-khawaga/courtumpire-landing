import { guide, singles } from './lesson.mjs?v=b1';

const g=guide({A:[183,475],B:[158,94],C:[315,94]},'Solo can use both doubles alleys. The pair must keep the ball inside singles.');
g.zones.push([0,44,72,100,31,76],[0,44,337,100,31,76],[0,44,89,387,262,70]);
g.cue(0,'One against two','A drop-feeds. B and C call so just one racket takes each ball.','Widths');
let solo=0,pair=0;
for(const [i,t] of [3,12,21,30,42].entries()){
  const change=i===4,who=change?'C':'A',partner=i%2?'C':'B';
  if(change){solo=pair=0;g.set(38.9,{C:[185,475],A:[158,94],B:[310,94]})}
  const order=change?'CA':['ABA','AC','AB','ACA'][i];
  const [x,y]=[[355,130],[55,420],[253,430],[383,135],[64,421]][i];
  g.board(change?38.9:i?t-1.6:0,'Point '+(i%4+1),'Solo '+solo+' · Pair '+pair);
  g.cue(t-.25,change?'C starts solo':who+' starts','One bounce. '+(change?'A':partner)+' calls mine. The other player stays clear.',change?'Restart':i===1?'Narrow reply':null);
  const end=g.rally(t,order,[x,y]);
  const fromSolo=order.at(-1)===who;
  const good=fromSolo?x>=68&&x<=372&&y>=96:singles(x,y);
  if(good)g.second(end,[x,y]);
  const won=fromSolo===good;
  solo+=+won;pair+=+!won;
  g.board(end+(good?.7:0),won?'Solo +1':'Pair +1','Solo '+solo+' · Pair '+pair);
  g.cue(end+(good?.7:0),good?(fromSolo?'Alley winner':'In singles'):won?'Outside singles':'Outside doubles',
    good?'Two bounces end the point. Use the width allowed to your side.':'The boundary depends on who hit. Let the ball stop.',!i?'Alley':null);
}
g.change(35.9,'AFTER FOUR POINTS','C plays solo','A takes B · B takes C');
g.cue(35.9,'Change jobs on a dead ball','Walk round the posts. Reset the score. Compare four-point solo rounds.','Rotate');
g.print([[0,'Two widths','A can use the alleys. B and C must reply inside singles.'],
[3.1,'Drop-feed','A starts every point of this round. Allow one bounce.'],
[4.72,'One voice','B calls and takes the ball. C stays clear.'],
[6.4,'Use width','A wins with an untouched ball in the doubles alley.'],
[13.8,'Narrow reply','C plays outside singles. Solo earns this point.'],
[42.1,'C starts','After four reset the score. A takes B, B takes C and C plays solo.']]);
export default g.finish(49);