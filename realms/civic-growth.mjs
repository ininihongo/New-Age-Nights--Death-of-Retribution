import {BUILD,HOUSING,JOBS,structureLabor} from './rules.mjs';
import {hash,realmCost} from './world.mjs';

/** A growth order is durable; ranked candidate scans and path caches never enter a save. */
export const civicGrowthEnabled=s=>s.directed&&s.localDialogue&&(s.settlementGen??0)>=8;
export const civicGrowthTown=(s,t,f=s.buildings?.[t?.flag])=>Boolean(civicGrowthEnabled(s)&&t?.generated&&f?.generated&&f.hp>0&&!f.estateUnclaimed&&
 !t.lost&&!t.regionalBuild&&(!t.founderTown||t.colonyFounded===true)&&t.kind!=='warcamp'&&(!['gathering','founding'].includes(t.stage)||t.initialCount!=null)&&
 !t.faction?.startsWith('hero:')&&!s.players?.[f.owner]);
export const growthLive=n=>Boolean(n?.hp>0&&!n.dead&&!n.ghost&&!n.soulForm);
export const growthResident=n=>growthLive(n)&&n.settled&&!n.child&&!n.party&&!n.leader&&!n.unit&&!n.watch&&!n.event&&!n.campDuty&&
 !n.messenger&&!n.royalDuty&&!n.royalDeployment&&!n.royalDeputy&&!n.royalTitle&&!n.watchRecruit&&!n.civicStall;
export const rawExpansionGoods=new Set(['wood','stone','fiber','food','water','grain']);
export const constructionBalance=(need={},supplied={},bag={})=>Object.fromEntries(Object.entries(need)
 .map(([k,n])=>[k,Math.max(0,n-(supplied[k]??0)-(bag[k]??0))]).filter(([,n])=>n>0));
const capBySize={hamlet:16,village:29,town:46,city:64};
export const CIVIC_TAVERN_MIN_POPULATION=6;
export const CIVIC_TAVERN_OPENING_SERVINGS=6;
// The inn's opening stock is surplus: resident supplies stay in the public stores.
export const civicTavernReserve=pop=>Math.max(8,Math.ceil(pop*.65));
const newAsset=(id,x)=>({id,...x});
export const civicPublicSupply=(b,flag,type)=>b?.type===type&&b.flag===flag&&b.hp>0&&!b.buried&&
 b.claimedBy==null&&!b.npcBusinessDeed&&!b.estateUnclaimed&&!b.fieldCamp;
export const civicPublicMarket=(b,flag)=>civicPublicSupply(b,flag,'market');
const civicPlanLimit=(t,pop)=>Math.max(capBySize[t.urbanProfile?.size??t.kind]??16,Math.min(64,6+Math.floor(pop*1.12)));

