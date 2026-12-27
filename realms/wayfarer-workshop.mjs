import {architectureBounds,architectureFurnishings} from './architecture.mjs';
import {savedIndustryRecipe,industryBatchSeconds} from './industry.mjs';
import {GEAR_BLUEPRINTS} from './gear.mjs';
import {addWayfarerObject,addWayfarerWorkpiece,wayfarerItemId} from './wayfarer-items.mjs';
import {loadWayfarerCraftMeshes,wayfarerMesh} from './wayfarer-static.mjs';
import {wayfarerAssemblyStage} from './wayfarer-assembly.mjs';

const surfaces=['anvil','bench','table','counter','desk','millstone','wheel','slate'];
const commissionSurfaces=['anvil','forge','bench','table'];
const assemblySurfaces=['bench','anvil','forge','table'];
const longWork=new Set(['shepherdCrook','sword','quarterstaff','spellstaff','wand','pick','hatchet','axe','shovel']);

function addWorkpiece(mesh,item,stage,at){
 const final=wayfarerItemId(item);
 if(!final)return false;
 const model=stage===100?final:final+'__p'+String(stage).padStart(3,'0');
 if(stage!==100&&!wayfarerMesh(model)){
  loadWayfarerCraftMeshes();
  return false;
 }
 const {x,y,z,size,angle}=at;
 return longWork.has(item)?addWayfarerWorkpiece(mesh,model,final,x,y,z,size,angle):
  addWayfarerObject(mesh,model,x,y,z,size,angle,false,final);
}
function timedStage(s,batch,duration){
 if(!Number.isFinite(s.time+batch.ready)||!Number.isFinite(duration)||duration<=0)return null;
 return wayfarerAssemblyStage(s.time-(batch.ready-duration),duration);
}
function fixtureSurface(f,ground,long=false){
 const flat=Number.isFinite(f.w)&&Number.isFinite(f.d)&&Number.isFinite(f.t);
 if(!flat||!Number.isFinite(f.x+f.y+ground))return null;
 const elongation=Math.max(f.w,f.d),narrow=Math.min(f.w,f.d);
 const angle=(f.angle??0)+(f.d>f.w?Math.PI/2:0);
 // Hot fixtures display work on the edge, clear of the fire or opening.
 const hot=['forge','hearth','kiln','cookware'].includes(f.kind);
 const offset=hot?elongation*.18:0;
 return {x:f.x+Math.cos(angle)*offset,y:f.y+Math.sin(angle)*offset,z:ground+(f.z??0)+f.t+.025,
  size:long?Math.min(.92,elongation*(hot?.67:.96)):Math.min(.65,elongation*(hot?.47:.76),narrow*1.3),angle};
}
export function addFixtureWorkshopProgress(mesh,s,f,ground,batch){
 if(!mesh.wayfarer||!batch)return false;
 const recipe=savedIndustryRecipe(batch,s),at=fixtureSurface(f,ground,longWork.has(batch.item));
 if(!recipe||!at)return false;
 const stage=timedStage(s,batch,recipe.seconds);
 return stage!==null&&addWorkpiece(mesh,batch.item,stage,at);
}

function addCommissionParts(mesh,order,stage,at){
 const blueprint=Object.hasOwn(GEAR_BLUEPRINTS,order.item)?GEAR_BLUEPRINTS[order.item]:null;
 if(!blueprint)return false;
 const built=(order.parts??[]).map(p=>p.kind).filter(part=>blueprint.slots.includes(part));
 const parts=[...built,blueprint.slots[built.length]].filter(Boolean);
 const reserve=stage===25?.54:stage===50?.72:.83;
 const count=parts.length;
 let drawn=false;
 for(const [i,part] of parts.entries()){
  const spread=(i-(count-1)*.5)*at.size*.63/Math.max(1,count-1);
  const size=at.size*reserve*(count>2?.39:.54)*(i===built.length?.76:1);
  const id=wayfarerItemId('part:'+part);
  drawn=addWayfarerWorkpiece(mesh,id,id,at.x+Math.cos(at.angle)*spread,at.y+Math.sin(at.angle)*spread,
   at.z,size,at.angle+Math.PI/2+(i%2?.12:-.14))||drawn;
 }
 return drawn;
}
export function addSmithWorkshopProgress(mesh,p,b,ground,fixtures,fabricationSeconds,commissionSeconds,occupied=new Set()){
 if(!mesh.wayfarer||p?.ghost||p?.role==null||p.inside!==b?.id||b.type!=='smith'||!(b.hp>0)||
    Math.round(p.houseHeight??0)!==0||p.houseRamp!=null)return false;
 const live=b.queue?.[0];
 const own=live?.role===p.role&&(live.fabrication||live.modular);
 const fabrication=p.fabricationOrder?.forge===b.id&&p.fabricationOrder.done?p.fabricationOrder:null;
 const finished=Object.values(b.gearOrders??{}).filter(q=>q.role===p.role&&q.item?.kind).at(-1)?.item;
 const item=own?live.item:fabrication?.item??finished?.kind;
 if(!item)return false;
 const preferred=(own?live.modular:finished?.kind===item)?assemblySurfaces:commissionSurfaces;
 const fixture=preferred.map(k=>fixtures.find(f=>f.kind===k&&!occupied.has(f.id))).find(Boolean);
 const at=fixture?fixtureSurface(fixture,ground,longWork.has(item)):{x:b.x,y:b.y,z:ground+.07,size:.35,angle:b.angle??0};
 if(!at)return false;
 const duration=own?(live.modular?commissionSeconds:fabricationSeconds(live)):1;
 if(own&&(!Number.isFinite(duration)||duration<=0||!Number.isFinite(live.progress)))return false;
 const stage=own?wayfarerAssemblyStage(live.progress,duration):100;
 return own&&live.modular&&stage<100?addCommissionParts(mesh,live,stage,at):addWorkpiece(mesh,item,stage,at);
}

export function addWorkshopProgress(mesh,s,p,b,ground,plan){
 const batch=p?.industryBatch;
 if(!mesh.wayfarer||!batch||p.inside!==b?.id||Math.round(p.houseHeight??0)!==0||p.houseRamp!=null||
    p.ghost||!(b.hp>0)||!Number.isFinite(ground+s.time+batch.ready))return false;
 const recipe=savedIndustryRecipe(batch,s);
 if(!recipe)return false;
 const duration=batch.duration??industryBatchSeconds(recipe,b);
 const stage=timedStage(s,batch,duration);
 if(stage===null)return false;
 const rows=architectureFurnishings(b,0,plan);
 const support=surfaces.map(k=>rows.find(row=>row.kind===k&&row.z===0)).find(Boolean);
 const bounds=architectureBounds(b);
 const u=support?.x??-bounds.w*.34,v=support?.y??-bounds.h*.32;
 const angle=Number.isFinite(b.angle)?b.angle:(b.facing??0)*Math.PI/2;
 const c=Math.cos(angle),sin=Math.sin(angle);
 return addWorkpiece(mesh,batch.item,stage,{x:b.x+c*u-sin*v,y:b.y+sin*u+c*v,z:ground+(support?.t??0)+.025,
  size:support?Math.min(.36,support.d*.72):.36,angle:angle+(support?.angle??0)});
}
