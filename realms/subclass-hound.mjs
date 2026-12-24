// A real owned hound. No virtual pet inventory, potion spawning or damage
// without contact: each fetched unit is moved out of a live authorized pile.
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ref=(n,api)=>({id:n.id,life:api.life(n)});
const match=(n,r,api)=>!!n&&n.id===r?.id&&api.life(n)===r.life;
function hound(s,p,n,api,reach){return n?.golemId==='class-hound'&&api.alive(n)&&api.alive(p)&&api.owner(s,n)===p&&gap(n,p)<=reach&&api.same(s,p,n)&&api.clear(s,p,n);}
export function chooseHound(s,p,api,reach=3){return Object.values(s.elementalGolems??{}).filter(n=>hound(s,p,n,api,reach)).sort((a,b)=>gap(a,p)-gap(b,p))[0]??null;}
export function prepareHoundPack(s,p,ops,v,cast,api){
 const modes=new Set(ops.map(o=>o.mode)),summon=modes.has('summon'),fetch=modes.has('fetch');
 const n=summon?null:chooseHound(s,p,api);
 let at=null;
 if(summon){
  const aim=cast?.aim,d=Number.isFinite(aim?.x)&&Number.isFinite(aim?.y)?gap(p,aim):0,r=d>.55?Math.min(d,6):3,dir=d>.55?{x:(aim.x-p.x)/d,y:(aim.y-p.y)/d}:v;
  const q={x:p.x+dir.x*r,y:p.y+dir.y*r,inside:p.inside??null,houseHeight:p.houseHeight??0};
  at=[q,...[.6,1].flatMap(m=>Array.from({length:8},(_,i)=>({...q,x:q.x+m*Math.cos(i*Math.PI/4),y:q.y+m*Math.sin(i*Math.PI/4)})))].find(x=>gap(p,x)<=6.01&&api.canSummon(s,p,x));
  if(!at)return null;
 }else if(!n)return null;
 const from=at??n,drop=fetch?api.findPotion(s,p,from):null;
 if(fetch&&(!drop||n?.houndFetching||!api.room(s,p)))return null;
 return {modes,n,at,drop};
}
export function startHoundPack(s,p,row,api){
 const n=row.n??api.summon(s,p,row.at);if(!n)return false;
 const until=s.time+6*api.rate;
 n.subclassHoundPack={owner:ref(p,api),life:api.life(n),until,bodyblock:row.modes.has('block'),fang:row.modes.has('bite')};
 if(row.modes.has('block'))p.subclassHoundGuard={id:n.id,until};
 if(row.drop){
  const job={hound:ref(n,api),owner:ref(p,api),drop:row.drop.id,until:s.time+20*api.rate,mode:'fetch',last:{x:n.x,y:n.y}};
  (s.subclassHoundJobs??={})[n.id]=job;n.houndFetching=true;
 }
 return true;
}
export function houndLease(s,n,mode,api){
 const r=n?.subclassHoundPack,p=r&&api.actor(s,r.owner.id);
 return r?.[mode]&&r.until>s.time&&match(p,r.owner,api)&&r.life===api.life(n)&&hound(s,p,n,api,6)?p:null;
}
export function finishHoundJob(s,n,api,delivered=false){
 const row=s.subclassHoundJobs?.[n?.id];if(!row)return false;
 delete s.subclassHoundJobs[n.id];delete n.houndFetching;delete n.houndPotion;
 if(!delivered&&n.pack?.classHealingPotion>0)api.returnPotion(s,n,row);
 return true;
}
export function stepHoundJobs(s,api,dt){
 for(const row of Object.values(s.subclassHoundJobs??{})){
  const n=api.actor(s,row.hound.id),p=api.actor(s,row.owner.id);
  if(!match(n,row.hound,api)||!n){delete s.subclassHoundJobs[row.hound.id];continue;}
  if(!match(p,row.owner,api)||!api.alive(p)||!api.alive(n)||row.until<=s.time||api.owner(s,n)!==p||!api.same(s,p,n)){finishHoundJob(s,n,api);continue;}
  const d=row.mode==='fetch'?api.drop(s,row.drop):p;
  if(!d||row.mode==='fetch'&&!api.canTake(s,p,d)||gap(n,d)>8){finishHoundJob(s,n,api);continue;}
  if(gap(n,d)>.75){api.walk(s,n,d,dt);continue;}
  if(!api.clear(s,n,d)){finishHoundJob(s,n,api);continue;}
  if(row.mode==='fetch'){
   if(!api.pick(s,n,d)){finishHoundJob(s,n,api);continue;}
   row.mode='return';n.houndPotion=true;
  }else{
   if(api.room(s,p)&&api.give(s,n,p)){finishHoundJob(s,n,api,true);}
   else finishHoundJob(s,n,api);
  }
 }
}
export function houndBodyblock(s,owner,attacker,api){
 const guard=owner?.subclassHoundGuard;if(!(guard?.until>s.time))return null;
 const n=api.actor(s,guard.id);if(!n||n.houndRidden||n.houndDragging||houndLease(s,n,'bodyblock',api)!==owner||!api.enemy(s,n,attacker)||gap(n,owner)>1.5)return null;
 const dx=attacker.x-owner.x,dy=attacker.y-owner.y,len=Math.hypot(dx,dy);if(len<.12)return null;
 const at={x:owner.x+dx/len*Math.min(.35,len*.5),y:owner.y+dy/len*Math.min(.35,len*.5)};
 return api.slide(s,n,at)?n:null;
}