export function civicGrowthNeeds(s,t,buildings,people,projects,stock,capacity,pressure={}){
 const pop=people.filter(n=>!n.child).length;
 if(buildings.length+projects.length>=civicPlanLimit(t,pop)||pop<2)return [];
 const have=type=>buildings.filter(b=>b.type===type&&(type!=='market'||civicPublicMarket(b,t.flag))).length+projects.filter(j=>j.type===type).length;
 const homes=buildings.filter(b=>HOUSING.includes(b.type)&&b.reservedHome==null&&b.claimedBy==null);
 const founderBeds=people.filter(n=>!n.child&&s.buildings[n.home]?.ownerPerson===n.id&&s.buildings[n.home]?.hp>0&&n.nomadResidence?.home===n.home).length;
 const beds=homes.reduce((n,b)=>n+capacity(b),founderBeds);
 const unhoused=people.filter(p=>!p.child&&(!p.home||!s.buildings[p.home]?.hp)).length;
 const plans=[],add=(type,reason)=>{if(!plans.some(p=>p.type===type))plans.push({type,reason});};
 const developing=Boolean(t.townFounding),trade= !developing||pressure.tradeReady===true;
 const adequate=Math.min(stock('food'),stock('water'))>=Math.max(2,Math.ceil(pop*.23));
 if(!have('store'))add('store','Supplies need a common depot');
 if(developing&&!have('lumber'))add('lumber','Construction needs a steady timber supply');
 if(!have('gatherer')||!adequate&&have('gatherer')<Math.ceil(pop/9))add('gatherer','The town needs reliable food and water');
 const homeInProgress=projects.some(p=>HOUSING.includes(p.type));
 const needBeds=beds<pop||unhoused>1&&beds<=pop;
 const reserve=Math.max(2,Math.ceil(pop*.20));
 const businesses=buildings.filter(b=>Object.hasOwn(JOBS,b.type)).length;
 const keepBeds=beds<pop+reserve||homes.length<=businesses&&beds<pop+2*reserve;
 if(!homeInProgress&&(needBeds||keepBeds))
  add(pop>=20?'home':pop>=11?'house':pop>=4?'hovel':'tent',needBeds?'Residents need spare beds':'Make room for new households');
 if(!have('lumber')&&pop>=3)add('lumber','Construction needs a steady timber supply');
 if(!have('mine')&&pop>=5)add('mine','The town needs stone and ore close at hand');
 if(developing&&adequate&&pop>=6&&!have('market')&&['gatherer','lumber','store'].every(k=>buildings.some(b=>b.type===k)))
  plans.unshift({type:'market',reason:'Open trade with a nearby settlement'});
 if(!adequate||!developing&&needBeds&&!homeInProgress)return plans;
 if(!have('cemetery')&&have('store')&&pop>=6)add('cemetery','Assign cemetery workers to tend burials outside town');
 if(!have('builder')&&pop>=4)add('builder','The town needs regular builders');
 if(!have('well')&&pop>=6&&stock('water')<pop)add('well','Gatherers need a closer water source');
 if(!have('tavern')&&pressure.tavernReady===true)plans.unshift({type:'tavern',reason:'Open an early tavern for meals, drink and travelers'});
 if((have('tavern')||pressure.tavernReady===true)&&!have('farmstead')&&pop>=6)add('farmstead','Plant grain for the tavern brewery and settlement meals');
 if(!developing&&!have('market')&&pop>=6)add('market','The town needs a place to trade');
 if(trade&&!have('smith')&&pop>=7&&have('mine'))add('smith','Equip workers and defenders after opening the trade road');
 for(const station of pressure.stations??[])if(!have(station)&&JOBS[station]&&pop>=7&&(trade||!['smith','bloomery'].includes(station)))add(station,'Make materials the workshops are waiting on');
 const industry=[
  ['joinery',7,'wood',5,'Timber can be processed into planks for tools and trade'],
  ['loomhouse',9,'fiber',3,'Turn gathered fiber into cloth and light armor'],
  ['bloomery',trade?11:Infinity,'ore',2,'Smelt local ore into metal for the blacksmith'],
  ['farmstead',10,'seed',2,'Grow a steadier food reserve'],
  ['tannery',13,'hide',2,'Process hides into leather for armor'],
  ['pottery',14,'clay',3,'Develop a local kiln'],
  ['gristmill',14,'grain',5,'Mill the settlement’s grain'],
  ['bakehouse',15,'flour',2,'Bake with flour from the settlement'],
  ['glassworks',19,'sand',4,'Use local sand for glasswork']
 ];
 for(const [type,min,item,qty,reason] of industry)if(!have(type)&&pop>=min&&stock(item)>=qty)add(type,reason);
 if(trade&&s.armory&&pop>=8&&!have('barracks')&&have('smith'))add('barracks','Train a watch once the forge can equip them');
 if(trade&&s.armory&&!have('armory')&&have('smith')&&have('barracks')&&pop>=11)
  add('armory','Secure the growing guard and workers’ equipment');
 if(trade&&!have('range')&&pop>=14&&have('barracks'))add('range','Train ranged defenders');
 if(trade&&!have('university')&&pop>=22&&have('range'))add('university','Train specialist defenders');
 if(!have('school')&&s.dynasty===1&&people.some(n=>n.child))add('school','Children need a classroom');
 if(!have('bank')&&pop>=18&&have('market'))add('bank','The market needs a place to keep its gold');
 if(pressure.storage&&have('store')<Math.max(2,Math.ceil(pop/11)))add('store','The original depot is full');
 return plans;
}

