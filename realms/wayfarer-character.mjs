import {motionTraits,limbContact,plantedStep,stepCycle,humanoidPlan,HUMANOID_GAIT_RATE,HUMANOID_VISUAL_REACH} from './procedural-locomotion.mjs';
// Blender-space bind positions are normalized to each body's standing height.
let rigData=null,armorData=null,request=null;
export function loadWayfarerCharacters(){
 return request??=Promise.all([import('./wayfarer-character-data.mjs'),import('./wayfarer-armor-data.mjs')]).then(([base,armor])=>{
  armorData=armor.default;
  return rigData=base.default;
 }).catch(()=>{
  request=null;
  return null;
 });
}
export const wayfarerCharactersReady=()=>rigData!==null;

const decoded=new WeakMap(),rigIndex=new WeakMap();
const identity=[0,0,0,1],zero=[0,0,0];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,t)=>[a[0]*t,a[1]*t,a[2]*t];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>Math.hypot(...a);
const unit=a=>mul(a,1/(norm(a)||1));
const bound=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function spin(a,b){
 const [x,y,z,w]=a,[u,v,t,k]=b;
 return [w*u+x*k+y*t-z*v,w*v-x*t+y*k+z*u,w*t+x*v-y*u+z*k,w*k-x*u-y*v-z*t];
}
const tilt=x=>[Math.sin(x*.5),0,0,Math.cos(x*.5)];
const curl=y=>[0,Math.sin(y*.5),0,Math.cos(y*.5)];
function rotate(q,a){
 const c=mul(cross(q,a),2);
 return add(add(a,mul(c,q[3])),cross(q,c));
}
function align(from,to){
 const a=unit(from),b=unit(to),axis=cross(a,b),w=1+dot(a,b);
 if(w<1e-7)return [...unit(cross(a,Math.abs(a[0])<.75?[1,0,0]:[0,1,0])),0];
 const n=Math.hypot(...axis,w)||1;
 return [...mul(axis,1/n),w/n];
}
const apply=(pose,point)=>add(rotate(pose.q,point),pose.t);
const around=(q,bind,at)=>({q,t:sub(at,rotate(q,bind))});
const reject=(v,axis)=>sub(v,mul(axis,dot(v,axis)));
function gripBasis(rig,index,side){
 const suffix=side<0?'.R':'.L';
 const [,,wrist]=rig.bones[index.get('hand'+suffix)];
 const [,,thumb]=rig.bones[index.get('Index.01'+suffix)];
 const [,,little]=rig.bones[index.get('Little.01'+suffix)];
 const across=unit(sub(thumb,little));
 const forward=unit(reject(sub(mul(add(thumb,little),.5),wrist),across));
 return {across,forward};
}
function boneSet(rig){
 if(!rigIndex.has(rig))rigIndex.set(rig,new Map(rig.bones.map(([name],i)=>[name,i])));
 return rigIndex.get(rig);
}

