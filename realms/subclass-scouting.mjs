// Viewer-scoped scouting records. A mark never gives an unmarked observer
// access to an actor. Tracking exposes only a position/identity, not an
// unfiltered remote actor record or its inventory.
import {sameRealmLand} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=n=>n&&n.hp>0&&!n.dead&&!n.ghost&&!n.offline;
const expiry=(ctx,o)=>ctx.s.time+(o.duration??6)*(ctx.api.wallRate??1);
const rayClear=(ctx,n)=>!ctx.api.golemRuntime.cover(ctx.s,ctx.p,n);
const visibleTargets=(ctx,o)=>ctx.api.near(ctx.s,ctx.p.x,ctx.p.y,Math.min(26,o.radius??3))
 .filter(n=>n!==ctx.p&&live(n)&&ctx.api.golemRuntime.hostile(ctx.s,ctx.p,n)&&ctx.api.sameSpace(ctx.s,ctx.p,n)&&rayClear(ctx,n)&&ctx.api.sneaking?.(ctx.s,n))
 .sort((a,b)=>gap(ctx.p,a)-gap(ctx.p,b)).slice(0,12);
const reveal=(s,p,n,api,until)=>{
 const bank=p.subclassReveals??={};
 // Keep a bounded number of real observed targets, not a growing log.
 for(const [id,row]of Object.entries(bank))if(row.until<=s.time)delete bank[id];
 if(Object.keys(bank).length>=24&&!bank[n.id])delete bank[Object.keys(bank).sort((a,b)=>bank[a].until-bank[b].until)[0]];
 bank[n.id]={life:api.ownerLife(n),until};
};
export function subclassRevealActive(s,viewer,target,api){
 const row=viewer?.subclassReveals?.[target?.id];
 return !!row&&row.until>s.time&&row.life===api.ownerLife(target);
}
export function canApplySubclassScout(ctx,o){
 const {s,p,n,api}=ctx;
 if(o.action==='revealHidden')return !!api.sneaking&&(o.allowEmpty===true&&live(p)||visibleTargets(ctx,o).length>0);
 if(o.action==='shareReveal')return Object.values(p.subclassReveals??{}).some(row=>row.until>s.time)||!!ctx.plan?.ops?.some(q=>q.action==='revealHidden'&&api.sneaking&&(q.allowEmpty===true&&live(p)||visibleTargets(ctx,q).length>0));
 if(o.action==='track'||o.action==='revealStats')return n!==p&&live(n);
 return false;
}
export function applySubclassScout(ctx,o){
 if(!canApplySubclassScout(ctx,o))return false;
 const {s,p,n,api}=ctx,until=expiry(ctx,o);
 if(o.action==='revealHidden'){
  const found=visibleTargets(ctx,o);for(const hidden of found)reveal(s,p,hidden,api,until);
  if(o.allowEmpty){p.elementalNotice=found.length?'Echo marked '+found.length+' concealed foe'+(found.length===1?'':'s')+'.':'Echo found no concealed foes.';api.cue?.(s,{x:p.x,y:p.y,inside:p.inside??null,houseHeight:p.houseHeight??0,mode:'impact',radius:Math.min(26,o.radius??3),color:'#b7c5db',lifetime:.5,name:ctx.plan.ability.name});}
  return true;
 }
 if(o.action==='shareReveal'){
  const peers=api.near(s,p.x,p.y,Math.min(26,o.radius??12)).filter(a=>a!==p&&live(a)&&a.role&&api.allied(s,p,a)&&api.sameSpace(s,p,a));
  for(const peer of peers)for(const [id,row] of Object.entries(p.subclassReveals??{})){
   const t=api.actor(s,id);if(live(t)&&row.until>s.time&&row.life===api.ownerLife(t))reveal(s,peer,t,api,Math.min(row.until,until));
  }
  return true;
 }
 if(o.action==='track'||o.action==='revealStats'){
  const bank=p.subclassTracks??={};
  for(const [id,row]of Object.entries(bank))if(Math.max(row.trackUntil??0,row.statsUntil??0)<=s.time)delete bank[id];
  if(Object.keys(bank).length>=12&&!bank[n.id])delete bank[Object.keys(bank).sort((a,b)=>Math.max(bank[a].trackUntil??0,bank[a].statsUntil??0)-Math.max(bank[b].trackUntil??0,bank[b].statsUntil??0))[0]];
  const life=api.ownerLife(n),row=bank[n.id]?.life===life?bank[n.id]:{life,name:n.name??n.creature??'Target'};
  if(o.action==='track'){row.trackUntil=until;row.trackRange=Math.max(1,Math.min(1056,o.distance??12));}
  else {row.statsUntil=until;row.statsRange=Math.min(26,o.distance??ctx.plan.range??2.5);}
  bank[n.id]=row;
  const status=o.action==='revealStats'?' • Health '+Math.round(n.hp)+'/'+Math.round(api.golemRuntime.maxHp(s,n)):'';
  p.elementalNotice=bank[n.id].name+' marked'+status+'.';
  return true;
 }
 return false;
}
export function subclassScoutView(s,p,api){
 const out=[];
 for(const [id,r]of Object.entries(p?.subclassTracks??{})){
  const n=api.actor(s,id);
  if(!live(n)||r.life!==api.ownerLife(n)||!sameRealmLand(s,p,n))continue;
  const d=gap(p,n),tracking=r.trackUntil>s.time&&d<=r.trackRange,statsVisible=r.statsUntil>s.time&&d<=r.statsRange;
  if(!tracking&&!statsVisible)continue;
  const stats=statsVisible?{hp:n.hp,maxHp:api.golemRuntime.maxHp(s,n),stamina:n.stamina??null,mana:n.mana??null,
   stats:Object.fromEntries(Object.entries(n.stats??{}).filter(([k,v])=>['strength','perception','endurance','charisma','intelligence','agility','luck'].includes(k)&&Number.isFinite(v))),
   statuses:Object.keys(n.elementalStatuses??{}).filter(k=>n.elementalStatuses[k]?.until>s.time)}:null;
  out.push({id,name:r.name,x:n.x,y:n.y,until:Math.max(tracking?r.trackUntil:0,statsVisible?r.statsUntil:0),stats});
 }
 return out;
}