/** Neighborhood choices are based on how a building will actually be used. */
export function civicGrowthAnchor(s,t,buildings,type){
 const group=types=>buildings.filter(b=>types.includes(b.type));
 const center=(list)=>list.length?{x:list.reduce((n,b)=>n+b.x,0)/list.length,y:list.reduce((n,b)=>n+b.y,0)/list.length}:t;
 const civic=group(['flag','market','store']),homes=group(HOUSING),industry=group(['lumber','smith','mine','bloomery','tannery','joinery','pottery']);
 const ordinal=buildings.length,roll=hash(s.seed,Math.floor(t.x)+ordinal,Math.floor(t.y),1831);
 const angle=Number.isFinite(t.urbanProfile?.orientation)?t.urbanProfile.orientation*Math.PI/2:roll*Math.PI*2;
 if(type==='armory')return center(group(['barracks','range','smith','store']));
 if(HOUSING.includes(type))return homes.length?center(homes):{x:t.x+Math.cos(angle+1.1)*7,y:t.y+Math.sin(angle+1.1)*7};
 if(['mine','lumber','bloomery','tannery','glassworks','pottery','joinery','smith','farmstead'].includes(type)){
  if(industry.length)return center(industry);
  const outward=angle+Math.PI*(.83+roll*.32);
  return {x:t.x+Math.cos(outward)*13,y:t.y+Math.sin(outward)*13};
 }
 if(['school','well','gatherer','loomhouse'].includes(type)&&homes.length)return center(homes);
 return center(civic);
}

export function civicGrowthSite(s,t,type,at,{deposit=0,progress=0,reason='A planned settlement improvement'}={}){
 if(!Object.hasOwn(BUILD,type)||type==='flag'||!Number.isFinite(at?.x+at?.y))return null;
 const required=realmCost(s,BUILD[type][1],'constructionCost'),labor=structureLabor(type);
 const portion=progress>0?1:Math.min(1,Math.max(0,deposit));
 const work=Math.min(.98,Math.max(0,progress))*labor;
 return newAsset('civic-site:'+t.flag+':'+(++s.serial),{...at,type,flag:t.flag,town:t.id,autonomous:true,civicGrowth:true,
  required,materials:Object.fromEntries(Object.entries(required).map(([k,n])=>[k,Math.floor(n*portion)]).filter(([,n])=>n>0)),
  labor,work,need:reason,createdAt:s.time,state:work>0?'In progress':portion>=1?'Waiting for builders':'Awaiting materials'});
}

/** Follow real recipes back to harvestable inputs, without counting the same stock twice. */
export function civicSupplyPlan(required,stock,recipe,hasStation){
 const left=new Map(),raw={},products={},stations=new Set();
 const need=(k,n,prior)=>{
  if(!left.has(k))left.set(k,Math.max(0,stock(k)));
  const take=Math.min(n,left.get(k));left.set(k,left.get(k)-take);n-=take;if(n<=0)return;
  const r=recipe(k);
  if(rawExpansionGoods.has(k)||!r||prior.has(k)){
   raw[k]=(raw[k]??0)+n;
   if(k==='ore'&&!hasStation('mine'))stations.add('mine');
   return;
  }
  products[k]=(products[k]??0)+n;
  if(!hasStation(r.station))stations.add(r.station);
  const batches=Math.ceil(n/r.count);const next=new Set([...prior,k]);
  for(const [item,amount] of Object.entries(r.inputs??{}))need(item,amount*batches,next);
 };
 for(const [item,n] of Object.entries(required??{}))if(n>0)need(item,n,new Set());
 return {raw,products,stations:[...stations]};
}

export function chooseCivicSiteWork(s,jobs,shortage){
 const sorted=jobs.slice().sort((a,b)=>Number(Boolean(b.haul))-Number(Boolean(a.haul))||
  b.work/b.labor-a.work/a.labor||shortage(a)-shortage(b)||a.createdAt-b.createdAt||a.id.localeCompare(b.id));
 return sorted[0]??null;
}

