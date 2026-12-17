import { guide } from './lesson.mjs?v=b1';

const g=guide({A:[200,475],B:[154,182],C:[314,94]},'Two feeders stay apart. Count only complete short and deep cycles.');
g.cue(0,'Two fixed feeders','B supplies the short ball. C stays deep. A turns to recover instead of running backwards.','Roles');
let t=3;
for(const [i,n] of [2,0,4,1].entries()){
  const swap=i===3,front=swap?'A':'B',deep=swap?'B':'C',runner=swap?'C':'A';
  if(swap)g.set(t-3.2,{A:[161,181],B:[318,94],C:[204,475]});
  g.board(swap?t-3.2:i?t-1.6:0,'Run '+(i%3+1),'0 cycles');
  if(i)g.cue(t-1.5,front+' feeds short','Begin with the mover set and both feeders in their separate lanes.',swap?'Restart':i===2?'Cap':null);
  for(let j=0;j<=n;j++){
    const stop=j===n;
    if(stop && n===4){
      g.end(t,144,181,'Catch');
      g.board(t,'Cap · 4 cycles','4 complete');
      g.cue(t,'Stop at four','Catch the last ball. Take 20 seconds to rest before changing roles.');
      break;
    }
    g.hit(t,front,j?'volley':'drive',stop?null:[167,331,.71],60,j?null:'feed');
    if(stop){
      g.land(t+2.35,i===2?176:54,354);
      g.board(t+.65,i===2?'Cap · 4 cycles':'Leave · rushed',n+' complete');
      g.cue(t+.65,i===2?'Four is the limit':'No hurried chase','Let this ball stop. Only full cycles count. Rest for 20 seconds.',i===0?'Stop':null);
      break;
    }
    g.move(t-.1,t+2.05,runner,142,383,true);
    g.hit(t+2.9,runner,'drive',[swap?263:260,135,.67],47);
    g.cue(t+1,runner+' moves in','One bounce. Send the short feed deep to '+deep+'.',!i&&!j?'Short':null);
    g.hit(t+4.9,deep,'drive',[swap?246:255,413,.72],97);
    g.move(t+3.8,t+7,runner,swap?204:200,475,true);
    g.cue(t+4.1,'Turn and recover',deep+' gives time with a high, deep ball. Wait for the bounce before playing to '+front+'.',!i&&!j?'Deep':null);
    g.hit(t+7.82,runner);
    t+=9.9;
    if(j<3)g.board(t,'Run '+(i%3+1),(j+1)+' complete');
  }
  g.board(t+3,'Rest 20 s',n+' complete');
  if(i===2){
    g.change(t+4,'AFTER THREE RUNS','C moves','A short · B deep');
    g.cue(t+4,'Walk around the posts','After resting, C moves, A supplies short and B supplies deep.','Rotate');
    t+=4;
  }
  t+=6.2;
}
g.print([[0,'Three jobs','B supplies short. C is deep. A starts centrally behind the line.'],
[3.1,'Come forward','B feeds softly. Move to the service line and allow one bounce.'],
[6,'Send deep','A sends the ball deep to C. Leave the left feeder in place.'],
[10,'Turn and recover','C gives height and time. A turns and regains depth safely.'],
[11,'Back to B','After the deep bounce, play to B. Count one full cycle.'],
[t-16,'Three sequences','Aim for two, cap at four. Rest 20 seconds. C now moves.']]);
const d=g.finish(Math.ceil(t+1),{hold:t=>d.caught(t)?0:.9,caught:t=>d.shots.some(s=>s[0]===t&&s[5]==='Catch')});
d.shots.find(s=>s[5]==='Catch')[2][2]=44;
export default d;