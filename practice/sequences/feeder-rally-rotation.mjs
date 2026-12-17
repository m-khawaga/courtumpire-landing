import { guide } from './lesson.mjs?v=b1';

const g=guide({A:[258,383],B:[169,170],C:[44,353,[48,-26]]},'The outside feeder counts. Keep one diagonal and record the best of three rallies.');
g.cue(0,'C feeds from outside','Stay outside the lane after feeding. B returns crosscourt to A.','Set up');
let best=0;
for(const [i,t] of [3,18,29,43].entries()){
  const swap=i===3;
  if(swap){
    g.set(39.8,{A:[255,386],B:[44,175,[51,-20]],C:[160,172]});
    best=0;
  }
  const order=['CBABAB','CBAB','CBA','BACAC'][i];
  g.board(swap?39.8:i?t-1.6:0,'Feed excluded','0 · Best '+best);
  if(i)g.cue(t-1.55,order[0]+' feeds','The feeder stays out and counts only successful crosscourt returns.',swap?'Restart':i===1?'Reset':null);
  const end=g.rally(t,order,[376,order.at(-1)==='A'?174:381],{feed:'feed',gap:1.75,style:swap?['back']:[],onHit(time,id,j){
    if(j&&j<order.length-1){
      best=Math.max(best,j);
      g.board(time+1.21,'Rally '+(i%3+1),j+' · Best '+best);
    }
  }});
  g.cue(end,'Out ends the rally','Clear the ball before the next feed. Keep the longest streak.',!i?'Best':null);
}
g.cue(4.6,'B to A','One bounce, then send it back across the diagonal. The feed earns nothing.','Rally');
g.change(36.8,'THREE RALLIES · BEST 4','B feeds next','C takes A · A takes B');
g.cue(36.8,'Walk round the net','C takes A, A takes B, B feeds. View turns to follow the new receiver.','Rotate');
g.cue(53,'Stay on this diagonal','After B, A feeds three. Switch diagonals only once all three have fed.');
g.print([[0,'Clear lane','A and B face diagonally. C feeds safely outside the sideline.'],
[3.15,'Feed to B','C supplies one gentle ball then stays clear as observer.'],
[4.8,'B to A','Count controlled crosscourt returns, excluding the feed.'],
[6.6,'A to B','Let it bounce once. Keep the diagonal and a comfortable height.'],
[11.9,'Out ends play','Reset after a miss. Keep the best count over three rallies.'],
[43.2,'Rotate','B feeds A now. View turns. Change diagonal after all have fed.']]);
export default g.finish(58);