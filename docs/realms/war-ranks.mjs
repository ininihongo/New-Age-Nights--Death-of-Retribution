// Offices are revocable delegations, not a transfer of the faction's banners.
// Bind them to a character's life, not just their authenticated player slot.
const warOfficeRanks=['member','recruit','captain'];
const wrOwn=(map,id)=>typeof id==='string'&&map&&Object.hasOwn(map,id)?map[id]:null;
const wrPresent=p=>p&&p.role>=2&&p.hp>0&&!p.dead&&!p.ghost;
const wrLife=p=>String(p.familyIdentity??p.id)+':'+(p.life??0);
const wrBanner=(s,id,owner)=>{
 const f=wrOwn(s.buildings,id);
 return f?.type==='flag'&&f.hp>0&&!f.generated&&(f.owner??2)===owner?f:null;
};
export function warOffice(s,p){
 if(!wrPresent(p))return null;
 const owner=s.social?.faction?.[p.role],o=s.social?.warOffices?.[p.role];
 if(!Number.isSafeInteger(owner)||!o||o.owner!==owner||o.life!==wrLife(p)||!warOfficeRanks.includes(o.rank))return null;
 const flag=wrBanner(s,o.flag,owner)?.id??null;
 return {owner,rank:o.rank,flag,regiment:o.rank==='captain'?o.regiment??null:null};
}
export function warGoverns(s,p,b){
 if(!wrPresent(p)||!b||b.generated)return false;
 const id=b.flag??b.id;
 if(!s.social&&s.socialView?.warOffice?.flag===id&&s.socialView.warOffice.owner!=null)return true;
 return warOffice(s,p)?.flag===id;
}
export function warPlayerRegiment(s,p){
 const office=warOffice(s,p),r=wrOwn(s.director?.royalRegiments,office?.regiment);
 return r&&wrBanner(s,r.flag,office.owner)&&r.flag===office.flag?r:null;
}
export function warRankView(s,p,faction){
 if(!p||!faction)return {};
 const office=warOffice(s,p), describe=(id,o)=>({id,rank:o?.rank??'member',flag:o?.flag??null,regiment:o?.regiment??null});
 const name=f=>f.factionName??Object.values(s.director?.towns??{}).find(t=>t.flag===f.id)?.name??'Settlement '+Math.floor(f.x)+', '+Math.floor(f.y);
 if(faction.owner!==p.role)return {warOffice:office};
 return {warOffice:office,warMembers:Object.fromEntries(faction.members.filter(i=>i!==p.role).map(i=>[i,describe(i,warOffice(s,s.players[i]))])),
  warSettlements:Object.values(s.buildings).filter(f=>wrBanner(s,f.id,p.role)).map(f=>({id:f.id,name:name(f)})),
  warRegiments:Object.values(s.director?.royalRegiments??{}).filter(r=>wrBanner(s,r.flag,p.role)).map(r=>({id:r.id,flag:r.flag,name:s.people[r.captain]?.name??'Regiment'}))};
}
export function applyWarOffice(s,p,a){
 const no=message=>({ok:false,message}),role=a.target,q=s.players?.[role];
 if(!wrPresent(p)||p.offline||!Number.isSafeInteger(role)||!wrPresent(q)||s.social?.faction?.[role]!==p.role)
  return no('Only the faction owner can appoint a living faction member.');
 const old=warOffice(s,q)??{rank:'member',flag:null,regiment:null};
 const {rank=old.rank,flag=old.flag}=a;
 const regiment=rank==='captain'&&(flag===old.flag||a.regiment!=null)?a.regiment??(Object.hasOwn(a,'regiment')?null:old.regiment):null;
 if(!warOfficeRanks.includes(rank)||flag!==null&&!wrBanner(s,flag,p.role))return no('Choose a valid rank and a settlement you own.');
 if(flag&&Object.values(s.players).some(other=>other!==q&&warOffice(s,other)?.flag===flag))return no('Remove the existing governor before appointing another.');
 if(regiment!=null){
  const r=wrOwn(s.director?.royalRegiments,regiment);
  if(!r||r.flag!==flag||r.mission)return no('Choose a free commissioned regiment from the assigned settlement.');
  if(Object.values(s.players).some(other=>other!==q&&warPlayerRegiment(s,other)?.id===regiment))return no('This regiment already serves a player captain.');
 }
 (s.social.warOffices??={})[role]={owner:p.role,life:wrLife(q),rank,flag,regiment};
 return {ok:true,message:flag?(q.name??'Your member')+' now governs this settlement.':'Faction rank updated; no settlement is delegated.'};
}
export function revokeWarOffice(s,role){if(s.social?.warOffices)delete s.social.warOffices[role];}