function aimArm(rig,index,poses,i,parent,target,pole=null){
 const [name,,base,tip]=rig.bones[i];
 const next=index.get('forearm'+name.slice(-2)),[,,elbowBind,wristBind]=rig.bones[next];
 const shoulder=apply(parent,base),toward=sub(target,shoulder),dir=unit(toward);
 if(norm(toward)<1e-5)return false;
 const upper=sub(tip,base),lower=sub(wristBind,elbowBind);
 const l1=norm(upper),l2=norm(lower),d=bound(norm(toward),Math.abs(l1-l2)+.002,l1+l2-.002);
 const natural=rotate(parent.q,upper);
 let bend=reject(pole??natural,dir);
 if(norm(bend)<.006)bend=cross(dir,[Math.sign(base[0]),0,.3]);
 const along=(l1*l1-l2*l2+d*d)/(2*d),across=Math.sqrt(Math.max(0,l1*l1-along*along));
 const elbow=add(shoulder,add(mul(dir,along),mul(unit(bend),across))),hand=add(shoulder,mul(dir,d));
 const q1=spin(align(natural,sub(elbow,shoulder)),parent.q);
 const q2=spin(align(rotate(q1,lower),sub(hand,elbow)),q1);
 poses[i]=around(q1,base,shoulder);
 poses[next]=around(q2,elbowBind,elbow);
 return true;
}
const footCycle=(phase,side,stance=.56)=>stepCycle(phase,side>0?0:.5,stance);
const pivot=z=>[0,0,Math.sin(.5*z),Math.cos(.5*z)];
// Fallback for actors without terrain samples.
const walkRate=(child,run)=>(Math.PI/4)/(1.028+.936*run)*(child?1.5:1);
const supportTime=run=>.51-.275*run;
const walkPhase=pose=>pose.ground?.phase??(pose.phase*walkRate(pose.child,pose.motion.run)+Math.PI*.44);
function groundFeet(rig,index,actor,pose){
 const {sample,state}=pose.footPlacement;
 const contacts=state.feet;
 const goal=Math.min(1,pose.stride*2.5),moving=actor.gaitMoving??goal>.012;
 const {fore,side:lateral}=pose.travel;
 const c=Math.cos(pose.yaw),s=Math.sin(pose.yaw),scale=pose.scale;
 const toWorld=(x,y)=>[actor.x+(-c*y-s*x)*scale,actor.y+(-s*y+c*x)*scale];
 const toLocal=([x,y])=>[(-s*(x-actor.x)+c*(y-actor.y))/scale,(-c*(x-actor.x)-s*(y-actor.y))/scale];
 const heading=toWorld(lateral,-fore).map((v,i)=>(v-[actor.x,actor.y][i])/scale);
 const section=offset=>sample(actor.x+heading[0]*offset,actor.y+heading[1]*offset).z;
 const grade=moving?bound((section(.39)-section(-.39))/.78,-.75,.78):0;
 const elapsed=bound(state.time-(state.gradeAt??state.time-1/60),0,.1);
 // Load progressively on departure and keep supporting a settling foot.
 const weight=state.load=goal+((state.load??goal)-goal)*Math.exp(-elapsed*(moving?17:13));
 state.grade=(state.grade??0)+(grade-(state.grade??0))*(1-Math.exp(-elapsed*10));
 state.gradeAt=state.time;
 const incline=weight*bound(Math.atan(state.grade)*.73,-.075,.36);
 // A lateral shuffle covers less distance. Integrate the change of rate
 // so a turn cannot instantaneously advance or rewind the current step.
 const {run,tempo,effort,drift}=pose.motion;
 const sprint=run*(1-.73*bound(Math.abs(state.grade)*3,0,1));
 // A sidestep is a short shuffle, even with the run modifier held.
 const across=Math.abs(lateral);
 const {cadence,stance,lead,swing}=humanoidPlan(sprint,across,scale,tempo,pose.duck,state.grade);
 const advance=Math.max(0,pose.phase-(state.previousGait??pose.phase));
 // Keep the step clock continuous through input taps. Rebase a stale
 // landing at its last visible position on a cut, never at the old goal.
 const cut=moving&&state.heading&&heading[0]*state.heading[0]+heading[1]*state.heading[1]<.56;
 if(moving&&(cut||!state.wasMoving)){
  for(const row of contacts)if(row){
   row.landing=null;row.landingYaw=null;row.ground=row.last;row.startYaw=row.yaw;
  }
 }
 if(moving)state.heading=heading;
 // Integrate displacement. Start in double support, then pick the
 // unweighted foot up first. Never rewind the clock when the heading flips.
 const rate=moving&&state.wasMoving&&!cut ? .5*(cadence+(state.rate??cadence)):cadence;
 state.rate=cadence;
 const phase=state.phase=(state.phase??0)+Math.min(1.36,advance*rate);
 state.wasMoving=moving;
 state.previousGait=pose.phase;
 const step=phase/Math.PI;
 const progress=step-Math.floor(step);
 const ramp=(start,end)=>{const u=bound((progress-start)/(end-start),0,1);return u*u*(3-2*u);};
 const loading=ramp(0,.22),push=ramp(.25,.57),transfer=ramp(.64,1);
 // Yield at contact, rise over the supporting leg, then settle before the next step.
 const uphill=weight*bound(state.grade/.32,0,1);
 const rise=uphill*(-.024*loading+.079*push-.055*transfer);
 const sway=(1-.55*across)*(.022*weight+.007*uphill)*(1-.43*sprint)*Math.sin(phase+.10);
 // Absorb load on a yielding knee, then extend over the support foot.
 // Transfer weight over the stance leg. Momentum carries the pelvis
 // through the flight phase of a run before the other knee takes load.
 const crossWeight=state.crossWeight=across+((state.crossWeight??across)-across)*Math.exp(-elapsed*13);
 const compression=(1-.43*crossWeight)*weight*(.047+.002*sprint+(.029+.002*sprint)*Math.cos(2*phase-.36-1.04*sprint));
 const settle=(v,prev)=>v+((prev??v)-v)*Math.exp(-elapsed*16);
 const forward=state.pitch=settle(incline*fore+sprint*fore*(.234+.022*drift+.033*Math.sin(phase*2)),state.pitch);
 const lateralLean=state.bank=settle(incline*lateral+.135*sprint*lateral,state.bank);
 const hipShift=[sway+lateralLean*.078,-forward*.078,0];
 let pelvis=-compression-.016*weight-Math.max(0,incline)*.038+rise+sprint*effort*.007;
 const feet=[-1,1].map((side,i)=>{
  const suffix=side<0?'.R':'.L',ankleBind=rig.bones[index.get('foot'+suffix)][2];
  const hip=rig.bones[index.get('thigh'+suffix)][2],knee=rig.bones[index.get('shin'+suffix)][2];
  const {planted,u}=footCycle(phase,side,stance);
  // Shift the entire contact interval slightly behind the hip. Keep
  // toe-off and touchdown one full stance distance apart.
  const bias=.009*(1-sprint)*weight*fore*fore;
  const reach=lead/scale;
  const lane=ankleBind[0]*.81*(1-across)+side*(.108*across+.018*pose.duck);
  const desired=distance=>toWorld(lane+lateral*distance,ankleBind[1]-fore*distance);
  const yaw=bound(Math.atan2(lateral,Math.max(.38,fore)),-.48,.48)*weight;
  const landing=()=>{
   // Avoid committing to a full future stride during a direction change.
   const ahead=(1-u)*swing;
   const forecast=toWorld(lateral*ahead/scale,-fore*ahead/scale);
   const predicted=desired(reach-bias).map((v,k)=>v+forecast[k]-[actor.x,actor.y][k]);
   const toeShift=toWorld(Math.sin(yaw)*.039,-Math.cos(yaw)*.039).map((v,k)=>v-[actor.x,actor.y][k]);
   const tread=sample(predicted[0]+toeShift[0],predicted[1]+toeShift[1]);
   return tread.center?tread.center.map((v,k)=>v-toeShift[k]):predicted;
  };
  const foot=plantedStep(contacts,i,{planted,u},{moving,human:stance,neutral:desired(0),scale,time:state.time,
   takeoff:desired((planted?reach*(1-2*u):-reach)-bias),landing,yaw:yaw+pose.yaw});
  const angle=foot.yaw-pose.yaw;
  const turnYaw=bound(Math.atan2(Math.sin(angle),Math.cos(angle)),-.62,.62);
  // A late reversal can leave the previous world-space landing far
  // outside the hip. Keep each boot in its own lane, including at rest.
  const [rawX,rawY]=toLocal(foot.position);
  // The heel folds back in early swing. Offset only the airborne foot,
  // leaving both endpoints and the recorded world contact unchanged.
  const fold=planted||!moving?0:foot.lift*(1-u)*weight;
  const row=contacts[i],last=state.soles?.[i];
  // Longer planting distance, but never demand an anatomically impossible reach.
  const legLength=norm(sub(knee,hip))+norm(sub(ankleBind,knee));
  const range=Math.min((.207+.055*sprint)*HUMANOID_VISUAL_REACH,legLength*.84)*(1-.22*pose.duck);
  const low=ankleBind[1]-range,high=ankleBind[1]+range;
  // The rate limit is for correction, not stance travel. Account for
  // root displacement even on a long frame at a high movement speed.
  const rate=Math.max((2.10+1.55*sprint)*elapsed,advance/(8*scale)*1.45);
  const approach=(v,prev)=>last?bound(v,prev-rate,prev+rate):v;
  let x=side*bound(side*approach(rawX,last?.x),.021,.202);
  const baseY=bound(approach(rawY,last?.y),low,high);
  (state.soles??=[])[i]={x,y:baseY};
  let y=approach(baseY+fore*fold*(.014+.068*sprint),last?.out);
  // A diagonal redirect shares one correction budget between axes.
  // Stance still gets the full root travel, even at a low draw rate.
  if(last){
   const dx=x-last.x,dy=y-last.out;
   const step=Math.hypot(dx,dy),budget=Math.max((1.94+1.03*sprint)*elapsed,advance/(8*scale)*1.16);
   if(step>budget){
    x=last.x+dx*budget/step;y=last.out+dy*budget/step;
    state.soles[i].x=x;
   }
  }
  state.soles[i].out=y;
  if(Math.abs(x-rawX)+Math.abs((planted?y:baseY)-rawY)>1e-6){
   row.last=toWorld(x,planted?y:baseY);
   if(row.planted){row.ground=row.last;row.planted=false;row.idle=true;}
   else if(row.landing)row.landing=null;
  }
  const tc=Math.cos(turnYaw),ts=Math.sin(turnYaw);
  const probe=(a,b)=>sample(...toWorld(x+a*tc-b*ts,y+a*ts+b*tc));
  const heel=probe(0,.030),toe=probe(side*.028,-.109),left=probe(-.028,-.037),right=probe(.028,-.037);
  const edges=[probe(side*.053,-.179),probe(side*.004,-.179),
   probe(-.037,.047),probe(.037,.047),probe(side*.065,-.072)];
  const tread=heel.tread||toe.tread||left.tread||right.tread||edges.some(p=>p.tread);
  let lift=foot.lift*(tread?.135:.038+.078*sprint*effort)*(.72+.28*weight)*(1-.42*across)
   +fold*(tread?.018:.016+.054*sprint)*(1-.6*across);
  if(last&&!tread&&(!moving||!planted))lift=bound(lift,Math.max(0,last.lift-1.85*elapsed),last.lift+1.85*elapsed);
  state.soles[i].lift=lift;
  // Drop the toes just after push-off, lifting them again for heel strike.
  // Rotate around the ball of the foot during push-off, not the ankle.
  // Carry the heel height continuously into swing and settle before contact.
  const ease=t=>{const v=bound(t,0,1);return v*v*(3-2*v);};
  const rollGoal=tread||!moving?0:(.29+.08*sprint)*weight*Math.max(0,fore)*
   (planted?ease((u-.68)/.32):1-ease(u/.38));
  const rollOff=state.soles[i].roll=last?bound(rollGoal,(last.roll??0)-elapsed*4.6,(last.roll??0)+elapsed*4.6):rollGoal;
  const rock=rollOff+(tread||!moving||planted?0:foot.lift*(.17-.39*u+.33*sprint*(1-u)));
  const pitch=tread?0:bound(-Math.atan2(toe.z-heel.z,.139*scale),-.58,.58);
  const roll=tread?0:bound(-Math.atan2(right.z-left.z,.056*scale),-.46,.46);
  const height=tread?Math.max(heel.z,toe.z,left.z,right.z,...edges.map(p=>p.z)):heel.z+(toe.z-heel.z)*.216;
  const lowest=Math.min(heel.z,toe.z,left.z,right.z,...edges.map(p=>p.z));
  const riserClearance=tread&&height-lowest>.065?.036:0;
  const toeBack=.139*(1-Math.cos(rollOff))+ankleBind[2]*Math.sin(rollOff);
  const ankleX=x+ts*toeBack,ankleY=y-tc*toeBack;
  const z=ankleBind[2]*Math.cos(rollOff)+.139*Math.sin(rollOff)+(height-pose.height)/scale+lift+.008+riserClearance;
  const upper=norm(sub(knee,hip)),lower=norm(sub(ankleBind,knee)),span=upper+lower-.006;
  const gap=Math.hypot(ankleX-hip[0]-hipShift[0],ankleY-hip[1]-hipShift[1]);
  pelvis=Math.min(pelvis,z+Math.sqrt(Math.max(.013,span*span-gap*gap))-hip[2]);
  const turn=[0,0,Math.sin(turnYaw*.5),Math.cos(turnYaw*.5)];
  return {ankle:[ankleX,ankleY,z],turn:turnYaw,q:spin(turn,spin(curl(roll),tilt(pitch+rock)))};
 });
 // Limit upward recoil while allowing terrain clearance on the way down.
 pelvis=state.dip=Math.min(pelvis,(state.dip??pelvis)+elapsed*1.1);
 const blend=1-Math.exp(-elapsed*14);
 const armFore=state.armFore=fore+((state.armFore??fore)-fore)*(1-blend);
 const armSide=state.armSide=lateral+((state.armSide??lateral)-lateral)*(1-blend);
 return {feet,phase,pelvis:Math.max(-.27,pelvis),hipShift,forward,lateral:lateralLean,armFore,armSide,weight};
}
function walkLeg(rig,index,poses,i,parent,pose,stride,side){
 const [name,,hipBind,kneeBind]=rig.bones[i],suffix=name.slice(-2);
 const shin=index.get('shin'+suffix),foot=index.get('foot'+suffix);
 const ankleBind=rig.bones[foot][2];
 const {fore,side:lateral}=pose.travel;
 const {planted,u}=footCycle(walkPhase(pose),side,supportTime(pose.motion.run));
 const eased=u*u*(3-2*u);
 const swing=planted?1-2*u:2*eased-1;
 const lift=planted?0:Math.sin(Math.PI*u)**2;
 const reach=(.112+.026*pose.motion.run)*stride*HUMANOID_VISUAL_REACH;
 const across=ankleBind[0]*.88+lateral*swing*reach*.46;
 const placed=pose.ground?.feet[side<0?0:1];
 const ankle=placed?.ankle??[side*bound(side*across,.042,.154),
  ankleBind[1]-fore*swing*reach+side*Math.abs(lateral)*stride*.032,
  ankleBind[2]+lift*stride*((Math.abs(lateral)>.65?.041:.049)+.092*pose.motion.run)];
 const hip=apply(parent,hipBind);
 const thighBind=sub(kneeBind,hipBind),shinBind=sub(ankleBind,kneeBind);
 const toeTurn=placed?.turn??bound(Math.atan2(lateral,Math.max(.38,fore)),-.96,.96)*stride;
 const down=side<0?pose.kneel:0;
 const pole=[Math.sin(toeTurn)*(1-down),-Math.cos(toeTurn)*(1-down),-down];
 const {knee,end:footAt}=limbContact(hip,ankle,norm(thighBind),norm(shinBind),pole);
 const thighQ=align(thighBind,sub(knee,hip));
 const shinQ=spin(align(rotate(thighQ,shinBind),sub(footAt,knee)),thighQ);
 const turn=[0,0,Math.sin(toeTurn*.5),Math.cos(toeTurn*.5)];
 const footQ=placed?.q??spin(turn,tilt(lift*stride*.22));
 poses[i]=around(thighQ,hipBind,hip);
 poses[shin]=around(shinQ,kneeBind,knee);
 poses[foot]=around(footQ,ankleBind,footAt);
}
function posesFor(rig,index,look){
 const poses=[],stride=bound(look.stride,0,1.35);
 const walking=look.travel&&(look.ground||stride>.001)&&Number.isFinite(look.phase);
 const stepWeight=look.kick||look.kneel||look.duck||look.seat!=null?Math.min(1,stride*2.5):(look.ground?.weight??Math.min(1,stride*2.5));
 const phase=walkPhase(look);
 const drive=walking?Math.cos(phase-.18)*stepWeight:0;
 const swing=drive*(look.ground?.armFore??look.travel?.fore??1);
 const sprint=walking?look.motion.run*look.motion.effort:0;
 const twist=swing*(look.hands?.some(Boolean)?.031+.038*sprint:.065+.081*sprint);
 for(const [i,[name,parent,base]] of rig.bones.entries()){
  if(poses[i])continue;
  const inherited=poses[parent]??{q:identity,t:zero};
  const side=name.endsWith('.L')?1:name.endsWith('.R')?-1:0;
  const step=stride*Math.sin(look.phase*HUMANOID_GAIT_RATE)*side;
  if(walking&&name==='pelvis'){
   const dip=look.ground?-look.ground.pelvis:(.045+.009*Math.abs(look.travel.side))*stepWeight;
   const forward=look.ground?.forward??.18*sprint,lateral=look.ground?.lateral??0;
   const q=spin(inherited.q,spin(pivot((look.saddleTurn??0)-twist),spin(curl(lateral*.34),tilt(forward*.34))));
   const shift=look.ground?.hipShift??[.014*Math.cos(phase)*stepWeight,0,0];
   poses[i]=around(q,base,add(apply(inherited,base),[shift[0],shift[1],-dip]));
   continue;
  }
  if(walking&&name.startsWith('thigh.')){
   walkLeg(rig,index,poses,i,inherited,look,stepWeight,side);
   continue;
  }
  const target=name.startsWith('upper_arm.')?look.hands?.[side<0?0:1]:null;
  if(target&&aimArm(rig,index,poses,i,inherited,target))continue;
  if(!target&&walking&&(stepWeight>0||look.duck>.001)&&name.startsWith('upper_arm.')&&!look.mounted&&look.seat==null){
   // Free arm pendulum. Shoulder leads, elbow folds on the forward
   // pass, then the relaxed hand trails. Prop constraints take priority.
   const tempo=look.motion.tempo,lag=.20+.095*side*look.motion.drift;
   const a=phase-lag+.73*sprint,advance=look.ground?.armFore??look.travel.fore,strafe=look.ground?.armSide??look.travel.side;
   // At left heel strike the right hand leads. Flex and wrist motion
   // trail shoulder rotation. Weapon IK above retains priority.
   const pendulum=side*(Math.cos(a)+.045*Math.sin(2*a))*advance;
   const flex=.32-.145*Math.cos(a-.49)*side*advance+.87*sprint;
   const arc=pendulum*(.29+.35*sprint)*tempo;
   const upperAngle=arc+.5*flex-.095*sprint;
   const lowerAngle=upperAngle-flex;
   const upper=norm(sub(rig.bones[i][3],base)),lower=norm(sub(...rig.bones[index.get('forearm'+name.slice(-2))].slice(2,4)));
   const shoulder=apply(inherited,base);
   const arm=[side*(.072-.023*sprint)+.022*strafe*Math.cos(a),
    upper*Math.sin(upperAngle)+lower*Math.sin(lowerAngle)-.018-.047*sprint,
    -upper*Math.cos(upperAngle)-lower*Math.cos(lowerAngle)+.021+.017*sprint];
   const rest=apply(inherited,rig.bones[index.get('hand'+name.slice(-2))][2]);
   const free=add(rest,mul(sub(add(shoulder,arm),rest),stepWeight));
   const low=add(shoulder,[side*.105,-.15+.16*pendulum*stepWeight+look.kneel*(side<0?.156:.036),
    -.295+look.kneel*(side<0?-.027:.063)]);
   const goal=add(free,mul(sub(low,free),Math.max(look.duck,look.kneel)));
   if(aimArm(rig,index,poses,i,inherited,goal,[side*.29,.91,-.28]))continue;
  }
  let x=0;
  if(name.startsWith('thigh.'))x=.35*step;
  else if(name.startsWith('shin.'))x=Math.max(0,step)*.36;
  else if(name.startsWith('foot.'))x=-.13*step;
  else if(name.startsWith('upper_arm.'))x=walking?(.25+.47*sprint)*swing*side:-.32*step;
  else if(name.startsWith('forearm.'))x=walking?-.15*stepWeight-.84*sprint+(.11+.18*sprint)*side*swing:-.08*Math.abs(step);
  else if(name==='spine')x=look.lean*.6+(look.ground?.forward??0)*.42+(look.rideCut??0)*.31;
  else if(name==='chest')x=look.lean*.4+(look.ground?.forward??0)*.24;
  const finger=/^(Thumb|Index|Middle|Ring|Little)\.0([1-3])\.[LR]$/.exec(name);
  const grip=finger?look.grips?.[side<0?0:1]??0:0;
  const flex=grip*side*(finger?.[1]==='Thumb'?.14:[.35,.52,.25][Number(finger?.[2])-1]||0);
  let q=x?spin(inherited.q,tilt(x)):flex?spin(inherited.q,curl(flex)):inherited.q;
  if(look.ground&&(name==='spine'||name==='chest'))q=spin(q,curl(look.ground.lateral*.33));
  if(look.mounted&&name==='spine')q=spin(q,pivot(-look.saddleTurn));
  if(walking){
   // Oppose pelvis rotation at the shoulders and stabilize the gaze.
   if(name==='spine'||name==='chest'){
    q=spin(q,spin(pivot(twist+(look.wind??0)*.5),tilt((look.breath??0)*.5)));
   }
   if(name==='neck')q=spin(q,spin(pivot(-twist-(look.wind??0)*.8),tilt(-.52*(look.ground?.forward??0))));
   if(name.startsWith('upper_arm.'))q=spin(q,curl(.14*side*drive*look.travel.side));
  }
  if(walking&&name.startsWith('hand.')&&!look.hands?.[side<0?0:1]&&!look.mounted)
   q=spin(q,spin(tilt(stepWeight*(.07+.095*side*Math.sin(phase-.36))),curl(side*.085*stepWeight)));
  const gripAxis=name.startsWith('hand.')?look.gripAxes?.[side<0?0:1]:null;
  if(gripAxis){
   const {across,forward}=gripBasis(rig,index,side),axis=unit(gripAxis);
   const aimed=align(across,axis),from=rotate(aimed,forward);
   const wrist=reject(rotate(inherited.q,forward),axis);
   const to=norm(wrist)>.18?unit(wrist):from;
   const angle=Math.atan2(dot(axis,cross(from,to)),dot(from,to));
   q=spin([...mul(axis,Math.sin(angle/2)),Math.cos(angle/2)],aimed);
  }
  const palmPose=look.freePalm;
  if(!gripAxis&&name.startsWith('hand.')&&palmPose?.side===side){
   const {across,forward}=gripBasis(rig,index,side);
   const fingerLine=rotate(q,forward),normal=rotate(q,mul(cross(forward,across),side));
   const desired=reject(palmPose.up,fingerLine);
   if(norm(desired)>.01){
    const roll=Math.atan2(dot(fingerLine,cross(normal,desired)),dot(normal,desired))*palmPose.weight;
    const wrist=bound(roll,-1.45,1.45);
    q=spin([...mul(fingerLine,Math.sin(wrist*.5)),Math.cos(wrist*.5)],q);
   }
  }
  poses[i]=around(q,base,apply(inherited,base));
 }
 return poses;
}
function palm(rig,index,frames,side,fitted=false){
 const i=index.get(side<0?'hand.R':'hand.L'),[,,a,b]=rig.bones[i];
 if(fitted){
  const {across,forward}=gripBasis(rig,index,side);
  let inward=unit(cross(forward,across));
  if(inward[0]*side>0)inward=mul(inward,-1);
  return apply(frames[i],add(add(a,mul(forward,norm(sub(b,a))*.72)),mul(inward,.014)));
 }
 return apply(frames[i],add(add(a,mul(sub(b,a),.33)),[-side*.009,0,0]));
}
function pinch(rig,index,frames,side){
 const suffix=side<0?'.R':'.L';
 const thumb=index.get('Thumb.02'+suffix),finger=index.get('Index.02'+suffix);
 return mul(add(apply(frames[thumb],rig.bones[thumb][3]),apply(frames[finger],rig.bones[finger][2])),.5);
}
function supportFrames(rig,index,frames,pose){
 const {side,offset,weight=1,cheek=0}=pose.support;
 const hand=side<0?1:0,fitted=i=>Boolean(pose.gripAxes?.[i]);
 const bowContact=add(palm(rig,index,frames,side,fitted(1-hand)),offset);
 const cheekPoint=cheek?apply(frames[index.get('head')],[-side*.073,-.037,.892]):bowContact;
 const contact=add(bowContact,mul(sub(cheekPoint,bowContact),cheek));
 const rest=palm(rig,index,frames,-side,fitted(hand));
 const want=add(rest,mul(sub(contact,rest),weight));
 const hands=[...(pose.hands??[])];
 hands[hand]=want;
 const first=posesFor(rig,index,{...pose,hands});
 const palmPoint=palm(rig,index,first,-side,fitted(hand));
 const fingers=cheek?pinch(rig,index,first,-side):palmPoint;
 const point=add(palmPoint,mul(sub(fingers,palmPoint),cheek));
 hands[hand]=add(want,sub(want,point));
 return posesFor(rig,index,{...pose,hands});
}

