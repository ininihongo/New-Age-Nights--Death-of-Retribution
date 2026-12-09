import {DAY,SIDE,cellKey,chunkAt,distance,groundHeight,realmCalendarTime,surfaceAt} from './world.mjs';
import {markSpectatorEye} from './sim.mjs';
import {prewarmScenicGround,realmVisualHeight} from './render3d.mjs';

export const SPECTATOR_WEEK=7*DAY;
const CHART_LIMIT=300, IN=3.8, OUT=3.6;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const mix=(a,b,f)=>a+(b-a)*f;

export function spectatorCorridor(from,to){
 const n=Math.max(1,Math.ceil(distance(from,to)/(SIDE*.65))),dx=to.x-from.x,dy=to.y-from.y;
 const length=Math.hypot(dx,dy)||1,keys=new Set(),out=[];
 for(let i=0;i<=n;i++)for(const width of [0,-.9,.9,-1.8,1.8]){
  const [x,y]=chunkAt(from.x+dx*i/n-dy/length*SIDE*width,from.y+dy*i/n+dx/length*SIDE*width);
  const k=cellKey(x,y);
  if(keys.has(k))continue;keys.add(k);out.push({x,y,key:k});
 }
 return out;
}

// The world simulation owns the people. This detached eye never takes a
// character slot, receives a job, becomes a target, or changes a save.
export function createSpectatorTour({world,pick,resident,advance,week=SPECTATOR_WEEK}){
 const eye=markSpectatorEye(world,{id:'spectator-eye',role:2,hp:1,x:0,y:0,inside:null,spectatorRadius:30,vision:Object.create(null),fogRevision:0});
 const mask=Object.freeze(Array(SIDE).fill((1<<SIDE)-1)),chartOrder=new Map(),warmKeys=new Set(),warmQueue=[];
 const visited=new Map(),avoid=new Set();
 let phase='starting',town=null,person=null,destination=null,arrival=null,flight=null;
 let since=0,weekNumber=0,trackX=0,trackY=0,cameraHeight=null,spare=0;
 let nextPickWall=0,nextCheckWall=0,first=true,windowKey='';
 const chart=(x,y)=>{
  const k=cellKey(x,y);
  if(chartOrder.has(k)){chartOrder.delete(k);chartOrder.set(k,true);return false;}
  chartOrder.set(k,true);eye.vision[k]=mask;
  if(chartOrder.size>CHART_LIMIT){const old=chartOrder.keys().next().value;chartOrder.delete(old);delete eye.vision[old];}
  return true;
 };
 function warm(a,b){
  warmQueue.length=0;warmKeys.clear();
  for(const q of spectatorCorridor(a,b)){
   // One sub-chunk batch per frame; the stock renderer builds meshes in
   // its usual budget once the camera enters range.
   for(let iy=0;iy<SIDE;iy+=8)for(let ix=0;ix<SIDE;ix+=8)warmQueue.push({...q,ix,iy});
  }
 }
 function warmStep(){
  const q=warmQueue.shift();if(!q)return;
  const x=q.x*SIDE+q.ix,y=q.y*SIDE+q.iy;
  prewarmScenicGround(world,x,y);
  for(let j=0;j<8;j+=4)for(let i=0;i<8;i+=4){surfaceAt(world,x+i,y+j);groundHeight(world,x+i+.5,y+j+.5);}
  if(q.ix===SIDE-8&&q.iy===SIDE-8){chart(q.x,q.y);eye.fogRevision++;warmKeys.add(q.key);}
 }
 function seeWindow(x,y,radius=35){
  const [cx,cy]=chunkAt(x,y),span=clamp(Math.ceil(radius/SIDE),2,5),k=[cx,cy,span].join('/');
  if(k===windowKey)return;
  let changed=false;windowKey=k;
  for(let j=cy-span;j<=cy+span;j++)for(let i=cx-span;i<=cx+span;i++)changed=chart(i,j)||changed;
  if(changed)eye.fogRevision++;
 }
 const clock=()=>realmCalendarTime(world);
 const alive=p=>p&&p.hp>0&&!p.dead&&!p.rescue&&!p.soulVessel&&!p.ghost&&!p.offline;
 function settle(t,p,resetTime=true){
  town=t;person=p.id;phase='follow';flight=null;destination=null;arrival=null;warmQueue.length=0;warmKeys.clear();avoid.clear();
  if(resetTime){since=clock();weekNumber++;visited.set(t.id,weekNumber);}
  if(first){trackX=p.x;trackY=p.y;first=false;}
 }
 function targetFrom(t,prior=null){return t?resident(t,prior,weekNumber):null;}
 function step(now,real,screen){
  let p=world.people[person];
  spare=Math.min(.25,spare+Math.min(.12,Math.max(0,real)));
  if(spare>=.07){const work=Math.min(.10,spare);advance(work,alive(p)?p:town??destination??{x:0,y:0});spare-=work;}
  p=world.people[person];
  if(!town&&now>=nextPickWall){
   nextPickWall=now+.45;
   destination??=pick(null,visited,avoid);
   const firstPerson=targetFrom(destination);
   if(alive(firstPerson))settle(destination,firstPerson);
   else if(destination&&!destination.regionalBuild){avoid.add(destination.id);destination=null;}
  }
  if(town&&phase!=='flight'){
   if(!alive(p)){
    const replacement=targetFrom(town,person);
    if(alive(replacement)){person=replacement.id;p=replacement;}
   }
   const elapsed=clock()-since;
   if(!destination&&(elapsed>=week-DAY||!alive(p))&&now>=nextPickWall){
    nextPickWall=now+.45;destination=pick(town,visited,avoid);
    if(destination){phase='preparing';warm(town,destination);}
   }
   if(destination&&now>=nextCheckWall){
    nextCheckWall=now+.5;
    if(!destination.regionalBuild&&!alive(targetFrom(destination))){
     avoid.add(destination.id);destination=null;warmQueue.length=0;warmKeys.clear();phase='follow';
    }
   }
   if(warmQueue.length)warmStep();
   if(destination&&!warmQueue.length&&(elapsed+1e-6>=week||!alive(p))){
    const next=targetFrom(destination);
    if(alive(next)){
     arrival=next.id;
     flight={at:now,from:{x:trackX,y:trackY},to:{x:next.x,y:next.y},
      travel:clamp(distance({x:trackX,y:trackY},next)/11,13,42)};
     phase='flight';
    }
   }
  }
  if(!town)return {phase,town:null,eye:null,weekNumber};
  const close=clamp(Math.min(screen.w,screen.h)*.050,17,32),wide=clamp(Math.min(screen.w,screen.h)*.025,11,17);
  let z=close,face=alive(p)?p:null;
  if(flight){
   const t=now-flight.at,a=flight.from;
   const b=world.people[arrival],land=alive(b)?b:destination;
   const n=OUT+flight.travel,done=n+IN;
   const glide=ease((t-OUT)/flight.travel),tail=ease((t-n)/IN);
   trackX=mix(mix(a.x,flight.to.x,glide),land.x,tail);
   trackY=mix(mix(a.y,flight.to.y,glide),land.y,tail);
   z=t<OUT?mix(close,wide,ease(t/OUT)):mix(wide,close,tail);
   face=t>n+IN*.8&&alive(land)?land:t<OUT*.25?face:null;
   if(t>=done){
    const next=alive(b)?b:targetFrom(destination);
    if(alive(next)){settle(destination,next);face=next;}
    else {avoid.add(destination.id);destination=null;flight=null;arrival=null;phase='follow';}
   }
  }else if(face){
   const f=1-Math.exp(-Math.min(.20,real)*5);
   trackX=mix(trackX,face.x,f);trackY=mix(trackY,face.y,f);
  }
  const observed=phase==='flight'&&!face?null:face;
  const height=observed?realmVisualHeight(world,observed):realmVisualHeight(world,{x:trackX,y:trackY});
  cameraHeight=cameraHeight===null?height:mix(cameraHeight,height,1-Math.exp(-Math.min(.20,real)*3));
  eye.x=trackX;eye.y=trackY;eye.inside=observed?.inside??null;eye.houseHeight=observed?.houseHeight??0;
  eye.excavationZ=observed?.excavationZ;eye.bridgeUnder=observed?.bridgeUnder;
  const radius=clamp(Math.ceil((screen.w+screen.h/.72)*.36/z)+12,22,92);
  eye.spectatorRadius=radius;
  seeWindow(eye.x,eye.y,radius);
  return {phase,town,person:alive(world.people[person])?world.people[person]:null,destination,eye,
   zoom:z,height:cameraHeight,weekNumber,day:clamp(Math.floor((clock()-since)/DAY)+1,1,7),readyChunks:warmKeys.size,pending:warmQueue.length};
 }
 return {step,get phase(){return phase;}};
}
