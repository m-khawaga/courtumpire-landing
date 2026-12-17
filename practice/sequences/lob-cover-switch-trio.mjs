import { guide, deep } from './lesson.mjs?v=b1';

const g=guide({A:[252,94],B:[137,322],C:[284,475]},
 'Yield the lob to the baseline player. Turn and cover instead of backing up.',
 ['teal','orange','pink']);
g.zones.push([0,76,165,99,110,79]);
g.cue(0,'Lob over the left','A sends a gentle lob over B. The baseline partner has the clear retrieval route.','Lob');
let calls=0,hits=0;
for(const [i,t] of [3,16,24,37,50,67].entries()){
  const swap=i===5,net=swap?'A':'B',back=swap?'B':'C';
  if(swap){g.set(64,{A:[137,322],B:[281,475],C:[253,94]});hits=calls=0}
  g.board(swap?64:i?t-1.6:0,'Feed '+[1,2,2,3,4,1][i],calls+' call · '+hits+' hit');
  if(i===1){
    g.hit(t,'A','drive',null,112,'feed');
    g.land(t+3.6,41,433);
    g.board(t+1,'Leave · replay','Still 1 / 4');
    g.cue(t+1,'Too wide, leave it','Neither player chases. Clear the court. Replay this feed without using a turn.','Abandon');
    continue;
  }
  g.hit(t,swap?'C':'A','drive',[162,401,.77],126,'feed');
  g.board(t+.65,net+': Switch!',back+' covers');
  g.cue(t+.65,net+' calls switch','Yield the lob and move right. Stay near the net. Never backpedal.',!i?'Switch':null);
  g.board(t+1.65,back+': Mine!',net+' yields');
  g.cue(t+1.65,back+' turns and crosses','Keep the route clear behind the net player. Wait for one bounce.',!i?'Mine':null);
  g.move(t+.81,t+3.1,net,280,322,true);
  g.move(t+1.7,t+4.18,back,swap?96:116,475,true);
  g.hit(t+5,back,'drive',null,95);
  calls++;
  const x=i===3?302:215;
  g.land(t+7.5,x,132);
  g.board(t+5,'High return',calls+' call · '+hits+' hit');
  hits+=+(deep(x,132)&&Math.abs(x-220)<=55);
  g.board(t+7.5,'Stop on bounce',calls+' + '+hits+' = '+(calls+hits));
  g.cue(t+7.5,i===3?'Wide of centre':'Controlled landing','Return to the staggered positions before the next feed.',!i?'Reset':null);
  if(!swap){
    g.move(t+8,t+10.7,net,137,322);
    g.move(t+8,t+10.7,back,284,475);
  }
}
g.change(61,'FOUR SCORED FEEDS','C lobs next','A switches · B retrieves');
g.cue(61,'Seven of eight','Change on a dead ball. Mirror the lob after everyone has played all roles.','Rotate');
g.cue(65,'C waits for space','Only the baseline partner may play the lob return.','Restart');
g.print([[0,'Stagger positions','B starts near the net. C has space behind. A lobs over B.'],
[4.1,'Switch','B calls switch. Yield the ball and take the right net half.'],
[5.7,'Mine','C turns left behind B and takes responsibility.'],
[10.5,'First landing','Count the call first. Add a hit only on landing in the shaded deep centre.'],
[17.1,'Abandon safely','Leave an unreachable ball. Replay it without using a turn.'],
[67.1,'After four','C feeds, A yields, B retrieves. Mirror after all three roles.']]);
export default g.finish(78);