function unpack(record){
 if(decoded.has(record))return decoded.get(record);
 const bytes=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
 const [xyz,tri,weights,materials,targets]=record;
 const value={points:new Int16Array(bytes(xyz).buffer),faces:new Uint16Array(bytes(tri).buffer),
  weights:bytes(weights),materials,targets,morphs:new Map(),restShapes:new Map(),inks:new Map()};
 value.weightFactors=Float64Array.from(value.weights,(v,i)=>i%2?v/255:0);
 // Pack nonzero influences in their original authored order. No weight
 // renormalization; exact same floating-point operations for each bone.
 const count=value.points.length/3,offsets=new Uint32Array(count+1),bones=[],factors=[];
 for(let i=0;i<count;i++){
  offsets[i]=bones.length;
  for(let j=i*8;j<i*8+8;j+=2)if(value.weightFactors[j+1]){
   bones.push(value.weights[j]);factors.push(value.weightFactors[j+1]);
  }
 }
 offsets[count]=bones.length;
 value.influenceOffsets=offsets;value.influenceBones=Uint8Array.from(bones);value.influenceFactors=Float64Array.from(factors);
 decoded.set(record,value);
 return value;
}
function morph(data,key){
 if(!Object.hasOwn(data.targets,key))return null;
 if(!data.morphs.has(key)){
  const encoded=atob(data.targets[key]);
  data.morphs.set(key,new Int16Array(Uint8Array.from(encoded,v=>v.charCodeAt(0)).buffer));
 }
 return data.morphs.get(key);
}
const slots=['tunic','belt','trousers','boots'];
const styleInk={
 indigo:['#5c6b83','#8d9bb1'],
 iron:['#4e413e','#aea8a2'],
 charcoal:['#514e53','#777078'],
 black:['#36343b','#62535b']
};
function tinted(hex,factor){
 const number=parseInt(hex.slice(1),16);
 return '#'+[16,8,0].map(i=>Math.min(255,Math.round(((number>>>i)&255)*factor)).toString(16).padStart(2,'0')).join('');
}
function inkFor([name,ink],visual,choice){
 const key=name.toLowerCase();
 if(key.startsWith('skin'))return tinted(visual.skin,key.includes('ear')?.88:1);
 if(key.includes('stubble')){
  const a=parseInt(visual.skin.slice(1),16),b=parseInt(visual.hair.slice(1),16);
  return '#'+[16,8,0].map(i=>Math.round(((a>>>i)&255)*.60+((b>>>i)&255)*.40).toString(16).padStart(2,'0')).join('');
 }
 if(key.startsWith('hair'))return tinted(visual.hair,/highlight/.test(key)?1.26:/light plane/.test(key)?1.11:/shadow/.test(key)?.63:1);
 if(key.startsWith('iris'))return visual.eyes??'#694f3a';
 if(!styleInk[choice])return ink;
 const [main,trim]=styleInk[choice];
 return tinted(/oat|bronze|turn(ed|over)|binding/.test(key)?trim:main,
  /shadow|shade|lining|facing|outsole/.test(key)?.70:/light/.test(key)?1.14:1);
}
function vertexShape(x,y,z,slot,choice){
 // The alternate cuts keep the collar, waistband, and ankle joins.
 if(slot==='tunic'&&choice==='indigo')z+=.027*bound((.51-z)/.075,0,1);
 if(slot==='trousers'&&choice==='charcoal')y*=1-.075*bound((.39-z)/.20,0,1);
 if(slot==='boots'&&choice==='black')y-=.012*bound((.095-z)/.095,0,1);
 return [x,y,z];
}
function affine({q,t}){
 const x=rotate(q,[1,0,0]),y=rotate(q,[0,1,0]),z=rotate(q,[0,0,1]);
 return [x[0],y[0],z[0],t[0],x[1],y[1],z[1],t[1],x[2],y[2],z[2],t[2]];
}
function skinPart(record,look,matrices,slot){
 const data=unpack(record),shapeKey=Object.hasOwn(data.targets,look.head)?look.head:Object.hasOwn(data.targets,look.body)?look.body:'',choice=look[slot];
 const cut=slot==='tunic'&&choice==='indigo'||slot==='trousers'&&choice==='charcoal'||slot==='boots'&&choice==='black'?choice:'';
 const restKey=shapeKey+'/'+cut,vertices=new Array(data.points.length/3);
 let rest=data.restShapes.get(restKey);
 if(!rest){
  const shape=shapeKey?morph(data,shapeKey):null;
  rest=new Float64Array(data.points.length);
  for(let i=0;i<data.points.length;i+=3){
   const [u,w,h]=vertexShape((data.points[i]+(shape?.[i]??0))*.0001,(data.points[i+1]+(shape?.[i+1]??0))*.0001,(data.points[i+2]+(shape?.[i+2]??0))*.0001,slot,choice);
   rest[i]=u;rest[i+1]=w;rest[i+2]=h;
  }
  if(data.restShapes.size>=24)data.restShapes.delete(data.restShapes.keys().next().value);
  data.restShapes.set(restKey,rest);
 }
 // Character morphology, cut and weight fractions never change during
 // a pose. Reuse exact double-precision bind vertices; animate every bone
 // and preserve the authored model, equipment anchors and skin tones.
 const weights=data.influenceFactors,bones=data.influenceBones,offsets=data.influenceOffsets;
 for(let v=0,i=0;i<rest.length;i+=3,v++){
  const u=rest[i],w=rest[i+1],h=rest[i+2];
  let x=0,y=0,z=0;
  const end=offsets[v+1];
  for(let j=offsets[v];j<end;j++){
   const weight=weights[j],m=matrices[bones[j]];
   x+=(u*m[0]+w*m[1]+h*m[2]+m[3])*weight;
   y+=(u*m[4]+w*m[5]+h*m[6]+m[7])*weight;
   z+=(u*m[8]+w*m[9]+h*m[10]+m[11])*weight;
  }
  vertices[i/3]=[x,y,z];
 }
 return {vertices,faces:data.faces,materials:data.materials,inkBank:data.inks,choice};
}

