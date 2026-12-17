import { guide, deep } from './lesson.mjs?v=b1';

const g=guide({A:[255,474],B:[248,94],C:[38,376,[43,-42]]},
  'Call at the net crossing. Score the choice and the landing separately.');
g.cue(0,'C calls at the net','A waits on the right. Line means right, cross means left. B starts gently.','Read');
let choice=0,accuracy=0;
for(const [i,t] of [3,11,19,27,35,43,55].entries()){
  const swap=i===6,feed=swap?'A':'B',hitter=swap?'C':'A',caller=swap?'B':'C';
  if(swap){
    choice=accuracy=0;
    g.set(52,{C:[263,475],A:[246,94],B:[401,344,[-50,-41]]});
  }
  const line=i%2===0;
  const x=[285,63,153,127,275,177,294][i],y=138;
  const via=[288,410,.68];
  const crossing=t+2.35*via[2]*(279-94)/(via[1]-94);
  g.hit(t,feed,'drive',via,53,'feed');
  g.hit(t+2.35,hitter);
  g.land(t+4.15,x,y);
  const same=(x>220)===line;
  const name=line?'Line':'Cross';
  const score=()=>choice+' pick · '+accuracy+' in';
  g.board(swap?52:i?t-1.6:0,'Feed '+(i%6+1),score());
  g.board(crossing,caller+': '+name,score());
  g.cue(crossing,caller+' calls '+name,'One bounce. Aim for the shaded '+(line?'right':'left')+' backcourt half.',i===0?'Line':i===1?'Cross':swap?'Restart':null);
  g.zones.push([crossing,t+5.25,line?223:108,100,109,78]);
  choice+=+same;
  g.board(t+2.35,same?'Choice +1':'Wrong side',score());
  const good=same&&deep(x,y);
  accuracy+=+good;
  g.board(t+4.15,good?'Target +1':'Target +0',score());
  g.cue(t+4.15,good?'Both points':same?'Right choice, out':'Wrong half',
    'Stop at first bounce. Clear the ball before the next feed.',i===1?'Wide':null);
}
g.change(49,'AFTER SIX · 9 / 12','C now hits','A feeds · B calls');
g.cue(49,'Walk around the net','After all three have called, mirror the starting corner and targets.','Rotate');
g.print([[0,'C waits outside','B feeds towards A on the right. C waits for the net crossing.'],
[4.1,'Call line','At the crossing, call the direction. Line is the far right here.'],
[5.5,'One bounce','A plays towards the chosen half. Count the decision separately.'],
[13.5,'Cross but out','Correct leftward decision. A wide miss earns no landing point.'],
[21.5,'Wrong half','Line called. A shot to the left earns neither point.'],
[57.5,'Six feeds','C hits, A feeds and B calls. Mirror after a full role cycle.']]);
export default g.finish(62);