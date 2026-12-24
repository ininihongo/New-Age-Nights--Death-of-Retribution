// Distinct material stone construct, with finite carried stone custody,
// stationary collision/cover and a physical falling column sweep.
import {canSummonSubclassMinion,summonSubclassMinion,elementalGolemOwner,handleElementalGolemDeath} from './elemental-golems.mjs';
import {groundHeight,hash,sameRealmLand} from './world.mjs';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const rows=s=>Object.values(s.elementalGolems??{}).filter(g=>g.stonePillar&&g.hp>0&&!g.dead);
export function subclassPillarContact(s,x,y,z=null,except=null,sight=false){
 if(!s.subclassPillarCount)return null;
 for(const g of rows(s)){
  if(g.id===except||g.inside||Math.hypot(g.x-x,g.y-y)>g.radius||sight&&!g.pillarOpaque)continue;
  if(z!=null&&z>groundHeight(s,g.x,g.y)+(g.pillarHeight??.68)*Math.cos((g.pillarFallProgress??0)*Math.PI/2))continue;
  return g;
 }return null;
}
const completed=new WeakSet();
function planned(ctx,at){
 const {s,p,api,plan}=ctx;
 if(p.inside||!sameRealmLand(s,p,at))return null;
 const ops=plan.ops.filter(o=>o.action==='stonePillar'),build=ops.some(o=>o.mode==='raise'||o.mode==='range'),opaque=ops.some(o=>o.mode==='opaque'),fall=ops.some(o=>o.mode==='topple');
 const existing=rows(s).filter(g=>elementalGolemOwner(s,g)===p&&!g.pillarTopple&&gap(g,at)<=.85&&gap(g,p)<=plan.range+.25).sort((a,b)=>gap(a,at)-gap(b,at))[0];
 if(existing)return (fall||opaque&&!existing.pillarOpaque)?{g:existing,opaque,fall}:null;
 if(!build||!api.terrainAllowed(s,p,at.x,at.y)||!api.canPayTrap?.(p,{stone:2})||!canSummonSubclassMinion(s,p,'stone-pillar',at,api.golemRuntime))return null;
 return {build:true,opaque,fall};
}
export function canApplyPillar(ctx,at){return completed.has(ctx.plan)||!!planned(ctx,at);}
export function applyPillar(ctx,at){
 if(completed.has(ctx.plan))return true;
 const q=planned(ctx,at);if(!q)return false;
 const {s,p,api}=ctx;let g=q.g;
 if(q.build){if(!api.payTrap(p,{stone:2}))return false;
  g=summonSubclassMinion(s,p,'stone-pillar',at,api.golemRuntime,null,{opaque:q.opaque});if(!g)return false;
 }else if(q.opaque){g.pillarOpaque=true;g.pillarHeight=1.8;}
 if(q.fall){const v=ctx.v??{x:1,y:0};g.pillarFallAngle=Math.atan2(v.y,v.x);g.pillarTopple={elapsed:0,delay:q.build?1:0,hits:[]};g.pillarFallProgress=0;}
 completed.add(ctx.plan);return true;
}
export function stepSubclassPillars(s,api,dt){
 if(!s.subclassPillarCount||!(dt>0))return;
 for(const g of rows(s)){
  const f=g.pillarTopple;if(!f)continue;
  const owner=elementalGolemOwner(s,g);if(!owner)continue;
  f.elapsed+=dt;if(f.elapsed<f.delay)continue;
  const progress=Math.min(1,(f.elapsed-f.delay)/.55),reach=(g.pillarHeight??.68)*Math.sin(progress*Math.PI/2),dx=Math.cos(g.pillarFallAngle),dy=Math.sin(g.pillarFallAngle);
  g.pillarFallProgress=progress;
  // Sweep the physical extent; ordinary walls stop the fall, and each
  // actor receives at most one actual contact. No remote AoE damage.
  for(const a of api.near(s,g.x,g.y,reach+.6)){
   if(a===g||a===owner||a.hp<=0||f.hits.includes(a.id)||!api.sameSpace(s,g,a))continue;
   const x=a.x-g.x,y=a.y-g.y,along=x*dx+y*dy,across=Math.abs(x*dy-y*dx);
   if(along<.2||along>reach+(a.radius??.3)||across>.36+(a.radius??.3)||api.golemRuntime.cover(s,g,a))continue;
   f.hits.push(a.id);let damage=0;
   for(let i=0;i<2;i++)damage+=1+Math.floor(hash(s.seed??0,(s.pillarHitSerial=(s.pillarHitSerial??0)+1),Math.floor(s.time*100)+i,7813)*6);
   api.golemRuntime.damage(s,owner,a,damage,{id:'stone-pillar-topple',name:'Falling stone pillar',damageType:'bludgeon'},g);
  }
  if(progress>=1){g.hp=0;handleElementalGolemDeath(s,g,api.golemRuntime);}
 }
}
