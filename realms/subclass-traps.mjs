import {terrainHex,hexKey} from './hex-grid.mjs';
import {airHeight} from './subclass-vertical.mjs';
// Persistent authoritative class traps. Hidden records are never ordinary
// render data: hosts must project through subclassTrapView before sending.
import {applyElementalStatus} from './elemental-effects.mjs';
import {sameRealmLand} from './world.mjs';
const LIMIT=128,OWNER_LIMIT=12;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const live=n=>n&&n.hp>0&&!n.dead&&!n.offline&&!n.ghost;
const clock=(api,n)=>n*(api.wallRate??1);
const ownerOf=(s,t,api)=>{const n=api.actor?.(s,t.ownerId);return live(n)&&api.ownerLife(n)===t.ownerLife?n:null;};
const allied=(s,o,n,api)=>o.id===n.id||api.allied?.(s,o,n)===true;
const known=(s,t,p,api)=>{const o=ownerOf(s,t,api);return !!o&&(allied(s,o,p,api)||t.known?.[api.ownerLife(p)]>s.time);};
const same=(s,a,b,api)=>sameRealmLand(s,a,b)&&api.sameSpace(s,a,b);
export function subclassTrapView(s,p,api){
 return Object.values(s.subclassTraps??{}).filter(t=>same(s,t,p,api)&&gap(p,t)<=26&&(!t.hidden||known(s,t,p,api)))
  .map(({id,x,y,kind,radius,until,armedAt,a,b,spent,cap})=>({id,x,y,kind,radius,until,armedAt,...(kind==='tripWire'||kind==='wire'&&a&&b?{a:{x:a.x,y:a.y},b:{x:b.x,y:b.y},spent:!!spent,cap:!!cap}:null)}));
}
function trapRows(s,p,at,o,api){
 const r=clamp(o.radius??2,.5,12);
 return Object.values(s.subclassTraps??{}).filter(t=>t.until>s.time&&same(s,at,t,api)&&gap(at,t)<=r&&
  (o.action==='trapDetect'||o.action==='trapClear'||known(s,t,p,api)||!t.hidden))
  .sort((a,b)=>gap(at,a)-gap(at,b)||a.id.localeCompare(b.id));
}
const mechanicalTrap=t=>['wire','tripWire','spike','glass','choke'].includes(t.kind);
const wardTrap=t=>['glyph','blastGlyph','freeze'].includes(t.kind);
function bypassRows(s,p,at,o,api){return trapRows(s,p,at,o.action==='trapWardPass'?{...o,action:'trapDetect'}:o,api).filter(t=>(o.action==='trapBypass'?mechanicalTrap(t):wardTrap(t))&&gap(p,t)<=5&&!api.golemRuntime.cover(s,p,t));}
function trapBypassed(s,n,t,api){const q=n.subclassTrapBypass?.[t.id];return q?.life===api.ownerLife(n)&&q.createdAt===t.createdAt&&q.until>s.time;}
const physicalParts={spike:{wood:1,ore:1},wire:{ore:1,fiber:1},glass:{glass:1},choke:{wood:1,ore:1}};
const glyphKind=k=>['glyph','blastGlyph','healGlyph'].includes(k);
const compatible=(t,k)=>t.kind===k||glyphKind(t.kind)&&glyphKind(k);
const hasAnchoredWeb=ctx=>ctx.plan?.ops?.some(q=>q.action==='trapPlace'&&q.subtype==='wire'&&q.anchored);
const anchoredWeb=(ctx,at)=>hasAnchoredWeb(ctx)?ctx.api.webAnchors?.(ctx.s,ctx.p,at,ctx.v):null;
const wireGap=(t,q)=>{if(!t.a||!t.b)return gap(t,q);const dx=t.b.x-t.a.x,dy=t.b.y-t.a.y,f=clamp(((q.x-t.a.x)*dx+(q.y-t.a.y)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(q.x-t.a.x-f*dx,q.y-t.a.y-f*dy);};
const mergeTrap=(s,p,at,o,api)=>Object.values(s.subclassTraps??{}).find(t=>t.createdAt===s.time&&t.ownerLife===api.ownerLife(p)&&compatible(t,o.subtype)&&gap(t,at)<.05);

// A distinct one-use tension line, not the old radial wire hazard.
// All selected upgrades are planned together and pay one material bundle.
const tripCasts=new WeakSet(),tripCommitted=new WeakMap();
const hasWirePlacement=ctx=>ctx.plan?.ops?.some(q=>q.action==='trapPlace'&&q.subtype==='tripWire');
const hasWireReset=ctx=>ctx.plan?.ops?.some(q=>q.action==='trapRearm');
function spentWire(ctx){
 const {s,p,api}=ctx;
 return Object.values(s.subclassTraps??{}).filter(t=>t.kind==='tripWire'&&t.spent&&t.until>s.time&&t.ownerLife===api.ownerLife(p)&&same(s,t,p,api)&&gap(t,p)<=3).sort((a,b)=>gap(a,p)-gap(b,p))[0]??null;
}
function resetWire(ctx,t){
 const {s,p,api}=ctx;
 releaseWire(s,t,api);t.spent=false;t.armedAt=s.time;t.until=s.time+clock(api,60);
 // Newly purchased physical line adaptations reuse the existing stock.
 const ops=ctx.plan.ops?.filter(q=>q.action==='trapPlace'&&q.subtype==='tripWire')??[];
 t.prone=t.prone||ops.some(q=>q.prone);t.bleed=t.bleed||ops.some(q=>q.bleed);t.restrain=t.restrain||ops.some(q=>q.restrain);
 cue(s,t,api,'Trip wire reset');tripCasts.add(ctx.plan);tripCommitted.set(ctx.plan,t.id);return true;
}

function tripPlan(ctx,at){
 const {s,p,api,plan,v}=ctx,ops=plan.ops.filter(q=>q.action==='trapPlace'&&q.subtype==='tripWire');
 const len=Math.max(1.5,...ops.map(q=>q.length??1.5)),m=Math.hypot(v.x,v.y)||1,dx=-v.y/m*len/2,dy=v.x/m*len/2;
 const a={x:at.x-dx,y:at.y-dy},b={x:at.x+dx,y:at.y+dy};
 if(at.inside||!sameRealmLand(s,p,at))return null;
 for(let i=0;i<=Math.ceil(len/.2);i++){const t=i/Math.ceil(len/.2),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;if(!api.terrainAllowed(s,p,x,y)||api.blocked?.(s,x,y)||!sameRealmLand(s,p,{x,y}))return null;}
 const parts={ore:1,fiber:1},cap=ops.some(q=>q.cap);if(cap)parts.classVolatileOrb=1;
 const rows=Object.values(s.subclassTraps??{});
 if(rows.length>=LIMIT||rows.filter(t=>t.ownerLife===api.ownerLife(p)).length>=OWNER_LIMIT||rows.some(t=>t.until>s.time&&same(s,t,at,api)&&gap(t,at)<.35)||!api.canPayTrap?.(p,parts))return null;
 return {a,b,parts,cap,prone:ops.some(q=>q.prone),restrain:ops.some(q=>q.restrain),bleed:ops.some(q=>q.bleed),radius:len/2+.25};
}
function releaseWire(s,t,api){
 const a=t.captive&&api.actor(s,t.captive.id);
 if(a&&api.ownerLife(a)===t.captive.life&&a.elementalStatuses?.wireRestraint?.trap===t.id)delete a.elementalStatuses.wireRestraint;
 delete t.captive;
}
function removeTrap(s,rows,t,api){if(t.kind==='tripWire')releaseWire(s,t,api);delete rows[t.id];}
const tripCount=s=>Object.values(s.subclassTraps??{}).filter(t=>t.kind==='tripWire').length;
const tripSide=(t,p)=>{const dx=t.b.x-t.a.x,dy=t.b.y-t.a.y,len=Math.hypot(dx,dy)||1;return ((p.x-t.a.x)*dy-(p.y-t.a.y)*dx)/len;};
function crosses(t,from,to){
 const d=tripSide(t,from),e=tripSide(t,to);if(d*e>0&&!(Math.abs(d)>.11&&Math.abs(e)<=.11))return false;
 if(Math.abs(d)<.035)return false;
 const k=Math.abs(d-e)>1e-8?clamp(d/(d-e),0,1):1,x=from.x+(to.x-from.x)*k,y=from.y+(to.y-from.y)*k;
 const dx=t.b.x-t.a.x,dy=t.b.y-t.a.y,len=dx*dx+dy*dy,f=((x-t.a.x)*dx+(y-t.a.y)*dy)/len;
 return f>=-.025&&f<=1.025;
}
const tripMotionIndex=new WeakMap();
function nearbyTripWires(s,n){
 let c=tripMotionIndex.get(s);
 if(!c||c.serial!==s.subclassTrapSerial||c.rows!==s.subclassTraps){
  const index=new Map(),rows=s.subclassTraps??{};
  for(const t of Object.values(rows))if(t.kind==='tripWire'){
   const r=t.radius+1;for(let x=Math.floor((t.x-r)/4);x<=Math.floor((t.x+r)/4);x++)for(let y=Math.floor((t.y-r)/4);y<=Math.floor((t.y+r)/4);y++){
    const key=x+','+y,list=index.get(key)??[];list.push(t);index.set(key,list);
   }
  }c={serial:s.subclassTrapSerial,rows:s.subclassTraps,index};tripMotionIndex.set(s,c);
 }
 return c.index.get(Math.floor(n.x/4)+','+Math.floor(n.y/4))??[];
}
export function tripWireMotion(s,n,x,y,api){
 if(!s.subclassTripWireCount||!live(n)||n.inside||Math.hypot(n.x-x,n.y-y)>.95||Math.hypot(n.x-x,n.y-y)<.001||airHeight(s,n)>.40||n.subclassWingLift>.40)return;
 for(const t of nearbyTripWires(s,n)){
  if(trapBypassed(s,n,t,api)||s.subclassTraps?.[t.id]!==t||t.kind!=='tripWire'||t.spent||t.armedAt>s.time||t.until<=s.time||gap(n,t)>t.radius+1||!same(s,t,n,api))continue;
  const o=ownerOf(s,t,api);if(!o||n.id===o.id||t.allyPass&&allied(s,o,n,api)||!crosses(t,{x,y},n))continue;
  t.spent=true;t.firedAt=s.time;
  if(!t.prone&&!t.restrain&&!t.bleed&&!t.cap)applyElementalStatus(s,n,{id:'stagger',duration:.35,magnitude:1,classStatus:true},o,api.golemRuntime);
  if(t.prone&&applyElementalStatus(s,n,{id:'prone',duration:6,magnitude:1,classStatus:true},o,api.golemRuntime))api.trapControl?.(s,n);
  if(t.restrain&&applyElementalStatus(s,n,{id:'wireRestraint',duration:6,magnitude:1,classStatus:true},o,api.golemRuntime)){
   n.elementalStatuses.wireRestraint.trap=t.id;t.captive={id:n.id,life:api.ownerLife(n)};api.trapControl?.(s,n);
  }
  if(t.bleed)applyElementalStatus(s,n,{id:'bleed',duration:6.2,magnitude:1,dice:[1,4],interval:2,classStatus:true},o,api.golemRuntime);
  if(t.cap){
   t.cap=false;delete t.parts.classVolatileOrb;
   const q=api.rollTrap?.(s,o,[2,6])??2;
   for(const a of api.near(s,n.x,n.y,1.25))if(live(a)&&same(s,n,a,api)&&gap(n,a)<=1.25&&api.golemRuntime.hostile(s,o,a)&&!api.golemRuntime.cover(s,n,a))
    api.golemRuntime.damage(s,o,a,q,{name:'Enchanted wire cap',weights:{F:1}},n);
   api.cue?.(s,{x:n.x,y:n.y,inside:n.inside??null,houseHeight:n.houseHeight??0,mode:'impact',radius:1.25,color:'#f0ab64',lifetime:.6,name:'Enchanted cap discharged'});
  }
  cue(s,t,api,'Trip wire snapped');break;
 }
}
const triggerable=(t,o)=>o.subtype?t.kind===o.subtype:['spike','blastGlyph','glyph','healGlyph'].includes(t.kind);
export function canApplySubclassTrap(ctx,o,at){
 const {s,p,api}=ctx;
 if(o.action==='trapPlace'&&o.subtype==='tripWire')return tripCasts.has(ctx.plan)||hasWireReset(ctx)&&!!spentWire(ctx)||!!tripPlan(ctx,at);
 if(o.action==='trapPlace'){
  if(o.subtype==='wire'&&hasAnchoredWeb(ctx)&&!anchoredWeb(ctx,at))return false;
  if(!['spike','wire','glyph','blastGlyph','healGlyph','freeze','slowZone','glass','choke'].includes(o.subtype)||at.inside||!api.terrainAllowed(s,p,at.x,at.y))return false;
  if(mergeTrap(s,p,at,o,api))return true;
  const rows=Object.values(s.subclassTraps??{});
  return rows.length<LIMIT&&rows.filter(t=>t.ownerLife===api.ownerLife(p)).length<OWNER_LIMIT&&
    !rows.some(t=>t.until>s.time&&same(s,t,at,api)&&gap(t,at)<.35)&&
    (!physicalParts[o.subtype]||o.subtype==='wire'&&hasAnchoredWeb(ctx)||api.canPayTrap?.(p,physicalParts[o.subtype])===true);
 }
 const rows=trapRows(s,p,at,o,api);
 if(o.action==='trapBypass'||o.action==='trapWardPass')return bypassRows(s,p,at,o,api).length>0;
 if(o.action==='trapRearm')return tripCasts.has(ctx.plan)||!!spentWire(ctx)||hasWirePlacement(ctx);
 if(o.action==='trapAllyPass')return rows.some(t=>['wire','glass','tripWire'].includes(t.kind)&&t.ownerLife===api.ownerLife(p)&&!t.allyPass)||!!ctx.plan?.ops?.some(q=>q.op==='world'&&q.action==='trapPlace'&&['wire','glass'].includes(q.subtype));
 if(o.action==='trapDetect')return rows.some(t=>!known(s,t,p,api));
 if(o.action==='trapDetonate')return rows.some(t=>triggerable(t,o))||o.subtype==='freeze'&&ctx.plan.ops.some(q=>q.action==='trapPlace'&&q.subtype==='freeze');
 if(o.action==='trapClear'||o.action==='trapDisarm')return rows.length>0||o.action==='trapDisarm'&&hasWirePlacement(ctx);
 if(o.action==='trapSalvage')return rows.some(t=>t.parts&&api.canReceiveTrap?.(p,t.parts)===true);
 return false;
}
function cue(s,t,api,name){
 api.cue?.(s,{x:t.x,y:t.y,mode:'impact',radius:t.radius,color:t.kind==='healGlyph'?'#8ad5aa':'#bdc8e1',lifetime:.65,name});
}
function fire(s,t,o,actors,api){
 for(const a of actors){
  if(!live(a)||!same(s,t,a,api)||gap(t,a)>t.radius)continue;
  const isAlly=allied(s,o,a,api),enemy=api.golemRuntime.hostile(s,o,a),factor=enemy&&['glyph','blastGlyph'].includes(t.kind)?(api.glyphSave?.(s,o,a)??1):1,saved=factor<1;
  if(isAlly&&t.heal>0)api.golemRuntime.heal(s,o,a,t.heal);
  if(enemy&&t.alarm&&!saved){t.known[api.ownerLife(a)]=s.time+clock(api,60);o.subclassTrapNotice={name:a.name??a.creature??'Hostile',x:t.x,y:t.y,until:s.time+clock(api,8)};o.elementalNotice='Your '+(t.kind==='choke'?'choke pin':'glyph')+' detected '+o.subclassTrapNotice.name+'.';}
  if(enemy||['wire','glass'].includes(t.kind)&&!t.allyPass&&a.id!==o.id){
   const actual=(t.damage+(t.kind==='glass'&&t.stepDice?(api.rollTrap?.(s,o,t.stepDice)??1):0))*factor;
   if(actual>0)api.golemRuntime.damage(s,o,a,actual,{name:t.kind==='blastGlyph'?'Glyph blast':'Ground trap',weights:{[t.kind==='blastGlyph'?'F':'E']:1}},t);
   if(t.kind==='glass'&&t.damage>0)applyElementalStatus(s,a,{id:'bleed',duration:3,magnitude:1},o,api.golemRuntime);
   if(enemy&&t.chillDice&&!(airHeight(s,a)>.45||a.subclassWingLift>.45))api.coldSnareDamage?.(s,o,a,t.chillDice);
   if(t.stop)applyElementalStatus(s,a,{id:'root',duration:6,magnitude:1,classStatus:true},o,api.golemRuntime);
   if(t.slow)applyElementalStatus(s,a,{id:'slow',duration:1,magnitude:.5,terrainSlow:true,trapSlow:true},o,api.golemRuntime);
  }
 }
 cue(s,t,api,'Trap triggered');
}
export function applySubclassTrap(ctx,o,at){
 if(!canApplySubclassTrap(ctx,o,at))return false;
 const {s,p,api}=ctx,rows=s.subclassTraps??={},q=ctx.value??o.amount??0;
 if(o.action==='trapPlace'&&o.subtype==='tripWire'){
  if(tripCasts.has(ctx.plan))return true;
  const spent=hasWireReset(ctx)&&spentWire(ctx);if(spent)return resetWire(ctx,spent);
  const q=tripPlan(ctx,at);if(!q||!api.payTrap(p,q.parts))return false;
  const id='classTrap'+(s.subclassTrapSerial=(s.subclassTrapSerial??0)+1);
  rows[id]={id,x:at.x,y:at.y,inside:null,houseHeight:0,ownerId:p.id,ownerLife:api.ownerLife(p),kind:'tripWire',createdAt:s.time,a:q.a,b:q.b,radius:q.radius,parts:q.parts,prone:q.prone,restrain:q.restrain,bleed:q.bleed,cap:q.cap,spent:false,until:s.time+clock(api,60),armedAt:s.time+clock(api,.25),hidden:false,known:{},next:s.time};
  tripCasts.add(ctx.plan);tripCommitted.set(ctx.plan,id);s.subclassTripWireCount=tripCount(s);cue(s,rows[id],api,'Trip wire anchored');return true;
 }
 if(o.action==='trapRearm'){
  if(tripCasts.has(ctx.plan))return true;const t=spentWire(ctx);return t?resetWire(ctx,t):false;
 }
 if(o.action==='trapPlace'){
  const kind=o.subtype,anchors=kind==='wire'&&hasAnchoredWeb(ctx)?anchoredWeb(ctx,at):null,parts=anchors?null:physicalParts[kind];
  const merged=mergeTrap(s,p,at,o,api);
  if(merged){
   if(kind==='blastGlyph'){merged.kind=kind;merged.damage=Math.max(merged.damage,q||4);merged.armedAt=Math.max(merged.armedAt,s.time+clock(api,3));}
   if(kind==='healGlyph'){merged.heal=Math.max(merged.heal,q||6);if(merged.kind==='glyph')merged.kind=kind;}
   if(kind==='glyph')merged.alarm=true;
   if(kind==='choke'){merged.stop=merged.stop||o.stop===true;merged.alarm=merged.alarm||o.alarm===true;merged.slow=merged.slow||o.slow===true;if(o.damage)merged.damage=Math.max(merged.damage,q||1);}
   if(['wire','glass'].includes(kind)){merged.damage=Math.max(merged.damage,o.slowOnly||o.anchored?0:q||4);merged.slow=merged.slow||o.slow===true||o.slowOnly===true;merged.allyPass=merged.allyPass||o.allyPass===true;}
   if(kind==='glass'&&o.stepDice)merged.stepDice=[...o.stepDice];
   if(kind==='freeze'){merged.slow=merged.slow||!o.chillDice; if(o.chillDice)merged.chillDice=[...o.chillDice];}
   merged.radius=Math.max(merged.radius,clamp(o.radius??1,.25,6));return true;
  }
  if(parts&&!api.payTrap(p,parts))return false;
  const id='classTrap'+(s.subclassTrapSerial=(s.subclassTrapSerial??0)+1);
  const hidden=['glyph','blastGlyph','healGlyph','spike'].includes(kind);
  rows[id]={id,x:at.x,y:at.y,inside:at.inside??null,houseHeight:at.houseHeight??0,ownerId:p.id,ownerLife:api.ownerLife(p),kind,
   radius:anchors?Math.max(clamp(o.radius??1,.25,6),gap(anchors.a,anchors.b)/2+.55):clamp(o.radius??1,.25,6),...(anchors??{}),until:s.time+clock(api,o.duration??60),armedAt:s.time+clock(api,kind==='blastGlyph'?3:.25),
   hidden,createdAt:s.time,known:{},stop:kind==='choke'&&o.stop===true,damage:kind==='choke'&&o.damage?Math.max(1,q||1):['wire','glass','spike','blastGlyph'].includes(kind)&&!o.slowOnly&&!o.anchored?Math.max(1,q||4):0,heal:kind==='healGlyph'?Math.max(1,q||6):0,alarm:kind==='glyph'||kind==='choke'&&o.alarm===true,slow:['freeze','slowZone'].includes(kind)&&!o.chillDice||o.slow===true||o.slowOnly===true,...(o.chillDice?{chillDice:[...o.chillDice]}:null),
   parts:parts?{...parts}:null,allyPass:!!o.allyPass,...(kind==='glass'&&o.stepDice?{stepDice:[...o.stepDice]}:null),next:s.time,touched:{}};
  if(!hidden)cue(s,rows[id],api,'Surface hazard');
  return true;
 }
 const matches=trapRows(s,p,at,o,api);
 if(o.action==='trapBypass'||o.action==='trapWardPass'){
  const found=bypassRows(s,p,at,o,api).slice(0,o.action==='trapBypass'?1:4),bag=p.subclassTrapBypass??={};
  for(const [id,q]of Object.entries(bag))if(q.until<=s.time||!rows[id])delete bag[id];
  for(const t of found){if(Object.keys(bag).length>=8&&!bag[t.id])delete bag[Object.keys(bag)[0]];bag[t.id]={life:api.ownerLife(p),createdAt:t.createdAt,until:s.time+clock(api,6)};if(o.action==='trapWardPass')t.known[api.ownerLife(p)]=s.time+clock(api,6);}
  return found.length>0;
 }
 if(o.action==='trapAllyPass'){
  const t=matches.find(t=>['wire','glass','tripWire'].includes(t.kind)&&t.ownerLife===api.ownerLife(p)&&!t.allyPass);if(!t)return false;t.allyPass=true;return true;
 }
 if(o.action==='trapDetect'){
  for(const t of matches)t.known[api.ownerLife(p)]=s.time+clock(api,o.duration??60);
  return true;
 }
 if(o.action==='trapSalvage'){
  const t=matches.find(t=>t.parts&&api.canReceiveTrap(p,t.parts));
  if(t&&api.receiveTrap(p,t.parts)){removeTrap(s,rows,t,api);s.subclassTripWireCount=tripCount(s);return true;}return false;
 }
 if(o.action==='trapDetonate'){
  const t=matches.find(t=>triggerable(t,o)),owner=t&&ownerOf(s,t,api);
  if(!t||!owner)return false;
  const exposed=api.near(s,t.x,t.y,t.radius);fire(s,t,owner,exposed,api);if(t.kind==='freeze'){t.armedAt=s.time;t.next=s.time;if(t.chillDice)for(const a of exposed)if(live(a)&&same(s,t,a,api)&&gap(t,a)<=t.radius&&api.golemRuntime.hostile(s,owner,a))(t.touched??={})[a.id]={x:a.x,y:a.y};}else delete rows[t.id];return true;
 }
 if(o.action==='trapClear'||o.action==='trapDisarm'){
  const used=tripCommitted.get(ctx.plan)??(hasWireReset(ctx)?spentWire(ctx)?.id:null);
  const eligible=o.action==='trapDisarm'&&hasWirePlacement(ctx)?matches.filter(t=>t.id!==used):matches;
  for(const t of eligible.slice(0,o.action==='trapClear'?12:1))removeTrap(s,rows,t,api);s.subclassTripWireCount=tripCount(s);
  return true;
 }
 return false;
}
// Mortar Pop clears only actual web/wire geometry in reach. It does
// not disarm an unrelated mine/glyph or silently return its spent parts.
export function mortarWebRows(s,p,api){
 return Object.values(s.subclassTraps??{}).filter(t=>['wire','tripWire'].includes(t.kind)&&t.until>s.time&&same(s,p,t,api)&&
  (gap(p,t)<=1.55||t.kind==='tripWire'&&t.captive?.id===p.id&&t.captive.life===api.ownerLife(p))&&!api.golemRuntime.cover(s,p,t)).slice(0,12);
}
export function mortarClearWebs(s,p,api){
 const rows=s.subclassTraps??{},found=mortarWebRows(s,p,api);
 for(const t of found)removeTrap(s,rows,t,api);
 if(found.length)s.subclassTripWireCount=tripCount(s);return found.length;
}
export function stepSubclassTraps(s,api){
 const rows=s.subclassTraps;if(!rows)return;
 for(const [id,t] of Object.entries(rows)){
  const owner=ownerOf(s,t,api);
  if(!owner||t.until<=s.time||t.kind==='wire'&&t.anchorA&&!api.webAnchorsValid?.(s,t)){removeTrap(s,rows,t,api);if(t.kind==='tripWire')s.subclassTripWireCount=tripCount(s);continue;}
  if(t.kind==='tripWire'){if(t.captive){const a=api.actor(s,t.captive.id);if(!live(a)||api.ownerLife(a)!==t.captive.life||a.elementalStatuses?.wireRestraint?.until<=s.time||a.elementalStatuses?.wireRestraint?.trap!==t.id)releaseWire(s,t,api);}continue;}
  if(t.armedAt>s.time||t.next>s.time)continue;
  t.next=s.time+clock(api,.22);
  const actors=api.near(s,t.x,t.y,t.radius).filter(a=>live(a)&&!trapBypassed(s,a,t,api)&&same(s,t,a,api)&&gap(t,a)<=t.radius&&(!(t.kind==='wire'&&t.a)||wireGap(t,a)<=.42)&&(!['wire','glass','choke','freeze','slowZone','spike'].includes(t.kind)||!(a.subclassAwnHazardUntil>s.time&&airHeight(s,a)>.45||a.subclassWingLift>.45))&&
    (t.heal>0&&allied(s,owner,a,api)&&a.hp<(api.golemRuntime.maxHp(s,a)??100)||
      (t.damage>0||t.alarm||t.slow||t.stop||t.chillDice)&&(['wire','glass'].includes(t.kind)&&!t.allyPass?a.id!==owner.id:api.golemRuntime.hostile(s,owner,a))));
  if(t.kind==='freeze'||t.kind==='slowZone'||t.kind==='wire'||t.kind==='glass'||t.kind==='choke'){
   const active=new Set(actors.map(a=>a.id));
   for(const id of Object.keys(t.touched))if(!active.has(id))delete t.touched[id];
   for(const a of actors){
    const prev=t.touched[a.id];
    // Wire damage occurs on entry and each full travelled tile (5 ft),
    // never repeatedly merely because the tick runs faster.
    const damageDue=!prev||gap(prev,a)>=1;
    if((damageDue&&['wire','glass'].includes(t.kind))||(!prev&&(t.kind==='choke'||t.chillDice))){
     t.touched[a.id]={x:a.x,y:a.y};
     fire(s,t,owner,[a],api);
    }else if(t.slow)applyElementalStatus(s,a,{id:'slow',duration:.65,magnitude:.5,terrainSlow:true,trapSlow:true},owner,api.golemRuntime);
   }
  }else if(actors.length){fire(s,t,owner,actors,api);delete rows[id];}
 }
}

// Folded ground tears out the actual anchored hazards in its edited cells.
// It neither reveals hidden trap identity nor pays salvage to the caster.
export function clearFoldTraps(s,keys,api){
 const rows=s.subclassTraps;if(!rows)return;
 for(const t of Object.values(rows)){
  if(t.inside||!keys.has(hexKey(...terrainHex(t.x,t.y)))&&!(t.kind==='tripWire'&&[t.a,t.b].some(a=>keys.has(hexKey(...terrainHex(a.x,a.y))))))continue;
  if(t.kind==='healGlyph')continue;
  removeTrap(s,rows,t,api);
 }
 s.subclassTripWireCount=tripCount(s);
}
// Only a single already detectable actual trap may be targeted by Erase Line.
export function eraseTrapCandidate(s,p,at,api){
 return trapRows(s,p,at,{action:'trapDisarm',radius:.8},api).filter(t=>t.kind!=='healGlyph'&&!api.golemRuntime.cover(s,p,t))[0]??null;
}
export function eraseOneTrap(s,t,api){if(!t||s.subclassTraps?.[t.id]!==t)return false;removeTrap(s,s.subclassTraps,t,api);s.subclassTripWireCount=tripCount(s);return true;}
