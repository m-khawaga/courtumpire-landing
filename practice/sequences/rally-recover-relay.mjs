import { guide } from './lesson.mjs?v=b1';

const g=guide({A:[123,473],B:[399,361,[-49,-42]],C:[254,94]},
 'Catch after one bounce. The next hitter enters only when the first is clear.',
 ['orange','pink','teal']);
const catches=[];
function turn(t,feed,id,waiting,number){
  g.board(feed==='B'?51:t-1.4,id+' ready',(number-1)+' / 8');
  g.hit(t,feed,'drive',[id==='A'?184:id==='B'?172:173,415,.69],54,'feed');
  g.hit(t+2,id,'drive',[213,148,.71],45);
  const x=g.at(t+4,feed)[0]-14;
  g.end(t+4,x,94,'Catch');
  catches.push(t+4);
  g.board(t+4,feed+' catches',number+' / 8');
  g.cue(t+3.12,'Catch after the bounce',feed+' catches centrally. No new feed until the next hitter is ready.',number===1&&feed==='C'?'Catch':null);
  if(number===8)return;
  g.move(t+4.35,t+4.78,id,g.at(t,id)[0],489);
  g.move(t+4.78,t+7.82,id,386,489,true);
  g.move(t+8,t+11.5,waiting,123,473,true);
  g.cue(t+4.35,id+' clears first','Walk behind the baseline to the outside waiting area. '+waiting+' waits.',number===1&&feed==='C'?'Clear':null);
  g.cue(t+8,waiting+' enters now','The first hitter is clear. Walk into position. Do not feed during the change.',number===1&&feed==='C'?'Enter':null);
  g.move(t+9.65,t+11.6,id,399,361);
}
g.cue(0,'Wait outside right','C feeds to the left half. A and B alternate. Stop if someone is not ready.','Set');
g.board(0,'A ready','0 / 8');
turn(3,'C','A','B',1);
turn(17,'C','B','A',2);
g.cue(29,'Six more safe turns','Repeat A, B three times with the same catch and clear. The next six turns are condensed.','Eight');
g.change(30,'RETURNS 3–8 · TIME CUT','A B · A B · A B','Catch and clear every time');
g.board(33,'Rest 20 s','8 / 8');
g.cue(33,'Eight returns','Rest 20 seconds. Start a second sequence only when set.');
g.hit(39,'C','drive',null,52,'feed');
g.land(41,58,430);
g.cue(37,'Second sequence','Let this wide feed go. No chase. Rest 20 seconds after the miss.','Miss');
g.board(37,'Run 2','0 / 8');
g.board(41,'Rest 20 s','0 / 8');
g.cue(44,'Third sequence','B is not ready. C holds the ball. End safely with no penalty and rest 20 seconds.');
g.board(44,'Not ready','No feed');
g.change(48,'AFTER THREE SEQUENCES','B feeds','C hits first · A waits');
g.cue(48,'Rotate after resting','Walk around the net. C takes A, A takes B and B takes C.','Rotate');
g.set(51,{A:[395,360,[-48,-42]],B:[248,94],C:[114,475]});
g.cue(52,'Check C is set','B feeds only after C is in place and A is clear.','Restart');
turn(54,'B','C','A',1);
g.print([[0,'One ball','A left. B waits off court. C feeds from behind the far baseline.'],
[5.1,'Return centrally','C lets it bounce, then catches. Wait for the catch before changing.'],
[8.1,'Clear first','A walks behind the baseline. B stays outside on the right.'],
[12.1,'Then enter','Only when A is clear does B walk in. C holds the feed.'],
[17.1,'B ready','Alternate up to eight returns. A miss or unsafe overlap stops play.'],
[54.1,'Rest and rotate','Rest 20 seconds between runs. After three, B feeds to C.']]);
const d=g.finish(67,{hold:t=>catches.includes(t)?0:.9,caught:t=>catches.includes(t)});
for(const s of d.shots)if(catches.includes(s[0]))s[2][2]=44;
export default d;