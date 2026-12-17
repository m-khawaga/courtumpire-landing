import { guide, singles } from './lesson.mjs?v=b1';

const g=guide({A:[172,474],B:[250,94],C:[400,240,[-47,-37]]},'Four points decide a round, never who stays on. One player always scores off court.');
g.cue(0,'C keeps score','Wait outside the court. Retrieve only between points. A drop-feeds to B.','Set up');
let near=0,far=0;
for(const [i,t] of [3,10,17,24,35,47,59].entries()){
  const round=Math.max(0,i-3);
  const pair=['AB','CB','CA','AB'][round],rest='CABC'[round];
  if(i>=4){
    near=far=0;
    g.change(t-6,t===35?'FOUR POINTS · DRAW':'AFTER FOUR POINTS',rest+' scores',pair[0]+' near · '+pair[1]+' far');
    g.set(t-3,{[pair[0]]:[175,475],[pair[1]]:[249,94],[rest]:[400,235,[-47,-37]]});
    g.cue(t-6,rest+' rests for four points',i===4?'C replaces A. Walk round the net only on a dead ball.':'Three more points played. Rotate regardless of who won.',i===4?'A out':i===5?'B out':'C out');
  }
  const order=i<4&&i%2?'BA':pair;
  const x=i<2?380:172,y=order[1]===pair[1]?418:136;
  const good=singles(x,y);
  const end=g.rally(t,order,[x,y]);
  if(good)g.second(end,[x,y]);
  const aWins=(order[1]===pair[0])===good;
  g.board(i>=4?t-3:i?t-2:0,rest+' scores',pair[0]+' '+near+' : '+far+' '+pair[1]);
  g.cue(t-1.5,order[0]+' feeds','Alternate the drop-feed. Play singles with one bounce.',i===1?'Alternate':null);
  near+=+aWins;far+=+!aWins;
  g.board(end+(good?.7:0),good?'Double bounce':'Out',pair[0]+' '+near+' : '+far+' '+pair[1]);
}
g.print([[0,'C scores','Stand clear of the playing area. Only retrieve between points.'],
[3.1,'A feeds','A and B play singles after the drop-feed. Allow one bounce.'],
[11.8,'B starts next','Here A misses. Alternate feeder within the round.'],
[28.2,'Four points','Record the 2–2 draw. Winners do not stay on.'],
[35.3,'A rests','C takes the near end. A watches four points from safety.'],
[47.1,'B rests next','A replaces B. After four more C rests. Continue the fixed cycle.']]);
export default g.finish(66);