const TAU=Math.PI*2;
// Presentation only: humanoid walk/run cycles cover twice the original travel
// distance. Keep actual locomotion and non-humanoid animal gait untouched.
export const HUMANOID_GAIT_RATE=.5;
export const HUMANOID_VISUAL_REACH=1.5;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,u)=>a+(b-a)*u;
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const unit=v=>mul(v,1/(Math.hypot(...v)||1));
const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);

export function stepCycle(phase,offset=0,stance=.56){
 const cycle=((phase/TAU+offset)%1+1)%1;
 return cycle<stance?{planted:true,u:cycle/stance}:{planted:false,u:(cycle-stance)/(1-stance)};
}

// One step plan for the detailed rigs. A contact must fit inside the
// available hip travel. Cross steps are short shuffles, never splits.
export function humanoidPlan(run,across,scale,tempo,duck=0,grade=0){
 const load=clamp(Math.abs(grade)*1.7,0,.66);
 const stance=.51-.275*run+.034*load*run-across*across*(.106-.084*run);
 const distance=(1.028+.936*run)*scale*(1-.28*duck)*(1-.24*load)/tempo;
 const lateral=scale*(.166+.006*run)/stance;
 const cycle=1/Math.hypot(Math.sqrt(Math.max(0,1-across*across))/distance,across/lateral);
 const cadence=TAU/(8*cycle);
 return {cadence,stance,...stridePlan(cadence,stance)};
}

const ease=t=>t*t*(3-2*t);
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const interpolate=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));

// Gait advances eight radians per world unit. Forecast the remaining swing
// distance separately from the reach in front of the hips at touchdown.
export function stridePlan(cadence,stance){
 const cycle=TAU/(8*cadence);
 return {swing:cycle*(1-stance),lead:cycle*stance*.5};
}

// A stance is a fixed world anchor. While airborne the target can follow a
// change of direction. Close the arc even if the final swing frame was skipped.
export function plantedStep(contacts,index,cycle,{moving,neutral,takeoff,landing,yaw,time=0,scale=1,human=0}){
 const {planted,u}=cycle;
 let row=contacts[index],lift=0;
 if(!moving){
  if(!row)row=contacts[index]={last:neutral,ground:neutral,planted:true,idle:true,yaw};
  const dist=Math.hypot(...sub(neutral,row.last));
  const turn=arc(row.yaw,yaw);
  if(!row.rest&&(!row.idle||dist>.044*scale||Math.abs(turn)>.48)){
   const adjust=dist>.018*scale||Math.abs(turn)>.22||!row.planted;
   const other=contacts[index^1];
   const wait=row.planted&&(other?.rest||other&&!other.planted)?.13:0;
   row=contacts[index]={ground:row.last,last:row.last,planted:true,idle:true,yaw:row.yaw,
    rest:adjust?{start:time+wait,yaw:row.yaw,from:row.lift??0}:null};
  }
  if(row.rest){
   const r=row.rest,t=clamp((time-r.start)/(human?.205:.16),0,1),w=ease(t);
   row.last=interpolate(row.ground,neutral,w);
   row.yaw=r.yaw+arc(r.yaw,yaw)*w;
   row.planted=time<r.start||t>=1;
   lift=mix(r.from,0,w)+.46*Math.sin(Math.PI*t)**2;
   if(t>=1)row=contacts[index]={ground:row.last,last:row.last,yaw:row.yaw,planted:true,idle:true};
  }
 }else{
  if(!row||row.idle||row.planted!==planted||u<row.u){
   const start=(planted&&row?.landing)||row?.last||takeoff;
   const angle=planted&&row?.landingYaw!=null?row.landingYaw:row?.yaw??yaw;
   row=contacts[index]={ground:start,last:start,planted,yaw:angle,startYaw:angle};
  }
  if(!planted){
   const target=landing();
   // A long swing includes the distance travelled by the pelvis. Ease
   // only the reach component. Round off both ends in world space so
   // contact has zero velocity without pulling the hips to the floor.
   const edge=.047,near=Math.min(u,1-u);
   const rounded=near<edge?near*near/(2*edge):near-edge*.5;
   const travel=rounded/(1-edge);
   const w=human?mix(u<.5?travel:1-travel,ease(u),human):ease(u);
   // Reduce retargeting near touchdown, particularly at stair edges.
   row.landing=row.landing?interpolate(row.landing,target,human?1-ease(clamp((u-.72)/.28,0,1)):1-w):target;
   row.landingYaw=row.startYaw+arc(row.startYaw,yaw);
   row.last=interpolate(row.ground,row.landing,w);
   row.yaw=mix(row.startYaw,row.landingYaw,w);
   // Recover the heel early. The forefoot settles slowly into load.
   lift=human?Math.sin(Math.PI*(u+.064*Math.sin(Math.PI*u)))**2:Math.sin(Math.PI*u)**1.5;
  }
  row.u=u;
 }
 row.lift=lift;
 return {position:row.last,yaw:row.yaw,lift};
}

// Closed-form two-segment IK, with the same distance constraints as a
// forward/backward chain solve for a limb with a single middle joint.
export function limbContact(root,target,upper,lower,pole){
 const delta=sub(target,root),length=Math.hypot(...delta);
 const direction=length>1e-7?mul(delta,1/length):[0,0,-1];
 const distance=clamp(length,Math.abs(upper-lower)+.0001,upper+lower-.0001);
 const along=(upper*upper-lower*lower+distance*distance)/(2*distance);
 const projected=sub(pole,mul(direction,dot(direction,pole)));
 const fallback=Math.abs(direction[2])<.7?[0,0,1]:[1,0,0];
 const bend=unit(Math.hypot(...projected)>.0001?projected:sub(fallback,mul(direction,dot(direction,fallback))));
 const knee=add(root,add(mul(direction,along),mul(bend,Math.sqrt(Math.max(0,upper*upper-along*along)))));
 return {knee,end:add(root,mul(direction,distance))};
}

