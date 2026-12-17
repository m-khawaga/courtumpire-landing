import { guide, deep } from './lesson.mjs?v=b1';

const g=guide({A:[220,385]},'Use height rather than pace. Let the ball stop before walking to retrieve.');
g.zones.push([0,47,169,109,102,61]);
g.cue(0,'Check the space','Clear the far court and check overhead space. Use one ball.','Set up');
let count=0;
for(const [i,y] of [144,199,134,148,193,138].entries()){
  const t=3+7*i,x=i%2?238:204;
  g.board(i?t-1.6:0,'Lob '+(i+1),count+' / 6');
  if(i)g.cue(t-1.6,i%2?'Backhand drop':'Forehand drop','Once clear, drop on the other side. Allow one bounce.',i===1?'Backhand':null);
  g.hit(t,'A',i%2?'back':'drive',null,108,'drop');
  g.land(t+2.45,x,y);
  g.cue(t,'Lift through the ball','Send the lob high over the net, safely short of the far baseline.',!i?'Lift':null);
  const good=deep(x,y)&&x>=169&&x<=271&&y>=109&&y<=170;
  count+=Number(good);
  g.board(t+2.45,good?'Deep +1':'Short +0',count+' / 6');
  g.cue(t+2.45,good?'Inside the target':'Too short','Watch it stop. Walk to collect and return. The walk is condensed.',i===1?'Miss':null);
}
g.cue(43,'Pause after six','Four of six. Pause, then alternate sides again. Finish the current shot at time.','Pause');
g.print([[0,'Clear the court','One ball near the service line. Check above and beyond the court.'],
[2.5,'Drop ahead','Allow one bounce on the forehand side.'],
[3.12,'High clearance','Lift gently over the net. Aim for the shaded central backcourt.'],
[5.6,'Wait for the stop','Walk around the net to retrieve only after the ball stops.'],
[10.2,'Backhand next','Alternate after every shot. This short landing scores zero.'],
[38.5,'Six attempts','Count only high, safe target hits. Pause after six and repeat.']]);
export default g.finish(47);