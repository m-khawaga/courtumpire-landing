import { guide, deep, singles } from './lesson.mjs?v=b1';

const g=guide({A:[103,474],B:[189,94]},'Build four returns in the same singles half. Only then play for depth.');
g.zones.push([0,44,110,101,105,73],[0,44,109,384,106,72],[46,68,226,101,104,73],[46,68,226,384,104,72]);
g.cue(0,'Left singles lane','Lines count. A drops and feeds straight. The feed is not a return.','Lane');
g.cue(4.1,'Build together','Four cooperative returns earn one point for both. Stay on this half.','Build');
// Register the lane change before rally resolves contact and bounce coordinates.
g.move(42.4,47.5,'A',230,474,true);
g.move(42.4,47.5,'B',314,94,true);
let points=[0,0];
const tally=()=> 'A '+points[0]+' · B '+points[1];
for(const [i,t] of [3,16,23,30,37,50].entries()){
  const right=i===5, lanes=right?'Right':'Left', ids=i%2?'BA':'AB';
  const pattern=i===0||right?ids.repeat(3):ids;
  if(right)g.board(42,'Change lane',tally());
  if(i)g.cue(t-1.65,ids[0]+' drop-feeds','Rally '+(i+1)+'. Reset the return count. Cross the centre line and play stops.',i===1?'Miss':right?'Restart':null);
  g.board(i?t-1.65:0,lanes+' · 0 returns',tally());
  const target=i===0?[147,   413]:right?[282,142]:[250,i%2?153:411];
  const stop=g.rally(t,pattern,target,{gap:1.54,onHit(time,id,j){
    if(j===4){
      points=points.map(v=>v+1);
      g.cue(time,'Shared point','Four returns complete. Only the next shot can now earn the depth bonus.','Four in');
    }
    if(j)g.board(time,j===5?'Aim deep':j+' returns',tally());
  }});
  const valid=singles(...target)&&(right?target[0]>=220:target[0]<=220);
  if(valid && deep(...target) && pattern.length>5){
    const who=pattern.at(-1);
    points[who==='A'?0:1]++;
    g.cue(stop,who+' earns the bonus','Deep after four. Stop here. Alternate the feeder on the next rally.','Depth');
    g.board(stop,who+' bonus +1',tally());
  }else g.board(stop,'Outside lane',tally());
}
g.cue(42,'After five rallies','Dead ball. Walk across together, then B starts down the right.','Switch');

g.print([[0,'Agree a lane','Use the left singles half including the lines. Shading marks depth.'],
[3.1,'Drop-feed','A lets the ball bounce first. Leave the feed out of the count.'],
[4.65,'Keep it straight','B returns down the same half. Build four together.'],
[9.2,'Both score','Return four earns a shared point. It cannot earn the bonus.'],
[10.8,'Depth bonus','B now hits deep. Add one for B and end the rally.'],
[51.06,'Change lanes','Alternate feeder every rally. After five move right on a dead ball.']]);
export default g.finish(63);