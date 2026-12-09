// The campaign transfers real stock and resident IDs, never spawn budgets.
import {hash} from './world.mjs';

export const COLONY_EVENT='nomad_founders';
export const MIN_PARENT_RESIDENTS=9;
export const MIN_COLONY_CREW=5;
export const MAX_COLONY_CREW=7;

export function colonySeedKey(id) {
 return [...String(id)].reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,1);
}
export function colonyCrew(seed,town,attempt,eligible,protectedSeats,adults){
 const u=colonySeedKey(town),fit=eligible.slice().sort((a,b)=>
  hash(seed,u,colonySeedKey(a.id),66559+attempt)-hash(seed,u,colonySeedKey(b.id),66559+attempt)||a.id.localeCompare(b.id));
 const max=Math.min(MAX_COLONY_CREW,adults-MIN_PARENT_RESIDENTS);
 const n=Math.min(max,MIN_COLONY_CREW+Math.floor(hash(seed,u,attempt,66122)*3));
 const seats=new Map(protectedSeats),members=[];
 for(const person of fit){
  if(members.length>=n)break;
  if(person.job&&seats.has(person.job)){
   const free=seats.get(person.job);
   if(free<=1)continue;
   seats.set(person.job,free-1);
  }
  members.push(person);
 }
 if(members.length<MIN_COLONY_CREW)return null;
 const captain=Math.floor(hash(seed,u,attempt,66123)*members.length);
 return [members[captain],...members.filter((_,i)=>i!==captain)];
}
export function colonyHamletTypes(n){
 // A plain tent has a single real cot. Supply one per colonist rather than
 // treating a generated-looking tent as household capacity without beds.
 return ['store','gatherer','builder',...Array(n).fill('tent')];
}
export function colonyManifest(types,cost,crew){
 const goods={food:crew*4,water:crew*5};
 for(const k of ['flag',...types])for(const [item,n] of Object.entries(cost(k)))goods[item]=(goods[item]??0)+n;
 // Carries an emergency replacement for temporary shelters. The same tents
 // are salvaged each morning; a rebuilt camp doesn't create material.
 for(const [item,n] of Object.entries(cost('tent')))goods[item]=(goods[item]??0)+n;
 return goods;
}
export function colonyStockPlan(depots,free,goods,forge,retain){
 const orders={};let possible=true;
 for(const item of new Set([...Object.keys(goods),...Object.keys(forge)])){
  const sources=depots.map(b=>({id:b.id,available:free(b,item)})).filter(b=>b.available>0),want=(goods[item]??0)+(forge[item]??0);
  if(sources.reduce((v,b)=>v+b.available,0)<want+(retain[item]??0)){possible=false;break;}
  for(const [use,wanted] of [['forge',forge[item]??0],['cargo',goods[item]??0]]){
   let remaining=wanted;
   for(const b of sources){
    const n=Math.min(b.available,remaining);
    if(n>0){const q=orders[b.id]??={forge:{},cargo:{}};q[use][item]=n;b.available-=n;remaining-=n;}
    if(remaining<=0)break;
   }
  }
 }
 return possible?orders:null;
}

