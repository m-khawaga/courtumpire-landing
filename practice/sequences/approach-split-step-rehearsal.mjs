import { guide } from './lesson.mjs?v=b1';
import { standing } from './walk.mjs?v=a1a1';

const g=guide({A:[220,476]},'Walk in, shadow the approach, stop in balance and shadow one volley.');
g.cue(0,'No ball','Follow the centre line towards the service line. Leave room for your swing.','Set up');
for(let i=0;i<4;i++){
  const t=1+i*12,side=i%2?'Backhand':'Forehand';
  g.board(i?t:0,side,i+' / 4');
  g.cue(t,'Approach '+(i+1),'Walk in. Rehearse a slow approach stroke before reaching the service line.',i===0?'Walk':i===1?'Backhand':null);
  g.move(t,t+2,'A',220,424,true);
  g.hit(t+2.85,'A','drive');
  g.move(t+3.65,t+5,'A',220,379,true);
  g.cue(t+4.4,'Small split step','Land in balance near the service line. Do not jump towards the net.',i===0?'Split':null);
  g.hit(t+6.6,'A',i%2?'back':'volley');
  g.cue(t+5.73,side+' volley shadow','Compact block, then find your balance. Stop and reset if you feel rushed.',i===0?'Volley':null);
  g.board(t+7.35,'Controlled',i+1+' / 4');
  g.move(t+8,t+11,'A',220,476,true);
  g.cue(t+7.7,'Turn to walk back','Look along the route. Walk back safely, then turn to face the net.',i===0?'Return':null);
}
g.art.add(28);
g.cue(49,'Rest for 20 seconds','Four controlled approaches. Rest is condensed here. Repeat until time.','Rest');
g.board(49,'Rest 20 s','4 / 4');
g.print([[0,'No ball','Start behind centre. The centre service line guides your walk.'],
[3.85,'Approach shadow','Rehearse the approach stroke before reaching the line.'],
[6.33,'Small split','Land balanced near the service line without jumping forward.'],
[7.6,'Volley shadow','One short forehand volley action. Stay clear of the net.'],
[10,'Turn and walk','Face your route to walk back. Do not run backwards.'],
[19.6,'Alternate','Backhand volley next. Four approaches, then rest 20 seconds.']]);
export default g.finish(54,{ballFree:true,printKey:'Dashes = walking route     /     No ball or opponent',
  poseAt(t,id){
    const u=(t-1)%12;
    if(u>=7.98&&u<=11.13&&t<49)return {...standing(28),placement:()=> 'scale(.195) translate(-257 -497)',tilt:2*Math.sin(u*11)};
    const state=g.poseAt(t,id);
    if(u>5&&u<5.68&&t<49)state.lift=4.5*Math.sin(Math.PI*(u-5)/.68)**2;
    return state;
  }
});