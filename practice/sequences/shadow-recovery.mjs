import {define} from './define.mjs?v=a1a1';
import {walk, standing, mountFeet} from './walk.mjs?v=a1a1';
import {tealBackhand, stroke} from './strokes.mjs?v=advanced1';

const forehand=stroke({
  base:0,hit:1,strings:[438,270],
  soles:{0:[367,506],15:[313,478],1:[317,505],8:[282,501]},
  scales:{15:.164,1:.196,8:.16},
  transitions:[[-.67,.2,15],[-.13,.14,1],[.24,.17,8],[.83,.24,0]],
  tilt:[[-1,0],[-.4,4],[0,0],[.4,-5],[1,0]],
  height:[[-1,1],[-.45,.949],[0,1],[.44,1],[1,1]],reach:[.8,.85]
});
const reps=[2,11,20,29].map((start,i)=>({
  start,side:i%2?77:363,hit:start+4,end:start+8
}));
const completed=t=>reps.filter(r=>r.end<=t).length;
function action(t) {
  const r=reps.find(a=>t>=a.start && t<a.end);
  if(!r)return {x:220,state:standing()};
  const u=t-r.hit;
  if(Math.abs(u)<=1.1) return {
    x:r.side,state:(r.side>220?forehand:tealBackhand).sample(u,0,1)
  };
  const out=u<0;
  const step=out?walk(220,r.side,(t-r.start)/2.9):walk(r.side,220,(u-1.1)/2.9);
  return {x:step.x,state:{...standing(),step}};
}

export default define({
  roleMap:{A:'near'},art:[0,1,8,15,19],ballFree:true,hits:[],duration:42,
  locate(t){
    const x=action(t).x;
    return {A:[x,477,[0,-120]]};
  },
  poseAt:t=>action(t).state,mountFeet,
  moves:reps.flatMap(({start,side,end},i)=>[
    [i?start:0,start+4.96,220,323,side,323],
    [start+4.96,end,side,323,220,323]
  ]),
  metrics:[['RETURNS',t=>completed(t)+' / 4'],['REST',()=> '20 s']],
  status:t=>t<2?'No ball':t>=37?'Set complete':completed(t)%2?'Backhand':'Forehand',
  result(t){
    const r=reps[completed(t)];
    if(!r)return 'REST 20 s';
    if(t>=r.end-3)return 'WALK BACK';
    if(t>=r.hit-.85)return 'SWING';
    return r.side>220?'WALK RIGHT':'WALK LEFT';
  },
  summary:'Walk to a singles sideline, rehearse a swing and return to centre. Four trips, then rest for 20 seconds.',
  printKey:'Dashes show the walk     /     No ball or partner needed',
  panels:[
    [0,'Begin at centre','Start behind the baseline at the centre mark. Use your racket only. Leave room to swing.'],
    [6,'Right · forehand','Walk to the right singles sideline. Turn and rehearse a controlled forehand.'],
    [7.6,'Recover','Finish in balance. Walk back to the centre mark. Count one on arrival.'],
    [15,'Left · backhand','Go to the left singles sideline. Prepare early and shadow a backhand.'],
    [24.45,'Repeat both sides','Return to centre before changing direction. Repeat right and left at a comfortable pace.'],
    [38,'Rest for 20 seconds','After four returns, take the full rest. Repeat. Finish your current movement when time ends.']
  ],
  cues:[
    [0,'Racket only · no ball','Start behind the centre mark. Use the singles sidelines as guides.',null,'Setup'],
    [2,'Walk to your right','Move at a comfortable pace. Leave space for the racket.',null,'Forehand'],
    [4.85,'Shadow a forehand','Turn, swing through and finish in balance.'],
    [7,'Walk back to centre','Count one return only when you reach the centre mark.',null,'Recover'],
    [10,'One return · now left','Walk towards the left singles sideline. Prepare for a backhand.',null,'Backhand'],
    [13.9,'Shadow a backhand','Turn your shoulders. Finish the swing before you walk back.'],
    [16,'Recover to centre','Return to the same starting mark. Keep a comfortable rhythm.'],
    [19,'Two returns · repeat right','Walk out, shadow a forehand and return. This is not a race.',null,'Repeat'],
    [25,'Finish in balance','Walk back to the centre mark for return three.'],
    [28,'Three returns · last trip','Walk left and shadow a backhand.',null,'Fourth'],
    [34,'Back to the mark','Complete the fourth return before resting.'],
    [37,'Rest for 20 seconds','The pause is shortened here. Take the full rest before repeating.',null,'Rest'],
    [39.6,'Repeat within your time','When time is up, finish the movement you started.']
  ]
});
