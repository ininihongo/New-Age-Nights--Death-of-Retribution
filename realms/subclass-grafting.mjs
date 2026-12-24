// Scavenger Weaver's living graft satchel. Parts are taken from real corpses,
// never fabricated from a successful skill click. A specific recipe is chosen
// before casting Rapid Stitch and consumed only after actual binding succeeds.
import {proceduralClassUnlocked,proceduralLearned} from './procedural-special.mjs';
import {summonSubclassMinion,canSummonSubclassMinion} from './elemental-golems.mjs';
const CLASS='cls-the-taxidermist-scavenger-weaver';
export const GRAFT_PARTS=Object.freeze(['pelt','core','plating','wing','venom']);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const owns=p=>proceduralClassUnlocked(p,CLASS);
const state=p=>p.subclassGrafting??={parts:{},selection:[],capacity:6,harvestPreference:null};
const partSet=p=>Object.fromEntries(GRAFT_PARTS.map(k=>[k,Math.max(0,Math.min(8,Math.floor(p.subclassGrafting?.parts?.[k]??0)||0))]));
const stock=p=>Object.values(partSet(p)).reduce((a,b)=>a+b,0);
const getCapacity=p=>p.subclassGrafting?.capacity===8?8:6;
const allowed=p=>owns(p)&&p.hp>0&&!p.ghost&&!p.offline;
const mastered=(p,id,letter)=>proceduralLearned(p).some(a=>a.id===CLASS+'-'+id&&a.letters.includes(letter));
export function graftCorpseParts(body){
 const c=body?.corpse;
 if(!c||c.person||c.estatePending||body.burial||body.reserved||body.cemeteryWorker||body.cemeteryInTransit||body.carriedByPerson||body.carriedByRole||body.cartId||body.bodyBench)return [];
 const parts=[];
 const avail=(k,resource=null)=>!c.graftHarvested?.[k]&&(!resource||(body.pack?.[resource]??0)>=1);
 if(avail('pelt','hide'))parts.push({part:'pelt',debit:'hide'});
 if(c.wild==='crawler'&&avail('plating','stone'))parts.push({part:'plating',debit:'stone'});
 if(c.wild==='manticore'&&avail('core','crystal'))parts.push({part:'core',debit:'crystal'});
 if(c.wild==='slime'&&avail('core','fiber'))parts.push({part:'core',debit:'fiber'});
 // A wing is taken from an actual feathered carcass, not created by the
 // grafting menu. Current wildlife contains no separate flying bird enemy.
 if(c.wild==='chicken'&&avail('wing','feather'))parts.push({part:'wing',debit:'feather'});
 if(['spider','manticore'].includes(c.wild)&&avail('venom'))parts.push({part:'venom',debit:null});
 return parts;
}
function reachable(s,p,d,api,r=2.5){
 return d&&(!api.canGraftCorpse||api.canGraftCorpse(s,p,d,r))&&gap(p,d)<=r&&api.sameSpace(s,p,d)&&(!api.golemRuntime?.sight||api.golemRuntime.sight(s,p,d));
}
export function graftView(s,p,api){
 if(!owns(p))return null;
 const g=p.subclassGrafting,parts=partSet(p);
 return {parts,capacity:getCapacity(p),total:stock(p),selection:[...(g?.selection??[])].filter(k=>GRAFT_PARTS.includes(k)),three:mastered(p,'10','E'),harvestPreference:g?.harvestPreference??null,autoHarvest:g?.autoHarvest===true,
   corpses:Object.values(s.drops??{}).filter(d=>reachable(s,p,d,api)).map(d=>({id:d.id,name:d.corpse?.name,parts:graftCorpseParts(d).map(r=>r.part)})).filter(d=>d.parts.length)};
}
export function graftSelect(p,parts,harvestPreference=undefined){
 if(!allowed(p)||!Array.isArray(parts)||![2,3].includes(parts.length)||parts.length===3&&!mastered(p,'10','E')||
  new Set(parts).size!==parts.length||parts.some(k=>!GRAFT_PARTS.includes(k)||partSet(p)[k]<1))return false;
 if(harvestPreference!==undefined&&harvestPreference!==null&&!GRAFT_PARTS.includes(harvestPreference))return false;
 const g=state(p);g.selection=[...parts];
 if(harvestPreference!==undefined)g.harvestPreference=harvestPreference;return true;
}
export function graftSetHarvestPreference(p,part){
 if(!allowed(p)||(part!==null&&!GRAFT_PARTS.includes(part)))return false;
 state(p).harvestPreference=part;return true;
}
export function canHarvestGraft(s,p,body,part,api,r=2.5){
 return allowed(p)&&stock(p)<getCapacity(p)&&reachable(s,p,body,api,r)&&graftCorpseParts(body).some(row=>row.part===part);
}
export function harvestGraft(s,p,body,part,api,r=2.5){
 if(!canHarvestGraft(s,p,body,part,api,r))return false;
 const row=graftCorpseParts(body).find(q=>q.part===part);
 if(row.debit){body.pack[row.debit]--;if(body.pack[row.debit]===0)delete body.pack[row.debit];}
 (body.corpse.graftHarvested??={})[part]=true;
 const g=state(p);g.parts=partSet(p);g.parts[part]++;return true;
}
export function harvestGraftOnKill(s,p,body,api){
 if(!mastered(p,'01','A')||!allowed(p)||p.subclassGrafting?.autoHarvest!==true)return false;
 const opts=graftCorpseParts(body),wanted=p.subclassGrafting?.harvestPreference;
 const row=opts.find(r=>r.part===wanted)??(opts.length===1?opts[0]:null);
 return !!row&&harvestGraft(s,p,body,row.part,api,12);
}
export function armGraftHarvest(p){if(!allowed(p)||!mastered(p,'01','A'))return false;state(p).autoHarvest=true;return true;}
export function expandGraftSatchel(p){
 if(!allowed(p)||getCapacity(p)===8)return false;
 state(p).capacity=8;return true;
}
function chosen(p,n=2){
 const sel=p.subclassGrafting?.selection;
 return allowed(p)&&Array.isArray(sel)&&sel.length===n&&new Set(sel).size===n&&sel.every(k=>GRAFT_PARTS.includes(k)&&partSet(p)[k]>0)?sel:null;
}
export function canBindGraft(s,p,at,api,n=2){return !!chosen(p,n)&&canSummonSubclassMinion(s,p,'graft',at,api.golemRuntime);}
export function bindGraft(s,p,at,api,n=2){
 if(!canBindGraft(s,p,at,api,n))return null;
 const parts=chosen(p,n),a=summonSubclassMinion(s,p,'graft',at,api.golemRuntime,null,{graftParts:parts});
 if(!a)return null;
 const g=state(p);for(const k of parts)g.parts[k]--;g.selection=[];return a;
}
