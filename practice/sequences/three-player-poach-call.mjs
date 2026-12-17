import { guide, deep } from './lesson.mjs?v=b1';

const g=guide({A:[248,475],B:[189,94],C:[133,336]},'Call before crossing. One player intercepts while the other protects the space.');
g.cue(0,'A and C work together','A drops and feeds to B. B sends the reply through the middle, away from C.','Feed');
let cover=0,hits=0;
for(const [i,t] of [3,13,23,33,48].entries()){
  const swap=i===4,base=swap?'C':'A',net=swap?'B':'C',reply=swap?'A':'B';
  if(swap){
    g.set(45,{C:[185,94],B:[315,208],A:[182,475]});
    hits=cover=0;
  }
  g.zones.push([i?t-2:0,t+6,swap?90:224,swap?382:99,swap?126:110,75]);
  g.hit(t,base,'drive',swap?[223,415,.69]:[185,140,.69],43,'drop');
  g.hit(t+2,reply);
  g.board(swap?45:i?t-1.6:0,'Attempt '+(i%4+1),cover+' cover · '+hits+' hit');
  g.board(t+2.1,net+': Mine!',base+' covers');
  g.cue(t+2.1,net+' calls mine',base+' covers the vacated half. Cross only after the call.',!i?'Cover':null);
  g.move(t+2.2,t+3.45,net,swap?247:197,swap?208:336,true);
  g.move(t+2.2,t+3.5,base,swap?294:135,swap?94:475,true);
  g.hit(t+4,net,'volley');
  const x=swap?157:i===2?188:279,y=swap?421:132;
  g.land(t+5.68,x,y);
  cover+=+((g.at(t+4,base)[0]<220)!==swap);
  g.board(t+4,'Covered +1',cover+' cover · '+hits+' hit');
  hits+=+(deep(x,y)&&(x<220)===swap);
  g.board(t+5.68,'First bounce',cover+' + '+hits+' = '+(cover+hits));
  g.cue(t+5.68,i===2?'Covered, off target':'Stop on landing','Walk back into place. Check all three before another feed.',i===2?'Miss':i===0?'Reset':null);
  if(!swap){
    g.move(t+6,t+8,net,133,336);
    g.move(t+6,t+8,base,248,475);
  }
}
g.change(41.6,'FOUR ATTEMPTS · 7 / 8','B intercepts','C covers · A replies',3.4);
g.cue(41.6,'Walk round the posts','View turns with A. C now feeds. Mirror the starting side after all three rotate.','Rotate');
g.cue(46,'C starts from the far end','B starts on the far right in this reversed view. Aim into the shaded half.','Restart');
g.print([[0,'Leave room','C starts on the left. A feeds B. The shaded half is the target.'],
[5.1,'Through middle','B replies softly through the middle and away from C.'],
[5.7,'Call before moving','C calls mine and crosses. A covers left behind the volley path.'],
[7.12,'Intercept','C volleys into the far right backcourt. Stop at first landing.'],
[27.1,'Separate points','The call and cover score even when the volley misses its target.'],
[48.1,'After four','View turns. C feeds, A replies, B intercepts. Mirror after all roles.']]);
export default g.finish(57);