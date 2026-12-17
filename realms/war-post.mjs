// Compatibility surface shared with older camp code. Playable mail now uses the local Post Office network.
import {postalSnapshot,postalAction,advancePostal,postalWorkerBusy,rememberPostalContact} from './postal.mjs';
import {recallRoyalRegiment} from './royal-regiments.mjs';

export const rememberWarPostContact=rememberPostalContact;
export function rememberWarPostVisit(){return false;}
export const warPostSnapshot=postalSnapshot;
export const applyWarPost=postalAction;
export const warPostWorkerBusy=postalWorkerBusy;
export function warPostArmyRegiments(s,p){
 if(!p)return [];
 const k=p.role>=2?'p:'+p.role+':'+(p.familyIdentity??p.id)+':'+(p.life??0):'n:'+p.id;
 return Object.values(s.warPost?.columns??{}).filter(c=>c.kind==='assemble'&&c.king===k&&['arrived','follow'].includes(c.phase))
  .map(c=>s.director?.royalRegiments?.[c.regiment]).filter(r=>r?.mission?.stage==='external');
}

// Unwind a legacy courier assignment if an existing save still references it.
export function clearWarPostRegiment(s,r){
 const column=s.warPost?.columns?.[r.id];
 if(!column)return false;
 if(r.mission?.id===column.id)recallRoyalRegiment(s,r,column.id,'The regiment returned to its settlement.');
 delete s.warPost.columns[r.id];
 return true;
}
export function advanceWarPost(s,dt,h){
 if(s.warPost&&!s.warPost.postalMigrated){
  for(const [k,entries] of Object.entries(s.warPost.known??{})){
   if(!Object.keys(entries.people??{}).length)continue;
   const p=Object.values(s.players??{}).find(n=>n?.role>=2&&'p:'+n.role+':'+(n.familyIdentity??n.id)+':'+(n.life??0)===k);
   if(!p)continue;
   const data=s.postal??={known:{},letters:{},meetings:{},warPartyAccepted:{}};
   data.known[k]={...entries.people,...data.known[k]};
  }
  for(const n of Object.values(s.people??{}))delete n.warCourier;
  for(const id of Object.keys(s.warPost.columns??{})){
   const r=s.director?.royalRegiments?.[id];if(r)clearWarPostRegiment(s,r);
  }
  s.warPost.postalMigrated=true;
 }
 advancePostal(s,dt,h);
}