function harnessFrame(tunic,chest,world,worldVector){
 const inverse=[-chest.q[0],-chest.q[1],-chest.q[2],chest.q[3]];
 const points=tunic.vertices.map(point=>rotate(inverse,sub(point,chest.t)));
 function depth(x,z,rear){
  let result=rear?-Infinity:Infinity,found=false;
  for(const p of points)if(Math.abs(p[0]-x)<.058&&Math.abs(p[2]-z)<.062){
   found=true;result=rear?Math.max(result,p[1]):Math.min(result,p[1]);
  }
  return found?result:rear?.069:-.078;
 }
 function shoulder(x,y){
  let result=-Infinity;
  for(const p of points)if(Math.abs(p[0]-x)<.032&&Math.abs(p[1]-y)<.038&&p[2]>.73)result=Math.max(result,p[2]);
  return result===-Infinity?.806:result+.006;
 }
 const at=(x,y,z)=>world(apply(chest,[x,y,z]));
 const y=Math.max(depth(0,.68,true),depth(0,.76,true))+.009;
 return {
  origin:at(0,y,.706),axis:worldVector(rotate(chest.q,[0,0,1])),right:worldVector(rotate(chest.q,[-1,0,0])),
  stow:distance=>at(0,y+distance,.73),
  straps:[-.089,.089].map(x=>{
   const rear=depth(x,.799,true)+.008,front=depth(x,.799,false)-.008;
   return [
    at(x,y+.022,.64),
    at(x,depth(x,.755,true)+.013,.768),
    at(x,rear,shoulder(x,rear)),
    at(x,0,shoulder(x,0)),
    at(x,front,shoulder(x,front)),
    at(x,depth(x,.776,false)-.012,.782),
    at(x*.88,depth(x,.716,false)-.018,.716),
    at(x*.94,depth(x,.635,false)-.014,.635)
   ];
  })
 };
}

