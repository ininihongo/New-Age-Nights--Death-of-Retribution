export const PARTY_PING_MS=10_000;
const partyPingGap=1_000,partyPingReach=64;
const partyPingNonce=/^[a-z0-9-]{1,56}$/;
const partyPingBlocked=p=>!p||p.hp<=0||p.ghost||p.soulForm||p.soulChannel||p.offline||p.rescue||p.rest||p.bed;
const partyPingFloor=p=>p?.inside?Math.max(0,Math.round(p.houseHeight??0)):0;

export function partyPingPoint(p,point,isExplored,insideRoom){
 if(partyPingBlocked(p))return {ok:false,message:'You cannot ping while downed, asleep, or in ghost mode.'};
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||Math.abs(point.x)>1e8||Math.abs(point.y)>1e8)
  return {ok:false,message:'Choose a valid spot in the world.'};
 const inside=p.inside??null,houseHeight=partyPingFloor(p);
 const x=inside?Math.round(point.x*8)/8:Math.floor(point.x)+.5;
 const y=inside?Math.round(point.y*8)/8:Math.floor(point.y)+.5;
 if(Math.hypot(x-p.x,y-p.y)>partyPingReach||!isExplored(x,y))
  return {ok:false,message:'Choose explored ground within 64 tiles.'};
 if(inside&&!insideRoom(inside,x,y))return {ok:false,message:'Choose a spot on your current floor.'};
 return {ok:true,x,y,inside,houseHeight};
}
export function createPartyPingStore(){
 const rooms=new Map();let serial=0;
 function sweep(room,now){
  const rows=rooms.get(room);if(!rows)return [];
  const live=rows.filter(p=>p.end>now);
  if(live.length)rooms.set(room,live);else rooms.delete(room);
  return live;
 }
 return {
  put(room,actor,party,point,now,nonce){
   if(typeof nonce!=='string'||!partyPingNonce.test(nonce))return {ok:false,message:'Could not confirm that ping. Try again.'};
   const rows=sweep(room,now),latest=rows.findLast(p=>p.actor===actor);
   const duplicate=rows.find(p=>p.actor===actor&&p.nonce===nonce);
   if(duplicate)return {ok:true,duplicate:true,message:'Party ping placed.'};
   if(!point.ok)return point;
   if(latest&&latest.end-now>PARTY_PING_MS-partyPingGap)return {ok:false,message:'Wait a second before placing another ping.'};
   for(const [id,r] of rooms)if(r.at(-1).end<=now)rooms.delete(id);
   if(rooms.size>=128&&!rooms.has(room))return {ok:false,message:'Too many active realm pings. Try again shortly.'};
   if(rows.length>=120)return {ok:false,message:'Too many active pings in this realm. Try again shortly.'};
   const {x,y,inside,houseHeight}=point;
   rows.push({id:(++serial).toString(36),actor,owner:party?.owner??null,audience:new Set(party?.members??[]),nonce,x,y,inside,houseHeight,end:now+PARTY_PING_MS});
   rooms.set(room,rows);
   return {ok:true,message:party?.members.length>1?'Party ping placed.':'Ping placed. Only you can see it.'};
  },
  view(room,self,party,now,visible,actorStillInParty){
   if(!self)return [];
   return sweep(room,now).flatMap(p=>{
    const shared=p.owner!=null&&p.owner===party?.owner&&p.audience.has(self.role)&&
     party.members.includes(p.actor)&&actorStillInParty(p.actor);
    if((p.actor!==self.role&&!shared)||(self.inside??null)!==p.inside||partyPingFloor(self)!==p.houseHeight||!visible(p.x,p.y))return [];
    return [{id:p.id,x:p.x,y:p.y,inside:p.inside,houseHeight:p.houseHeight,left:p.end-now}];
   });
  }
 };
}

// All bounce and ring motion is derived from the server's remaining wall time.
export function partyPingPose(left){
 const age=PARTY_PING_MS-left,phase=((age+580)%820)/820;
 return {lift:4*phase*(1-phase),impact:phase<.43?phase/.43:null,alpha:Math.min(1,left/540)};
}
export function drawPartyPing(ctx,ground,marker,size,pose,preview=false){
 if(ground.behind||marker.behind||!(pose.alpha>0)||!Number.isFinite(ground.x+ground.y+marker.x+marker.y))return;
 const x=marker.x,y=marker.y,r=Math.max(5,Math.min(12,size));
 ctx.save();
 const ring=(radius,alpha)=>{
  ctx.globalAlpha=pose.alpha*alpha;ctx.strokeStyle='#8ff6ff';ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(ground.x,ground.y,radius,radius*.44,0,0,Math.PI*2);ctx.stroke();
 };
 if(pose.impact!=null)ring(r*(.55+2.5*pose.impact),1-pose.impact);
 ring(r*.62,preview?.72:.36);
 ctx.globalAlpha=pose.alpha*(preview?.58:1);
 ctx.fillStyle='#09272f';ctx.strokeStyle='#a3f8ff';ctx.lineWidth=1.8;
 ctx.beginPath();ctx.moveTo(x,y-r*1.7);ctx.lineTo(x+r*.7,y-r);ctx.lineTo(x,y);ctx.lineTo(x-r*.7,y-r);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle='#e6fcff';ctx.beginPath();ctx.arc(x,y-r*.91,Math.max(1.35,r*.21),0,Math.PI*2);ctx.fill();
 ctx.restore();
}
