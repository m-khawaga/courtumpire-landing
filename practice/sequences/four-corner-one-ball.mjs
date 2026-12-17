import { guide } from './lesson.mjs?v=b1';

const g=guide({A:[102,474],B:[246,474],C:[186,94],D:[341,94]},
  'One bounce each. Four correct shots after the feed make one circuit. Aim for two.',
  ['teal','orange','blue','pink']);
g.cue(0,'One ball, fixed halves','A feeds straight. The far team plays diagonal and the near team plays straight.','Corners');
for(const [i,t] of [3,23,37,48,64].entries()){
  const reverse=i===4,cycle=reverse?'CADB':i%2?'BDAC':'ACBD';
  const order=[cycle+cycle+cycle.slice(0,2),cycle+cycle.slice(0,2), 'AC',cycle+cycle.slice(0,2),cycle+cycle.slice(0,2)][i];
  const destination=cycle[order.length%4],last=order.at(-1);
  const wrong=i===2,towardsFar='AB'.includes(last);
  const x='AC'.includes(destination)?152:302;
  const target=wrong?[151,407]:[x,towardsFar?81:483];
  g.board(i?t-1.6:0,order[0]+' feeds','0 circuits');
  g.cue(t-.45,reverse?'C now feeds straight':i%2?'Mirror from B':'A feeds C',
    'Next four touches: '+(cycle.slice(1)+cycle[0]).split('').join(' → ')+'. Count only after the feed.',[null,'Mirror','Error',null,'Restart'][i]);
  const end=g.rally(t,order,target,{onHit:(s,l,j)=>{
    if(!j)return;
    const valid=order.slice(0,j+1)===(cycle.repeat(3)).slice(0,j+1);
    const count=Math.floor(j/4);
    if(!wrong&&j===order.length-1)g.board(s,'Long reply',count+' complete');else if(wrong)g.board(s,'C → A','Stop');else if(valid)g.board(s,l+' → '+cycle[(j+1)%4],count+' circuit'+(count===1?'':'s'));
    if(!i&&j===4)g.cue(s,'One circuit','C, B, D, A after the feed. Keep the same depth and start the next four.','Count');
    if(!i&&j===8)g.cue(s,'Two circuits','Every player contributed twice. Watch for the long reply.');
  }});
  if(wrong){
    g.cue(t+1.65,'C goes straight by mistake','A is the wrong receiver. Stop without hitting or crossing. Retrieve safely.');
    g.board(t+3.3,'Wrong receiver','0 circuits');
  }else{
    g.cue(end,'Beyond the baseline','Stop. Recover the ball before the next start. Finish the sequence at time.');
  }
}
g.change(59,'AFTER FOUR STARTS','Swap ends','C + D play straight',3.6);
g.cue(59,'Walk round the posts','View turns with A and B. They now hit diagonally from these corners.','Rotate');
g.print([[0,'Fixed corners','Use singles width and one bounce. A feeds straight to C.'],
[4.72,'Diagonal','C goes across to B. The feed does not count.'],
[6.39,'Straight','B keeps the ball on this half to D.'],
[8.04,'Diagonal','D plays across to A. Stop on a wrong receiver.'],
[9.7,'One circuit','A goes straight to C again. Aim for two circuits before adding depth.'],
[64.1,'Swap ends','Alternate A and B starts. After four walk round. C now feeds A.']]);
export default g.finish(78);