export function addWayfarerCharacter(mesh,actor,look,visual,pose){
 const rig=rigData?.[visual.presentation];if(!rig)return null;
 const armorSets=armorData[visual.presentation];
 const worn=Object.hasOwn(armorSets,actor.armor)?armorSets[actor.armor]:null;
 const index=boneSet(rig);
 const motion=motionTraits(actor);
 // Normal player speed varies with terrain and buffs. Follow the simulation
 // while it owns the stride, and blend transitions on the foot contact clock.
 if(actor.role&&actor.strideLease!=null&&!pose.mounted){
  const state=pose.footPlacement?.state,goal=actor.sprinting?1:0;
  if(state){
   const dt=bound(state.time-(state.runAt??state.time),0,.1);
   state.runAt=state.time;
   state.runWeight=goal+((state.runWeight??goal)-goal)*Math.exp(-dt*13);
   motion.run=state.runWeight;
  }else motion.run=goal;
 }
 const contact=pose.footPlacement?.state;
 const goal=actor.sneaking&&!pose.mounted&&!Number.isFinite(pose.seat)?1:0;
 // Delay planting a knee across short gaps in movement input. Lift
 // it immediately on departure, before a full walking stride develops.
 const moving=actor.gaitMoving??pose.stride>.035;
 let duck=goal,kneel=moving?0:goal;
 if(contact){
  const dt=bound(contact.time-(contact.duckAt??contact.time),0,.1);
  duck=contact.duck=goal+((contact.duck??goal)-goal)*Math.exp(-dt*13);
  if(moving||!goal)contact.lastTravel=contact.time;
  const rest=goal&&!moving&&contact.time-(contact.lastTravel??-Infinity)>.105;
  const k=contact.kneeBlend=bound((contact.kneeBlend??kneel)+dt*(rest?2.75:-5),0,1);
  kneel=k*k*(3-2*k);
  contact.duckAt=contact.time;
 }
 motion.run*=1-.85*duck;
 pose={...pose,motion,duck,kneel};
 if(actor.child)pose={...pose,child:true};
 if(Number.isFinite(pose.seat)){
  const pelvis=rig.bones[index.get('pelvis')][2];
  const feet=['.R','.L'].map((suffix,i)=>{
   const bind=rig.bones[index.get('foot'+suffix)][2];
   if(pose.mounted){
    const side=i?1:-1,turn=pose.saddleTurn+side*.41;
    return {ankle:rotate(pivot(pose.saddleTurn),[side*.219,-.092,.135]),turn,q:pivot(turn)};
   }
   return {ankle:[bind[0]+(i?1:-1)*.018,-.245,bind[2]],turn:0,q:identity};
  });
  pose={...pose,stride:0,ground:{feet,pelvis:pose.mounted?pose.seat-pelvis[2]:bound(pose.seat+.035-pelvis[2],-.22,-.043),forward:0,lateral:0}};
 }else if(pose.footPlacement&&pose.travel)pose={...pose,ground:groundFeet(rig,index,actor,pose)};
 if((duck>.001||kneel>0)&&!Number.isFinite(pose.seat)&&pose.travel){
  // Move the pelvis back over the heels. Keep foot targets in world
  // space so the thigh and shin solve the bend at full bone length.
  const g=pose.ground??{feet:['.R','.L'].map(suffix=>({
   ankle:rig.bones[index.get('foot'+suffix)][2],turn:0,q:identity})),
   pelvis:0,forward:0,lateral:0,hipShift:[0,0,0]};
  // Forward is local -Y. Keep the lead boot flat, fold the hind
  // shin back and roll up on the toe. Use separate terrain samples for
  // the knee and the boots so the stance follows a sloped floor.
  const groundAt=(x,y)=>{
   if(!pose.footPlacement)return 0;
   const c=Math.cos(pose.yaw)*pose.scale,s=Math.sin(pose.yaw)*pose.scale;
   return (pose.footPlacement.sample(actor.x-c*y-s*x,actor.y-s*y+c*x).z-pose.height)/pose.scale;
  };
  const kneeFloor=kneel?bound(groundAt(-.078,-.024),-.12,.12):0;
  const feet=g.feet.map((foot,i)=>{
   if(!kneel)return foot;
   const x=i?.105:-.086,y=i?-.19:.174;
   const z=i?.091+groundAt(x,y-.045):.184+bound(groundAt(x,y),kneeFloor-.08,kneeFloor+.08);
   const turn=i?.12:-.045,rotation=spin(pivot(turn),tilt(i?0:1.18));
   const sign=dot(rotation,foot.q)<0?-1:1;
   const q=foot.q.map((n,k)=>n*(1-kneel)+rotation[k]*sign*kneel);
   const ankle=add(foot.ankle,mul(sub([x,y,z],foot.ankle),kneel));
   ankle[2]+=(i?.014:.035)*4*kneel*(1-kneel);
   return {ankle,turn:foot.turn+(turn-foot.turn)*kneel,q:q.map(n=>n/Math.hypot(...q))};
  });
  const sneak=g.pelvis*(1-.56*duck)-.147*duck;
  const pelvis=sneak+(kneeFloor-.285-sneak)*kneel;
  const hips=[g.hipShift[0]*(1-kneel),g.hipShift[1]+.062*duck,0];
  pose={...pose,ground:{...g,feet,pelvis,hipShift:hips,
   forward:g.forward*(1-.54*duck)+.61*duck-.24*kneel}};
 }
 if(pose.kick&&!pose.mounted&&!Number.isFinite(pose.seat)){
  const k=pose.kick,feet=['.R','.L'].map((suffix,i)=>{
   const bind=rig.bones[index.get('foot'+suffix)][2],existing=pose.ground?.feet?.[i];
   if(i)return existing??{ankle:[...bind],turn:0,q:identity};
   return {ankle:[bind[0],bind[1]-.09*k.lift-.34*k.extend,bind[2]+.18*k.lift+.12*k.extend],turn:0,q:tilt(-.32*k.extend)};
  });
  pose={...pose,stride:0,ground:{...(pose.ground??{pelvis:0,forward:0,lateral:0,hipShift:[0,0,0]}),feet}};
 }
 const base=posesFor(rig,index,pose);
 const frames=pose.support?supportFrames(rig,index,base,pose):base;
 const matrices=frames.map(affine);
 const parts=rig.body.map(record=>skinPart(record,look,matrices));
 if(rig.hair[look.hair])parts.push(skinPart(rig.hair[look.hair],look,matrices));
 if(!actor.child&&!(Number.isFinite(actor.age)&&actor.age<18)&&rig.beard[look.beard])parts.push(skinPart(rig.beard[look.beard],look,matrices));
 let floor=0,tunic,belt;
 for(const slot of slots){
  if(slot==='belt'&&look.belt==='none')continue;
  const armor=slot==='tunic'&&worn;
  const part=armor?skinPart(armor,look,matrices):skinPart(rig.outfit[slot],look,matrices,slot);
  if(slot==='tunic')tunic=part;
  if(slot==='belt')belt=part;
  if(slot==='boots'&&!pose.ground)floor=Math.min(...part.vertices.map(v=>v[2]));
  parts.push(part);
 }
 const c=Math.cos(pose.yaw)*pose.scale,s=Math.sin(pose.yaw)*pose.scale;
 const world=([x,y,z])=>[actor.x-c*y-s*x,actor.y-s*y+c*x,pose.height+(z-floor)*pose.scale];
 const worldVector=([x,y,z])=>[-c*y-s*x,-s*y+c*x,z*pose.scale];
 if(mesh.captureBones){
  for(const [i,[name,,at,end]] of rig.bones.entries()){
   if(/^(pelvis|spine|chest|neck|head|upper_arm|forearm|hand|thigh|shin|foot)(\.|$)/.test(name))
    mesh.captureBones[name]=[world(apply(frames[i],at)),world(apply(frames[i],end))];
  }
 }
 const colorKeys=new Map();
 for(const {vertices,faces,materials,inkBank,choice} of parts){
  let key=colorKeys.get(choice);
  if(key===undefined){key=[visual.skin,visual.hair,visual.eyes,choice].join('/');colorKeys.set(choice,key);}
  let inks=inkBank.get(key);
  if(!inks){inks=materials.map(row=>inkFor(row,visual,choice));if(inkBank.size>=64)inkBank.delete(inkBank.keys().next().value);inkBank.set(key,inks);}
  if(mesh.indexedTriangles)mesh.indexedTriangles(vertices,faces,inks,[actor.x,actor.y,c,s,pose.height,floor,pose.scale]);
  else {const points=vertices.map(world);for(let i=0;i<faces.length;i+=4)mesh.tri(points[faces[i]],points[faces[i+1]],points[faces[i+2]],inks[faces[i+3]]);}
 }
 return {bindPoint:(bone,point)=>world(apply(frames[index.get(bone)],point)),pinch:side=>world(pinch(rig,index,frames,side)),hand:side=>world(palm(rig,index,frames,side,Boolean(pose.gripAxes?.[side<0?0:1]))),
  grip:side=>{
   const i=index.get(side<0?'hand.R':'hand.L'),{across,forward}=gripBasis(rig,index,side);
   return {axis:worldVector(rotate(frames[i].q,across)),right:worldVector(rotate(frames[i].q,forward))};
  },
  belt:pose.belt?side=>{
   // Find the actual outside of the deformed waist, including the clothing
   // or armor over it. The attachment follows skeletal motion and body morphs.
   const pelvis=frames[index.get('pelvis')],inv=[-pelvis.q[0],-pelvis.q[1],-pelvis.q[2],pelvis.q[3]];
   let edge=null,score=-Infinity;
   for(const part of [belt,tunic]){
    for(const point of part?.vertices??[]){
     const v=rotate(inv,sub(point,pelvis.t));
     if(v[2]<.575||v[2]>.643||Math.abs(v[1])>.062)continue;
     const value=side*v[0]-.25*Math.abs(v[1]+.016)-.20*Math.abs(v[2]-.612);
     if(value>score){score=value;edge=v;}
    }
   }
   edge??=[side*.09,-.016,.612];
   return {contact:world(apply(pelvis,edge)),out:worldVector(rotate(pelvis.q,[side,0,0])),up:worldVector(rotate(pelvis.q,[0,0,1])),forward:worldVector(rotate(pelvis.q,[0,-1,0]))};
  }:null,
  back:pose.back?harnessFrame(tunic,frames[index.get('chest')],world,worldVector):null};
}