// Stable traits make neighbouring actors move differently. Cycle modulation
// is continuous in travelled distance and never randomises a planted point.
export function motionTraits(actor){
 let hash=2166136261;
 const id=String(actor.id??actor.name??actor.role??'');
 for(let j=0;j<id.length;j++)hash=Math.imul(hash^id.charCodeAt(j),16777619);
 hash=Math.imul(hash^(hash>>>15),2246822519);
 const seed=(hash&255)*TAU/256,drift=Math.sin(seed+(actor.gait??0)*.32);
 // Livestock flight has an authoritative activity; even a wounded animal
 // moving slowly can visibly run. Calm animals keep their ordinary gait.
 const fleeing=actor.animal&&actor.activity==='Fleeing';
 const r=fleeing?clamp((actor.stride??0)/.30,0,1):clamp(((actor.stride??0)-.39)/.31,0,1);
 return {seed,lead:hash<0?-1:1,run:ease(r),tempo:.951+((hash>>>8)&255)*.00038,
  effort:.91+((hash>>>16)&255)*.0007+.052*drift,drift};
}
export function creatureFoot(actor,index,origin,neutral,{offset=0,scale=1,length=.13,lift=.06,stance=.62,cadence=null,phaseOffset=0,extension=0,biped=false}={}){
 const placement=actor.footPlacement,height=origin[2];
 const stride=clamp((actor.stride??0)*1.75,0,1);
 // Short limbs need more cycles per metre, even at walking speed.
 cadence??=Math.max(1.25,TAU*stance/(16*length*scale*1.24));
 // Integrate cadence changes instead of multiplying the whole distance
 // travelled by a new rate every time a creature accelerates.
 const gait=actor.gait??0,states=placement?(placement.state.cycles??=[]):null;
 const last=states?.[index],delta=gait-(last?.gait??gait);
 const phase=last&&delta>=0&&delta<6?last.phase+delta*(cadence+last.cadence)*.5:gait*cadence+phaseOffset;
 if(states)states[index]={phase,gait,cadence};
 const {lead,swing}=stridePlan(cadence,stance);
 const cycle=stepCycle(phase,offset,stance);
 const direction=unit([actor.gaitX??actor.aimX??1,actor.gaitY??actor.aimY??0]);
 const point=distance=>[neutral[0]+direction[0]*distance,neutral[1]+direction[1]*distance];
 const {planted,u}=cycle;
 const foot=placement?plantedStep(placement.state.limbs??=[],index,cycle,{
  moving:actor.gaitMoving??stride>.018,human:biped?stance:0,neutral,scale,time:placement.state.time,
  takeoff:point(planted?lead*(1-2*u):-lead),
  landing:()=>point(lead+(1-u)*swing),yaw:0
 }):{position:point(Math.cos(phase+offset*TAU)*length*scale*stride),lift:planted?0:Math.sin(Math.PI*u)**2};
 if(!planted&&foot.lift){
  const fold=Math.sin(Math.PI*u)**2*(1-u);
  const strideBack=fold*length*scale*.31*stride;
  foot.position=foot.position.map((v,i)=>v-direction[i]*strideBack);
  foot.lift+=fold*.20;
 }
 if(!planted&&extension&&foot.lift){
  const reach=extension*scale*Math.sin(Math.PI*u)**2*Math.sin(TAU*(u-.5));
  foot.position=foot.position.map((p,i)=>p+reach*direction[i]);
 }
 const ground=placement?.sample(...foot.position).z??height;
 return [...foot.position,ground+foot.lift*lift*scale*(.65+.35*stride)];
}

export function drawJointedLeg(mesh,root,foot,upper,lower,pole,width,ink,sole=.025,opacity=1,boot=ink){
 const ankle=[foot[0],foot[1],foot[2]+sole];
 const {knee,end}=limbContact(root,ankle,upper,lower,pole);
 link(mesh,root,knee,width,ink,opacity);
 link(mesh,knee,end,width*.81,ink,opacity);
 mesh.box(end[0],end[1],end[2]-sole,width*1.35,width*1.10,sole,boot,Math.atan2(pole[1],pole[0]));
 return end;
}
function link(mesh,a,b,width,ink,opacity){
 const direction=unit(sub(b,a)),seed=Math.abs(direction[2])>.8?[1,0,0]:[0,0,1];
 const side=mul(unit(sub(seed,mul(direction,dot(seed,direction)))),width*.5);
 const other=[direction[1]*side[2]-direction[2]*side[1],direction[2]*side[0]-direction[0]*side[2],direction[0]*side[1]-direction[1]*side[0]];
 // Overlap and cap both ends. Otherwise bent elbows and knees expose
 // the hollow ends of the links at grazing camera angles.
 const corners=[side,other,side.map(v=>-v),other.map(v=>-v)];
 const ends=[sub(a,mul(direction,.16*width)),add(b,mul(direction,.16*width))];
 const [top,bottom]=ends.map(p=>corners.map(v=>add(p,v)));
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  mesh.tri(top[i],bottom[i],bottom[j],ink,opacity);
  mesh.tri(top[i],bottom[j],top[j],ink,opacity);
 }
 for(const ring of [top,bottom.slice().reverse()]){
  mesh.tri(ring[0],ring[1],ring[2],ink,opacity);
  mesh.tri(ring[0],ring[2],ring[3],ink,opacity);
 }
}
