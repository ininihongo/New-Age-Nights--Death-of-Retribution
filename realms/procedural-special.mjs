import {SUBCLASSES} from './subclass-catalog.mjs';

// Authoritative identifiers encode the complete route. No client supplied seed,
// coordinate, magnitude or prerequisite is ever accepted by a purchase.
export const PROCEDURAL_STATS=Object.freeze(['strength','perception','endurance','charisma','intelligence','agility','luck']);
export const PROCEDURAL_ELEMENTS=Object.freeze(['E','A','F','W']);
const letters='SPECIAL';
const classes=new Map(SUBCLASSES.map(c=>[c.id,c]));
const abilities=new Map(SUBCLASSES.flatMap(c=>c.abilities.map(a=>[a.id,{ability:a,klass:c}])));
const byStat=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,SUBCLASSES.filter(c=>c.stat===s||c.alternatives?.includes(s))]));
const pools={
 strength:[['melee',.005,'Melee damage','pp'],['doorForce',.012,'Door damage','pp'],['fortForce',.01,'Fortification damage','pp'],['meleeFresh',.006,'Melee damage when healthy','pp'],['meleeLow',.008,'Melee damage to weakened foes','pp'],['meleeHurt',.008,'Melee damage when injured','pp'],['axeForce',.008,'Axe damage','pp'],['meleeArmor',.006,'Melee resistance','pp']],
 perception:[['sight',1,'Sight radius','tiles'],['nightSight',1,'Night sight radius','tiles'],['range',.005,'Ranged reach','pp'],['rangedStill',.006,'Still ranged damage','pp'],['rangedClose',.006,'Close ranged damage','pp'],['rangedFar',.008,'Distant ranged damage','pp'],['boltForce',.006,'Crossbow damage','pp'],['highShot',.007,'High-ground ranged damage','pp']],
 endurance:[['mend',.025,'Natural recovery','HP/sec'],['bedHeal',.10,'Bed recovery','HP/sec'],['stillRegen',.008,'Still stamina recovery','pp'],['foodValue',.01,'Food restoration','pp'],['waterValue',.01,'Water restoration','pp'],['emptyRegen',.012,'Low stamina recovery','pp'],['drinkTired',.01,'Tired hydration','pp'],['starveStamina',.01,'Starved stamina recovery','pp']],
 charisma:[['gift',1,'Gift favor','favor'],['questFavor',1,'Quest favor','favor'],['companyRegen',.006,'Companion mana recovery','pp'],['companyStamina',.008,'Companion stamina recovery','pp'],['companyArmor',.005,'Companion protection','pp'],['supplyGift',1,'Supply-gift favor','favor'],['rallyDamage',.006,'Rallied damage','pp'],['rallyTime',.3,'Rally duration','sec']],
 intelligence:[['manaRegen',.005,'Mana regeneration','pp'],['magic',.005,'Magic damage','pp'],['magicRange',.008,'Spell reach','pp'],['ward',.008,'Ward capacity','pp'],['fire',.008,'Fire damage','pp'],['manaLow',.01,'Low mana regeneration','pp'],['healSelf',.01,'Self healing','pp'],['magicDamage',.006,'Elemental power','pp']],
 agility:[['walk',.003,'Walk speed','pp'],['walkRegen',.006,'Walk stamina recovery','pp'],['guardWalk',.005,'Guarded walk speed','pp'],['roadMove',.004,'Road speed','pp'],['wildMove',.004,'Wilderness speed','pp'],['forestFeet',.006,'Forest speed','pp'],['snowFeet',.006,'Snow speed','pp'],['riverFeet',.006,'River crossing speed','pp']],
 luck:[['xp',.004,'Experience gain','pp'],['killXP',.006,'Hostile kill XP','pp'],['lootGold',.005,'Extra gold chance','pp'],['goldEcho',.005,'Bonus gold chance','pp'],['staminaOnKill',.15,'Stamina on hostile kill','stamina'],['critical',.004,'Critical damage multiplier','pp'],['luckRegen',.008,'Fortune stamina recovery','pp'],['luckyDrink',.01,'Fortune hydration','pp']]
};
const statSet=new Set(PROCEDURAL_STATS);
const emptyPicks=Object.freeze([]);
const cache=new WeakMap();
const rootId=s=>'ps:'+s;
const mediumId=(s,path)=>rootId(s)+':'+path;
const gateId=(s,c)=>rootId(s)+':g'+c;
const elementId=(s,a,l)=>rootId(s)+':'+a+':'+l;
const flatId=(medium,i)=>medium+':f'+i;
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
// Interpolated gradient noise with stable coordinates. Route identity selects
// the sample; its value changes branch shape and percentage but never at runtime.
function noise(t){const x=(hash(t+'/axis')/4294967296)*4096,i=Math.floor(x),f=x-i,w=f*f*(3-2*f),a=hash(t+'/l/'+i)/4294967296,b=hash(t+'/r/'+(i+1))/4294967296;return a+(b-a)*w;}
// Each hero has a stable, private procedural topology. Zero is always a
// continuation so all class gates remain discoverable; other children are
// generated from the authoritative talent seed, attribute and full route.
const treeSeed=p=>Number.isInteger(p?.talentSeed)?p.talentSeed>>>0:0;
function childPaths(seed,stat,path){
 const count=1+Math.floor(hash(seed+'/'+stat+'/'+path+'/fork')/4294967296*3);
 return Array.from({length:count},(_,i)=>path+i);
}
function validEdge(seed,stat,path){
 return childPaths(seed,stat,path.slice(0,-1)).includes(path);
}
function gateRoute(stat,klass){const i=byStat[stat]?.indexOf(klass)??-1;return i<0?null:'0'.repeat(i+1);}
function parse(id){
 if(typeof id!=='string'||!id.startsWith('ps:'))return null;
 const parts=id.split(':');if(parts.length<2||parts.length>4||!statSet.has(parts[1]))return null;
 const [,stat,code,point]=parts;
 if(parts.length===2)return {stat,kind:'root',id};
 if(/^[012]+$/.test(code)){
  if(point!=null&&!/^f[0-7]$/.test(point))return null;
  return {stat,kind:point?'flat':'medium',path:code,medium:mediumId(stat,code),slot:point?+point[1]:null,id};
 }
 if(code.startsWith('g')){
  const klass=classes.get(code.slice(1));if(!klass||!(byStat[stat]?.includes(klass))||point!=null&&!/^f[0-7]$/.test(point))return null;
  return {stat,kind:point?'flat':'class',klass,medium:gateId(stat,klass.id),slot:point?+point[1]:null,id};
 }
 const found=abilities.get(code);if(!found||!byStat[stat]?.includes(found.klass)||point!=null&&!PROCEDURAL_ELEMENTS.includes(point))return null;
 return {stat,kind:point?'element':'ability',...found,element:point??null,id};
}
export function isProceduralPick(id){const n=parse(id);return n?.kind==='flat'||n?.kind==='element';}
function authority(p){
 const picks=Array.isArray(p?.specialPicks)?p.specialPicks:emptyPicks;
 const seed=treeSeed(p);let a=cache.get(picks);if(a?.seed===seed)return a;
 const counts=new Map(),elementSets=new Map(),gateStats=new Map(),gateBinding=new Map(),spent=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,0])),generated=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,0])),owned=new Set();
 for(const id of picks){if(owned.has(id))continue;const n=parse(id);
  if(!n){const stat=typeof id==='string'&&(id.match(/^(?:reinforced-)?(strength|perception|endurance|charisma|intelligence|agility|luck)-?/)??[])[1];if(stat){spent[stat]++;owned.add(id);}continue;}
  if(n.kind==='flat'){
   if(n.path&&!validEdge(seed,n.stat,n.path))continue;
   const set=counts.get(n.medium)??new Set();if(set.size>=4)continue;
   if(n.path&&n.path.length>1&&(counts.get(mediumId(n.stat,n.path.slice(0,-1)))?.size??0)!==4)continue;
   if(n.klass){if((counts.get(mediumId(n.stat,gateRoute(n.stat,n.klass)))?.size??0)!==4||gateBinding.has(n.klass.id)&&gateBinding.get(n.klass.id)!==n.stat)continue;gateBinding.set(n.klass.id,n.stat);}
   set.add(n.slot);counts.set(n.medium,set);owned.add(id);spent[n.stat]++;generated[n.stat]++;
   if(n.klass&&set.size===4&&!gateStats.has(n.klass.id))gateStats.set(n.klass.id,n.stat);
  }else if(n.kind==='element'&&gateStats.get(n.klass.id)===n.stat){
   const set=elementSets.get(n.ability.id)??new Set();if(set.has(n.element))continue;
   set.add(n.element);elementSets.set(n.ability.id,set);owned.add(id);spent[n.stat]++;generated[n.stat]++;
  }
 }
 const buffs=Object.create(null);
 for(const [id,set] of counts){const n=parse(id);const mult=set.size===4?1+mediumPercent(id)/100:1;
  for(const i of set){const [key,amount]=flatValue(n.stat,id,i);buffs[key]=(buffs[key]??0)+amount*mult;}
 }
 a={seed,counts,elementSets,gateStats,gateBinding,spent,generated,owned,buffs};cache.set(picks,a);return a;
}
const mediumPercent=id=>Math.round(6+noise(id+'/power')*14);
function flatValue(stat,id,i){const pool=pools[stat],shift=hash(id+'/pool')%pool.length;return pool[(shift+i)%pool.length];}
const number=n=>String(Math.round(n*1e4)/1e4);
const valueString=(amount,unit)=>unit==='pp'?number(amount*100)+' percentage points':number(amount)+' '+unit;
const title=s=>s[0].toUpperCase()+s.slice(1);
const bank=(p,a,s)=>Math.max(0,Math.floor(Math.max(1,Number.isFinite(p?.stats?.[s])?Math.floor(p.stats[s]):1)/5)-a.spent[s]);
export function proceduralBanks(p){const a=authority(p);return Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,bank(p,a,s)]));}
export function proceduralSpent(p,stat){return authority(p).generated[stat]??0;}
// Unlimited investments remain useful, but the sim's sight scan, projectile
// reach and locomotion must stay numerically and computationally bounded.
// Keep early small allocations linear; later raw points approach a safe
// asymptote smoothly. Legacy effects are not part of this curve.
const softLimits={sight:12,nightSight:8,range:.35,magicRange:.35,walk:.14,roadMove:.14,wildMove:.14,forestFeet:.12,snowFeet:.12,riverFeet:.12,guardWalk:.2,bedHeal:4,mend:2,staminaOnKill:10,gift:12,questFavor:12,supplyGift:12,rallyTime:8,lootGold:.35,goldEcho:.35,xp:.5,killXP:.5,ward:.5,magicDamage:.35,companyArmor:.2,meleeArmor:.2};
export function proceduralBuff(p,key){const raw=authority(p).buffs[key]??0,limit=softLimits[key]??.5,linear=limit*.25;return raw<=linear?raw:linear+(limit-linear)*(-Math.expm1(-(raw-linear)/(limit-linear)));}
export function proceduralNode(p,id){
 const n=parse(id);if(!n)return null;const a=authority(p),{stat}=n,canSpend=bank(p,a,stat)>0;
 if(n.path&&!validEdge(a.seed,stat,n.path))return null;
 if(n.kind==='root')return {...n,name:letters[PROCEDURAL_STATS.indexOf(stat)]+' — '+title(stat),description:'Raise this attribute to earn a sub-point every five ranks. Your character begins with '+childPaths(a.seed,stat,'').length+' connected upgrade '+(childPaths(a.seed,stat,'').length===1?'branch.':'branches.'),branches:childPaths(a.seed,stat,'').length,owned:true,available:(p?.points??0)>0,locked:false,progress:0};
 if(n.kind==='ability'||n.kind==='element'){
  const gateStat=a.gateStats.get(n.klass.id),set=a.elementSets.get(n.ability.id)??new Set(),ready=gateStat===stat,chosen=n.element?set.has(n.element):set.size===4;
  const parent=n.kind==='element'?elementId(stat,n.ability.id,null).replace(/:null$/,''):gateId(stat,n.klass.id);
  return {...n,classId:n.klass.id,abilityId:n.ability.id,parent,owned:chosen,available:n.kind==='element'&&ready&&!chosen&&canSpend,locked:!ready||n.kind==='element'&&set.size===4&&!chosen,progress:set.size,
   name:n.element?({E:'Earth',A:'Air',F:'Fire',W:'Water'})[n.element]+' — '+n.ability.name:n.ability.name,description:n.element?n.ability.elements[n.element]:PROCEDURAL_ELEMENTS.map(e=>e+': '+n.ability.elements[e]).join(' • ')};
 }
 const set=a.counts.get(n.medium)??new Set(),progress=set.size,complete=progress===4;
 const parent=n.path?(n.path.length===1?rootId(stat):mediumId(stat,n.path.slice(0,-1))):mediumId(stat,gateRoute(stat,n.klass));
 const wrongGate=n.klass&&a.gateBinding.has(n.klass.id)&&a.gateBinding.get(n.klass.id)!==stat;
 const prereq=!wrongGate&&(parent===rootId(stat)||(a.counts.get(parent)?.size??0)===4);
 if(n.kind==='flat'){
  const [key,amount,label,unit]=flatValue(stat,n.medium,n.slot),owned=set.has(n.slot),bonus=complete?amount*(1+mediumPercent(n.medium)/100):amount;
  return {...n,parent:n.medium,classId:n.klass?.id,name:label,description:'+'+valueString(bonus,unit)+' '+label.toLowerCase()+'. '+(complete?'Medium mastery applied.':'Choose four of eight to unlock mastery.')+' Stacking bonuses taper at high investment.',owned,available:prereq&&!owned&&!complete&&canSpend,locked:!prereq||complete&&!owned,progress,key,amount:bonus};
 }
 const pct=mediumPercent(n.medium),variety=['Discipline','Mastery','Focus','Practice','Expertise','Attunement','Resolve','Technique'][hash(id+'/name')%8];
 return {...n,parent,classId:n.klass?.id,name:n.klass?.name??title(stat)+' '+variety,description:(n.klass?.concept?n.klass.concept+' ':'')+'Choose four of eight surrounding flats. Mastery increases their values by '+pct+'%. '+(n.kind==='medium'?'Reveals '+childPaths(a.seed,stat,n.path).length+' connected upgrade '+(childPaths(a.seed,stat,n.path).length===1?'branch. ':'branches. '):'')+'Stacking bonuses taper at high investment.'+(wrongGate?' Class is already bound to another letter.':''),owned:complete,available:prereq&&!complete&&canSpend,locked:!prereq,progress,percent:pct};
}
export function proceduralChoose(p,id){
 // A deep route needs four prior purchases for every predecessor. Reject
 // impossible path lengths before noise generation even on hostile input.
 if(typeof id!=='string'||id.length>128+(p?.specialPicks?.length??0))return 'Choose a reachable upgrade hex.';
 const node=proceduralNode(p,id);if(!node||!['flat','element'].includes(node.kind))return 'Choose a small upgrade hex.';
 if(node.owned)return 'This upgrade is already learned.';
 if(node.locked&&node.classId&&authority(p).gateBinding.has(node.classId)&&authority(p).gateBinding.get(node.classId)!==node.stat)return 'This class is already bound to another SPECIAL letter.';
 if(node.locked)return node.kind==='flat'&&node.progress===4?'The four chosen upgrades already locked this hex.':'Unlock the prerequisite first.';
 if(!node.available)return 'Earn another five ranks in this letter for a sub-point.';
 p.specialPicks=[...(Array.isArray(p.specialPicks)?p.specialPicks:[]),id];return null;
}

