import {sameRealmLand} from './world.mjs';
const done=new WeakSet(),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),live=p=>p&&p.hp>0&&!p.dead&&!p.ghost&&!p.rescue&&!p.offline;
const rows=s=>Object.values(s.subclassScaleZones??{});
const owner=(s,z,api)=>{const n=api.actor(s,z.owner);return live(n)&&api.ownerLife(n)===z.life?n:null;};
const inZone=(s,n,z,api)=>live(n)&&api.sameSpace(s,n,z)&&sameRealmLand(s,n,z)&&gap(n,z)<=z.radius;
const ally=(s,p,n,api)=>p===n||api.allied(s,p,n);
function active(s,n,mode,api,at=n){return rows(s).some(z=>z[mode]&&z.until>s.time&&owner(s,z,api)&&ally(s,owner(s,z,api),n,api)&&api.sameSpace(s,at,z)&&sameRealmLand(s,at,z)&&gap(at,z)<=z.radius);}
function planned(ctx,at){
 const {s,p,api,plan}=ctx,has=m=>plan.ops.some(o=>o.action==='scaleDistortion'&&o.mode===m),r={x:at.x,y:at.y,inside:at.inside??null,houseHeight:at.houseHeight??0,radius:2,shrink:has('shrink'),move:has('move'),projectile:has('projectile'),heal:has('heal')};
 if(!sameRealmLand(s,p,at)||!api.sameSpace(s,p,at)||api.golemRuntime.cover(s,p,at)||rows(s).length>=16||rows(s).filter(z=>z.owner===p.id).length>=2)return null;
 if(r.shrink&&!api.near(s,at.x,at.y,2.1).some(n=>inZone(s,n,r,api)&&api.scaleTarget(s,p,n)))return null;
 if(r.heal&&!Object.values(s.players??{}).some(n=>live(n)&&ally(s,p,n,api)&&n.subclassAuras?.some(a=>a.until>s.time&&a.effects?.some(o=>o.op==='heal')&&api.sameSpace(s,a.point??n,r)&&gap(a.point??n,r)<=r.radius))&&!Object.values(s.subclassSpans??{}).some(z=>{const n=api.actor(s,z.ownerId);return live(n)&&api.ownerLife(n)===z.ownerLife&&ally(s,p,n,api)&&z.heal&&z.until>s.time&&gap(z,r)<=r.radius&&api.sameSpace(s,z,r);}))return null;
 return r;
}
export function canApplyScale(ctx,at){return done.has(ctx.plan)||!!planned(ctx,at);}
export function applyScale(ctx,at){
 if(done.has(ctx.plan))return true;const r=planned(ctx,at);if(!r)return false;const {s,p,api}=ctx,id='scale-'+(s.subclassScaleSerial=(s.subclassScaleSerial??0)+1);
 (s.subclassScaleZones??={})[id]={...r,id,owner:p.id,life:api.ownerLife(p),until:s.time+6*(api.wallRate??.3),marked:[]};
 done.add(ctx.plan);stepScaleZones(s,api);api.cue(s,{...r,mode:'aura',color:'#ac95dc',lifetime:2,name:'Scale Distortion'});return true;
}
export function scaleBody(s,n){return n?.subclassBodyScaleUntil>s.time&&n.hp>0&&!n.dead&&n.subclassBodyScale===.65?.65:1;}
export function scalePace(s,n,api){
 if(!live(n)||n.mount||n.livestockMount||n.bodyCart||n.tradeCart||n.chassisRide||n.subclassWingLift||n.subclassRopeLift)return 1;
 if(!s.subclassScaleZones)return n.role&&Array.isArray(s.subclassScaleRows??s.subclassTrapRows)&&(s.subclassScaleRows??s.subclassTrapRows).some(z=>z.kind==='scale'&&z.move&&z.until>s.time&&api.sameSpace(s,n,z)&&gap(n,z)<=z.radius)?2:1;
 return active(s,n,'move',api)?2:1;
}
export function scaleProjectile(s,n,api,at=n){return !!n&&live(n)&&active(s,n,'projectile',api,at);}
export function scaleAuraRadius(s,n,a,api){return active(s,n,'heal',api,a.point??n)?2:0;}
export function scaleZoneView(s,p,api){
 return rows(s).flatMap(z=>{const q=owner(s,z,api);if(!q||z.until<=s.time||gap(p,z)>26||!api.sameSpace(s,p,z)||!sameRealmLand(s,p,z))return [];
  return [{id:z.id,kind:'scale',x:z.x,y:z.y,inside:z.inside,houseHeight:z.houseHeight,radius:z.radius,until:z.until,move:z.move&&ally(s,q,p,api),projectile:z.projectile&&ally(s,q,p,api),heal:z.heal&&ally(s,q,p,api),shrink:z.shrink}];});
}
export function stepScaleZones(s,api){
 if(!s.subclassScaleZones)return;
 for(const z of rows(s)){
  const p=owner(s,z,api);
  if(!p||z.until<=s.time){for(const r of z.marked){const n=api.actor(s,r.id);if(n&&api.ownerLife(n)===r.life&&n.subclassBodyScaleUntil<=z.until){delete n.subclassBodyScale;delete n.subclassBodyScaleUntil;}}delete s.subclassScaleZones[z.id];continue;}
  if(!z.shrink)continue;
  for(const n of api.near(s,z.x,z.y,z.radius+.1))if(inZone(s,n,z,api)&&api.scaleTarget(s,p,n)){
   n.subclassBodyScale=.65;n.subclassBodyScaleUntil=Math.max(z.until,n.subclassBodyScaleUntil??0);
   if(!z.marked.some(r=>r.id===n.id&&r.life===api.ownerLife(n)))z.marked.push({id:n.id,life:api.ownerLife(n)});
  }
 }
 if(!Object.keys(s.subclassScaleZones).length)delete s.subclassScaleZones;
}
