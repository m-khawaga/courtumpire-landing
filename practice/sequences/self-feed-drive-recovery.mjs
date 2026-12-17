import { guide, deep, edge } from './lesson.mjs?v=b1';

const g=guide({A:[220,476]},'Two easy steps, a drive towards the middle third, then a balanced return.');
g.zones.push([0,62,182,98,76,80]);
let hits=0,returns=0;
g.cue(0,'Check the far court','Use one ball. Take two steps right, drop ahead and wait for one bounce.','Deuce');
for(const [i,x] of [218,154,236,206,285,240].entries()){
  const t=4+i*9, y=143, right=i%2===0;
  g.move(t-3.5,t-1.6,'A',right?268:172,476,true);
  g.hit(t,'A',right?'drive':'back',null,49,'drop');
  g.land(t+1.65,x,y);
  g.move(t+.72,t+2.85,'A',220,476,true);
  g.board(i?t-3.5:0,'Shot '+(i+1),hits+' hit · '+returns+' home');
  if(i)g.cue(t-3.5,right?'Deuce corner':'Ad corner','Court clear. Two steps, drop and drive after one bounce.',i===1?'Backhand':null);
  const good=deep(x,y)&&Math.abs(x-220)<=(220-edge(y))/3;
  hits+=Number(good);
  g.board(t+1.65,good?'Middle +1':'Outside middle',hits+' hit · '+returns+' home');
  g.cue(t+1.65,good?'In the middle third':'Outside the middle','Finish the recovery even on a miss. Balance at the centre mark.',i===0?'Recover':null);
  if(g.at(t+2.86,'A')[0]===220)returns++;
  g.board(t+2.85,'Centre +1',(hits+returns)+' / 12');
  g.cue(t+2.9,'Walk to retrieve','Ball stopped. Walk around the net and return. Retrieval time is condensed.');
}
g.board(54,'Brief rest',(hits+returns)+' / 12');
g.cue(54,'Six shots complete','Four hits plus six balanced returns. Rest briefly. Repeat, one ball at a time.','Rest');
g.print([[0,'Start centrally','One ball. Check the opposite court and both walking routes.'],
[1.4,'Two steps','Move towards the deuce corner. Drop ahead for one bounce.'],
[4.2,'Drive','Aim for the middle third between far service line and baseline.'],
[6,'Recover first','Return to the centre before walking around the net to retrieve.'],
[13.3,'Alternate','Move left next. Even on a miss you can score for recovery.'],
[49.2,'Six shots','Record landing and recovery separately. Pause after six.']]);
export default g.finish(59);