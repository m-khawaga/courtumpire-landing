import { guide, singles, deep, legalServe } from './lesson.mjs?v=b1';
import { restartServe, serverRig } from './next-server.mjs?v=b1';

export function returns(observer, panels){
  const g=guide({A:[262,475],B:[171,94],C:observer?[403,359,[-50,-41]]:[320,94]},
    observer?'Call depth only after landing. Separate in-court returns from deep returns.':
      'Two chances to serve. Alternate the receiver on each turn, even after a double fault.');
  g.zones.push([0,72,89,381,262,77]);
  g.cue(0,'Two service chances',observer?'C watches from outside. A serves and B returns after one bounce.':'B receives deuce and C receives ad. The other player stays behind the baseline.','Set up');
  let legal=0,left=0,right=0;
  const totals=()=>observer?'In '+left+' · Deep '+right:'B '+left+'/3 · C '+right+'/3';
  for(const [i,t] of [3,12,24,35,44,53,66].entries()){
    const ad=i%2===1,swap=i===6,server=swap?'C':'A',receiver=swap?'A':observer||!ad?'B':'C';
    if(swap){
      legal=left=right=0;
      g.set(63,{C:[262,475],A:[170,94],B:observer?[402,350,[-47,-41]]:[319,94]});
    }else if(i){
      g.move(t-4.1,t-1.6,'A',ad?157:262,475);
      if(observer)g.move(t-4.1,t-1.6,'B',ad?321:171,94);
    }
    const label=()=>observer?'Turn '+(i%6+1)+'/6':'Legal '+legal+'/6';
    g.board(swap?63:i?t-1.6:0,label(),swap?'New round':totals());
    if(i)g.cue(t-1.55,receiver+' receives '+(ad?'ad':'deuce'),'Retrieve on a dead ball. Wait until everyone is set.',swap?'Restart':i===1?'Ad side':null);
    const faults=i===1?1:i===2?2:0;
    for(let j=0;j<faults;j++){
      const at=t+j*3.6;
      g.hit(at,server,'serve',null,23,'serve');
      g.land(at+1.35,ad?278:147,153);
      g.board(at+1.35,j?'Double fault':'Fault · retry',totals());
      g.cue(at+1.35,j?'Turn used':'Second chance',j?'No return point. Change side anyway.':'Long. Clear the ball and serve again on this side.',j?'Double fault':null);
    }
    if(faults===2)continue;
    const s=t+faults*3.6,via=[ad?268:170,209,.64];
    if(swap)restartServe(g,s,'C',via);
    else g.hit(s,'A','serve',via,21,'serve');
    legal+=+legalServe(via[0],via[1],ad);
    g.zones.push([s-1.5,s+1.32,ad?225:105,184,110,62]);
    g.board(s+1.28,label(),swap?'A receives':totals());
    const x=observer&&i===3?58:ad?158:295,y=i===1?350:420;
    g.hit(s+2,receiver);
    g.land(s+3.68,x,y);
    const inBounds=singles(x,y),long=deep(x,y);
    left+=+(observer?inBounds:long&&!ad);right+=+(observer?long:long&&ad);
    const call=long?'Deep':inBounds?'Short':'Out';
    g.board(s+3.68,observer?(swap?'B':'C')+': '+call:label(),swap?(observer?totals():'A 1/3 · B 0/3'):totals());
    g.cue(s+3.68,observer?(swap?'B':'C')+' calls '+call:call+' return',
      observer?'Report both counts out of six. End at the first return bounce.':'Count only deep returns. Each receiver gets three turns per round.',!i?'Landing':null);
  }
  g.change(59.6,'AFTER SIX TURNS','C serves',observer?'A returns · B observes':'A deuce · B ad',3.4);
  g.cue(59.6,'Change only on a dead ball',observer?'Four in, three deep. Walk round the posts. B now calls after landing.':'Five legal. Two deep each. Walk round the posts and reset the totals.','Rotate');
  g.print(panels);
  return g.finish(73,{mountFeet:serverRig(g,'C')});
}