// Restoring a long valid progression should not rebuild the accumulated state
// on every imported purchase. The working array is private to this replay;
// normal interactive purchases remain immutable for the simulation cache.
export function restoreProceduralPicks(p,ids){
 const accepted=[...(Array.isArray(p.specialPicks)?p.specialPicks:[])];
 p.specialPicks=accepted;const a=authority(p);
 for(const id of ids){
  if(typeof id!=='string'||id.length>128+accepted.length)continue;
  const n=proceduralNode(p,id);if(!n?.available||n.owned||n.locked||!['flat','element'].includes(n.kind))continue;
  accepted.push(id);a.owned.add(id);a.spent[n.stat]++;a.generated[n.stat]++;
  if(n.kind==='flat'){
   const set=a.counts.get(n.medium)??new Set();set.add(n.slot);a.counts.set(n.medium,set);
   if(n.klass){a.gateBinding.set(n.klass.id,n.stat);if(set.size===4&&!a.gateStats.has(n.klass.id))a.gateStats.set(n.klass.id,n.stat);}
  }else{const set=a.elementSets.get(n.ability.id)??new Set();set.add(n.element);a.elementSets.set(n.ability.id,set);}
 }
 cache.delete(accepted); // Recompute the amortized passive totals on demand.
}
export function proceduralClassUnlocked(p,id){return authority(p).gateStats.has(id);}
export function proceduralLearned(p){const a=authority(p),out=[];for(const [id,set] of a.elementSets){const {klass,ability}=abilities.get(id),letters=PROCEDURAL_ELEMENTS.filter(e=>set.has(e));out.push({...ability,classId:klass.id,stat:a.gateStats.get(klass.id),letters,mask:letters.reduce((n,e)=>n|(1<<PROCEDURAL_ELEMENTS.indexOf(e)),0),complete:letters.length===4});}return out;}
function place(node,x,y){return {...node,x,y};}
function polar(r,angle){return [r*Math.cos(angle),r*Math.sin(angle)];}
function neighbors(nodes,edges,p,n,x,y,count,r,rotation=0){
 for(let i=0;i<count;i++){const offset=polar(r,Math.PI*2*i/count+rotation),id=n.kind==='ability'?elementId(n.stat,n.abilityId,PROCEDURAL_ELEMENTS[i]):flatId(n.id,i),child=proceduralNode(p,id);nodes.push(place(child,x+offset[0],y+offset[1]));edges.push({from:n.id,to:id});}
}
function makeBoard(p,classId=null){
 const nodes=[],edges=[],banks=proceduralBanks(p),a=authority(p),klass=classes.get(classId);
 if(klass){const stat=a.gateStats.get(klass.id)??a.gateBinding.get(klass.id)??klass.stat,center=rootId(stat)+':g'+klass.id;
  nodes.push(place({...proceduralNode(p,center),kind:'root',classId:klass.id},0,0));
  for(let i=0;i<klass.abilities.length;i++){const ability=klass.abilities[i],id=rootId(stat)+':'+ability.id,angle=Math.PI*2*i/klass.abilities.length-Math.PI/2,[x,y]=polar(324,angle),n=proceduralNode(p,id);nodes.push(place(n,x,y));edges.push({from:center,to:id});neighbors(nodes,edges,p,n,x,y,4,49,angle);}
  return {nodes,edges,banks,classId};
 }
 for(let si=0;si<PROCEDURAL_STATS.length;si++){
  const stat=PROCEDURAL_STATS[si],angle=Math.PI*2*si/PROCEDURAL_STATS.length-Math.PI/2,root=rootId(stat),[rx,ry]=polar(116,angle);
  nodes.push(place(proceduralNode(p,root),rx,ry));let row=childPaths(a.seed,stat,'').map(path=>mediumId(stat,path)),r=116;
  while(row.length){const width=(row.length-1)*146;r=Math.max(r+162,width/(2*Math.tan(Math.PI/7-.055))+128);const next=[];
   for(let i=0;i<row.length;i++){const id=row[i],n=proceduralNode(p,id),t=(i-(row.length-1)/2)*146+(noise(a.seed+'/'+id+'/jitter')-.5)*10,[x0,y0]=polar(r,angle),x=x0-Math.sin(angle)*t,y=y0+Math.cos(angle)*t;
    nodes.push(place(n,x,y));edges.push({from:n.parent,to:id});neighbors(nodes,edges,p,n,x,y,8,46,angle);
    if(n.kind==='medium'&&n.owned){for(const path of childPaths(a.seed,stat,n.path))next.push(mediumId(stat,path));for(const klass of byStat[stat])if(gateRoute(stat,klass)===n.path)next.push(gateId(stat,klass.id));}
   }row=next;
  }
 }
 return {nodes,edges,banks};
}

// A stationary menu may redraw at the simulation update rate. Reuse its
// immutable layout until the actual purchase array or point budget changes.
const boardCache=new WeakMap();
export function proceduralBoard(p,classId=null){
 const picks=Array.isArray(p?.specialPicks)?p.specialPicks:emptyPicks,key=PROCEDURAL_STATS.map(s=>p?.stats?.[s]??1).join(',')+':'+(p?.points??0)+':'+treeSeed(p);
 let row=boardCache.get(picks);if(!row||row.key!==key){row={key,boards:new Map()};boardCache.set(picks,row);}
 const tag=classes.has(classId)?classId:null;
 if(!row.boards.has(tag))row.boards.set(tag,makeBoard(p,tag));
 return row.boards.get(tag);
}
