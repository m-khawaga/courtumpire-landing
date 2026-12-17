import { guide,edge } from './lesson.mjs?v=b1';

const g=guide({A:[110,474],B:[241,474],C:[181,200],D:[323,200]},
  'Open with a controlled volley. A winning alley pass scores two instead of one.',
  ['teal','orange','blue','pink']);
g.zones.push([0,44,70,100,30,78],[0,44,339,100,30,78],[48,61,40,380,37,78],[48,61,363,380,37,78]);
g.cue(0,'Agree the bonus first','Baseline team only. A winning first bounce in a shaded alley earns two instead of one.','Alleys');
let a=0,c=0;
for(const [i,t] of [3,14,25,36,51].entries()){
  const change=i===4,order=['ACA','BDB','ACAD','BDB','CAC'][i];
  if(change){
    g.set(48,{A:[110,352],B:[241,352],C:[181,94],D:[323,94]});
    a=c=0;
  }
  g.board(change?48:i?t-1.6:0,'Point '+(i%4+1),'AB '+a+' · '+c+' CD');
  g.cue(t-.5,order[0]+' feeds underarm',order[1]+' calls and volleys comfortably back. Alternate the opening pair.',i===1?'Alternate':change?'Restart':null);
  const target=[[84,148],[218,138],[375,415],[387,136],[56,414]][i];
  const [x,y]=target;
  const end=g.rally(t,order,target,{feed:'feed',gap:1.55,via:[null,undefined,null],arc:[29,36,34,32]});
  g.cue(t+1.65,'Point opens','Aim away from bodies. No lobs. Stop if there is no safe pass.',!i?'Live':null);
  const inCourt=y>=96&&y<=462&&Math.min(x,440-x)>=68-(y-96)*39/366;
  if(inCourt)g.second(end,target);
  const near='AB'.includes(order.at(-1)),baseline=near!==change;
  const bonus=baseline&&inCourt&&Math.min(x,440-x)<edge(y)&&(change?y>377:y<181);
  const points=bonus?2:1,ab=near===inCourt;
  if(ab)a+=points;else c+=points;
  const award=end+(inCourt?.7:0);
  g.board(award,(ab?'AB':'CD')+' +'+points,'AB '+a+' · '+c+' CD');
  g.cue(award,bonus?'Alley winner':!inCourt?'Outside doubles':'Ordinary winner',
    bonus?'Two, not three. Wait for the second bounce.':'One point. Clear the ball and check spacing.',i===0?'Bonus':i===2?'Defend':null);
}
g.change(44,'AB 3 – 2 CD','Reverse roles','CD pass · AB protect',4,'CDAB');
g.cue(44,'After four points','Keep ends. Swap depths on a dead ball. Now use the near alleys. Finish the point at time.','Swap');
g.print([[0,'Two deep alleys','Agree the two-point alley rule first. C and D start near the service line.'],
[3.1,'Underarm feed','A starts gently to C. Alternate with B to D next point.'],
[4.64,'Controlled volley','C calls and volleys a comfortable ball back. Now play the point.'],
[6.21,'Two instead','A wins with a first bounce in the shaded alley. No lobs or body shots.'],
[17.17,'Ordinary win','B passes through the gap. A winning ball outside the targets earns one.'],
[51.1,'Switch after four','CD now pass. AB protect the near alleys. Alternate opening players.']]);
export default g.finish(60);