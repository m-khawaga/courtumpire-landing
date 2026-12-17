import { guide } from './lesson.mjs?v=b1';

const g=guide({A:[183,358],B:[252,199]},'Keep the feed gentle. Work together to make six reachable volleys.');
g.cue(0,'Inside the service lines','Leave space on both sides. A starts with a soft underarm racket feed.','Set up');
g.cue(3.2,'Meet it in the air','Count only controlled volleys. Keep the next ball within easy reach.','Six volleys');
const counts=[6,2,3,1,2,2];
let t=3;
counts.forEach((count,i)=>{
  const pair=i%2?'BA':'AB';
  if(i)g.cue(t-1.6,pair[0]+' feeds next','Keep your ends. Reset to zero after a miss, bounce or difficult ball.',i===1?'Reset':i===5?'Restart':null);
  g.board(i?t-1.6:0,'Exchange '+(i%5+1),'Feed · 0');
  const stop=g.rally(t,pair.repeat(4).slice(0,count+1),[i%2?354:139,count%2===i%2?227:339],{
    feed:'feed',gap:1.28,style:Array(count+1).fill('volley'),via:Array(count).fill(null),
    onHit(time,id,j){if(j)g.board(time,'Exchange '+(i%5+1),j+(j===1?' volley':' volleys'))}
  });
  g.cue(stop,i===0?'Six together':'Stop on the bounce','Let the ball go. Clear it safely before switching feeders.');
  if(i===4){
    g.cue(stop+1,'Five exchanges','Both pause. Rest here before B starts the next group.','Pause');
    g.board(stop+1,'Both pause','5 exchanges');
  }
  t=stop+3.6+(i===4?3:0);
});
g.print([[0,'Keep space','Just inside opposite service lines, ready to block.'],
 [3.2,'Gentle feed','A feeds underarm with the racket. Do not count this ball.'],
 [4.35,'First volley','B blocks before the bounce. Avoid a big backswing.'],
 [10.8,'Six together','Keep the ball easy to reach. Count each controlled volley.'],
 [11.98,'Stop safely','A bounce, miss, out or difficult ball ends the exchange.'],
 [15.7,'B starts next','Stay at the same ends. Both pause after five exchanges.']]);
export default g.finish(Math.ceil(t));