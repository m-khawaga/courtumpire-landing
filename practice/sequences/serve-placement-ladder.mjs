import { guide, legalServe, edge } from './lesson.mjs?v=b1';

const g=guide({A:[262,475]},'Call the wide or centre half before tossing. One point for the called half only.');
const attempts=[[128,215],[140,208],[132,230],[196,166],[187,223],[199,236],
  [310,207],[243,221],[306,169],[260,233],[323,210],[361,215]];
const calls=[];
let points=0;
for(const [i,[x,y]] of attempts.entries()){
  const side=i>=6, wide=i%2===0, n=i%6+1;
  if(n===1)points=0;
  const t=3+i*5+(side?4:0), target=wide?'T1 wide':'T2 centre';
  const legal=legalServe(x,y,side);
  const local=side?440-x:x, boundary=(220+edge(y))/2;
  const hit=legal&&(wide?local<=boundary:local>=boundary);
  calls.push([i===0?0:t-2.1,side,wide]);
  g.board(i===0?0:t-2.1,(side?'Ad ':'Deuce ')+n+'/6',target+' · '+points+(points===1?' pt':' pts'));
  g.cue(i?t-2.1:0,'Call '+target, i?'Alternate even after a miss. Keep the same racket hand.':'Deuce side. Aim diagonally into the shaded half. Six serves on each side.',
    ({0:'Deuce',1:'Wrong half',3:'Long',6:'Ad side',11:'Total'})[i]);
  g.hit(t,'A','serve',[x,y,.7],20,'serve');
  g.end(t+1.8,x+(side?18:-18),y-44);
  points+=Number(hit);
  g.board(t+1.26,hit?'Hit +1':legal?'Wrong half +0':'Out +0',points+' / 6');
  g.cue(t+1.26,hit?'Called half · +1':legal?'In, but wrong half':'Outside the box',
    'First bounce only. Wait for the stop, then walk to retrieve before the next toss.');
}
g.move(30.4,33.6,'A',158,475,true);
g.board(30.4,'Change side','Deuce 3 / 6');
g.cue(30.4,'Mirror the targets','Walk across behind the baseline. T1 is still wide and T2 is still central.','Switch');
g.cue(65,'Compare six-serve rounds','Deuce 3, ad 4. Repeat while time remains. Finish the current serve.');
g.board(65,'Deuce 3 / 6','Ad 4 / 6');
g.panel(0,'Name the halves','Start on deuce. T1 is wide and T2 is nearer the centre line.');
g.panel(3.2,'Serve wide','Call T1 before the toss. Score the first bounce only.');
g.panel(8.35,'Legal but zero','T2 was called. This serve lands in T1. Change target anyway.');
g.panel(18.5,'Long is zero','Outside the box also scores zero. Wait for the ball to stop.');
g.panel(37.4,'Mirror on ad','Retrieve safely. After six, change sides and begin with T1 again.');
g.panel(62.5,'Compare totals','Six attempts per side. Compare each round and repeat until time.');
export default g.finish(69,{
  mountGuides(svg,add,attrs){
    const pair=[true,false].map((wide,i)=>{
      const x=y=>wide?edge(y):(edge(y)+220)/2;
      const r=y=>wide?(edge(y)+220)/2:220;
      const area=add(svg,'path',{d:'M'+x(181)+' 181H'+r(181)+'L'+r(278)+' 278H'+x(278)+'Z',stroke:'#fff','stroke-width':2});
      const label=add(svg,'text',{y:129,fill:'#fff','font-size':20,'text-anchor':'middle'});
      label.textContent='T'+(i+1);
      return {area,label,wide};
    });
    return t=>{
      const [,ad,call]=calls.findLast(([s])=>s<=t);
      for(const {area,label,wide} of pair){
        const x=wide?125:190;
        attrs(area,{transform:ad?'translate(440 0) scale(-1 1)':'translate(0 0)',fill:wide===call?'url(#drill-hatch)':'none'});
        attrs(label,{x:ad?440-x:x,fill:call===wide?'#f0ff47':'#fff'});
      }
    };
  }
});