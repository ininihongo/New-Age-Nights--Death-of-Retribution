// Outdoor scavenging shares the normal drop, inventory, route and weapon systems.
const CELLS=5, indexes=new WeakMap(), CAUTION=1.08, SIGHT=6.5;
const key=(x,y)=>Math.floor(x/CELLS)+','+Math.floor(y/CELLS);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hp=a=>a&&!a.dead&&!a.offline&&!a.ghost&&a.hp>0;
const record=(a,id)=>Object.hasOwn(a??{},id)?a[id]:null;
const outside=a=>!a.inside&&!a.houseHeight&&!a.fortWall&&!Number.isFinite(a.excavationZ);
const greedy=n=>n==='Goblin';
const looksValuable=new Set(['gold','crystal','gem','gemstone','jewelry','jewellery','ring','amber','jewel','polishedGem','quartz','glass','silverCoin']);
function shiny(item){
 return looksValuable.has(item)||/(?:gem|ruby|emerald|sapphire|diamond|jewel|brooch|pendant|crystal|amethyst)/i.test(item);
}

// The original ground record becomes the drop. There is no second copy of
// the gear, provenance, hide or feathers, and a carried body cannot enter here.
export function leavePredatorRemains(s,d,api){
 if(!d?.corpse?.wild||d.corpse.meat>0||s.drops[d.id]!==d)return false;
 if(api.contents(d)){
  delete d.corpse;
  d.carcassRemains=true;
 }else delete s.drops[d.id];
 return true;
}
function nearby(s,n){
 // Scan the drop bank once per short world interval only, rather than
 // once per scout or rendered movement step. New drops enter shortly.
 const tick=Math.floor(s.time*5),store=s.drops;let row=indexes.get(s);
 if(row?.tick!==tick||row.store!==store){
  const cells=new Map();
  for(const d of Object.values(store??{})){
   if(!d||!Number.isFinite(d.x+d.y)||!outside(d)||d.reserved||d.nomadJourney||d.carryPack||d.iceBlock)continue;
   const p=key(d.x,d.y),list=cells.get(p);
   if(list)list.push(d);else cells.set(p,[d]);
  }
  indexes.set(s,row={tick,store,cells});
 }
 const result=[];
 for(let j=Math.floor((n.y-SIGHT)/CELLS);j<=Math.floor((n.y+SIGHT)/CELLS);j++)
  for(let i=Math.floor((n.x-SIGHT)/CELLS);i<=Math.floor((n.x+SIGHT)/CELLS);i++)
   for(const d of row.cells.get(i+','+j)??[])if(gap(n,d)<=SIGHT)result.push(d);
 return result;
}
function canSee(s,n,d,api){
 const dd=gap(n,d),f=api.aim(n);
 return dd<=SIGHT&&(dd<1.22||((d.x-n.x)*f.x+(d.y-n.y)*f.y)/dd>=-.23)&&api.line(s,n,d);
}
function access(s,n,d,api){
 return d&&d===record(s.drops,d.id)&&outside(d)&&!d.reserved&&!d.nomadJourney&&!d.carryPack&&!d.iceBlock&&!d.bodyBench&&
  !d.ownerPerson&&d.ownerRole==null&&api.ground(d)&&(!d.flag||d.unclaimed===true||d.flag===n.flag)&&
  (!d.scavengeDiscard||d.scavengeDiscard.until<=s.time||d.scavengeDiscard.owner!==n.id);
}
function describe(s,n,d,api,wanted=null){
 const g=greedy(api.kin(n));
 const rows=[];
 const rate=(item,q,gear=null,meat=false)=>{
  if(!api.item(item)||!(q>0))return;
  const improved=api.upgrade(n,item,gear,d.qualities?.[item]);
  if(improved!==null&&!(improved>0))return;
  let appeal=item==='gold'?(g?145:90):
   improved>0?58+Math.min(50,improved*3):
   shiny(item)?(g?96:59):
   item==='water'?42+Math.max(0,80-(n.water??100)):
   api.food(item)?38+Math.max(0,76-(n.food??100)):
   d.corpse&&g?0:15;
  if(g&&d.corpse&&['arrows','bolts'].includes(item)&&api.ammo(n)===item)appeal=77;
  if(!appeal)return;
  const room=api.room(s,n,item);
  if(!(room>0)&&!(improved>0))return;
  // Take an actual measured handful; the next decision can fetch the
  // rest or return to the route. Never create virtual rations or money.
  const amount=Math.min(q,Math.max(improved>0?1:0,room),gear||meat||improved>0?1:item==='gold'?(g?8:3):g?3:2);
  if(amount>0)rows.push({item,appeal:appeal+(item===wanted?250:0),amount,gear,meat,improved,fromBody:!!d.corpse||!!d.carcassRemains});
 };
 for(const [item,q] of Object.entries(d.pack??{}))rate(item,q);
 const m=d.modularDrop;
 if(m?.type==='gear'&&m.n===1&&m.value?.id===m.key)rate(m.value.kind,1,m.value);
 if(d.corpse)for(const g of Object.values(d.gearItems??{}))if(g.durability>0&&!d.corpseStorage?.['gear:'+g.id])rate(g.kind,1,g);
 if((d.corpse?.meat??0)>0)rate('meat',d.corpse.meat,null,true);
 return rows.sort((a,b)=>b.appeal-a.appeal||Number(!!b.gear)-Number(!!a.gear)||a.item.localeCompare(b.item))[0];
}
function group(s,n,api){
 if(!hp(n)||!greedy(api.kin(n)))return null;
 const b=record(s.hostileBands,n.bandId),c=record(s.director?.towns,n.camp);
 // The live members AND actual group kind must agree. An Orc joining
 // from another roster or a mixed band splitting cannot permit a duel.
 const t=n.camp?c:b,ids=n.camp?t?.roster:t?.members;
 if(!Array.isArray(ids)||!ids.includes(n.id)||t.mixed||
    (n.camp?t.warKind!=='Goblin':t.kind!=='goblin'||t.mergedInto||t.settled||t.clash))return null;
 const valid=a=>n.camp?a.camp===n.camp:a.bandId===n.bandId&&!a.camp;
 const roster=[...new Set(ids)].map(id=>record(s.foes,id)).filter(a=>hp(a)&&valid(a));
 if(roster.length<2||roster.some(a=>!greedy(api.kin(a))))return null;
 return {id:n.camp??n.bandId,roster,kind:n.camp?'camp':'band'};
}
function partner(s,n,api){
 const f=n.spoilsFight;if(!f||f.until<=s.time)return null;
 const other=record(s.foes,f.other),party=group(s,n,api);
 return party?.id===f.group&&party.kind===f.kind&&party.roster.includes(other)&&
  outside(n)&&outside(other)&&!n.orcChallenge&&!other.orcChallenge&&!n.event&&!other.event&&
  other.spoilsFight?.other===n.id&&other.spoilsFight?.until===f.until&&gap(n,other)<=10?other:null;
}
export function leaveSpoilsFight(s,n){
 const f=n.spoilsFight;if(!f)return;
 const peer=record(s.foes,f.other);
 delete n.spoilsFight;n.spoilsNext=s.time+8;
 if(peer?.spoilsFight?.other===n.id){delete peer.spoilsFight;peer.spoilsNext=s.time+8;}
}
function challenge(s,n,d,row,api){
 if(!row.fromBody||row.appeal<83||!greedy(api.kin(n))||(n.spoilsNext??0)>s.time||n.spoilsFight)return;
 const party=group(s,n,api);if(!party)return;
 const other=party.roster.filter(o=>o!==n&&outside(o)&&!o.spoilsFight&&!o.event&&!o.orcChallenge&&
   !(o.spoilsNext>s.time)&&canSee(s,o,d,api)&&api.safe(s,o)&&
   (row.item==='gold'||shiny(row.item)||api.upgrade(o,row.item,row.gear,d.qualities?.[row.item])>4||
    ((api.food(row.item)?o.food:row.item==='water'?o.water:100)??100)<30))
  .sort((a,b)=>gap(a,n)-gap(b,n)||a.id.localeCompare(b.id))[0];
 if(!other)return;
 const f={group:party.id,kind:party.kind,item:row.item,until:s.time+28};
 n.spoilsFight={...f,other:other.id};
 other.spoilsFight={...f,other:n.id};
 delete other.scavengeTarget;delete n.scavengeTarget;
 api.story(s,'goblin.spoils_contested',{taker:n.id,challenger:other.id,item:row.item});
}
export function scavengeStrikeTarget(s,n,id,api){
 const other=partner(s,n,api);
 return other?.id===id?other:null;
}
export function awardSpoils(s,n,loser,api){
 const f=n.spoilsFight;
 if(f?.other!==loser.id)return;
 const d=record(s.drops,loser.corpseId);
 leaveSpoilsFight(s,n);
 if(d&&d.corpse&&hp(n)){
  n.scavengeTarget={id:d.id,until:s.time+4,won:true,item:f.item};
  n.scavengeNext=s.time;
  api.story(s,'goblin.spoils_won',{winner:n.id,loser:loser.id,item:f.item});
  if(api.has(n,f.item)){
   delete n.spoilsNext;
   challenge(s,n,d,{item:f.item,appeal:100,fromBody:true},api);
  }
 }
}
export function hostileScavengeStep(s,n,dt,api){
 const kin=api.kin(n),g=greedy(kin);
 if(!kin||!outside(n)||!api.safe(s,n)){
  if(n.spoilsFight)leaveSpoilsFight(s,n);
  delete n.scavengeTarget;
  return false;
 }
 if(n.spoilsFight){
  const other=partner(s,n,api);
  if(!other){leaveSpoilsFight(s,n);return false;}
  if(!api.line(s,n,other)){leaveSpoilsFight(s,n);return false;}
  const reach=api.melee(n).range;
  if(gap(n,other)>reach*.85){api.walk(s,n,other,dt,3.45);return true;}
  if((n.nextHit??0)<=s.time)api.attack(s,n,other);
  return true;
 }
 let track=n.scavengeTarget,d=track?.until>s.time?record(s.drops,track.id):null;
 let row=access(s,n,d,api)&&gap(n,d)<=SIGHT&&api.line(s,n,d)?describe(s,n,d,api,track?.item):null;
 if(!row){delete n.scavengeTarget;d=null;track=null;}
 if(!d){
  if((n.scavengeNext??0)>s.time)return false;
  n.scavengeNext=s.time+.62+api.stagger(s,n)*.95;
  const candidates=nearby(s,n).filter(d=>access(s,n,d,api)&&gap(n,d)<=((g&&d.corpse)?SIGHT:g?3.2:2.45))
   .sort((a,b)=>gap(n,a)-gap(n,b)||a.id.localeCompare(b.id)).slice(0,14);
  let worth=0;
  for(const pick of candidates){
   const q=describe(s,n,pick,api);
   if(!q||q.appeal-gap(n,pick)*5<=worth||!canSee(s,n,pick,api))continue;
   worth=q.appeal-gap(n,pick)*5;row=q;d=pick;
  }
  if(!d)return false;
  track=n.scavengeTarget={id:d.id,until:s.time+3.7,limit:s.time+(g&&row.fromBody?14:8)};
 }
 if((n.scavengeNext??0)>s.time&&gap(n,d)<=CAUTION)return true;
 if(gap(n,d)>CAUTION){api.walk(s,n,d,dt,g?3.95:2.75);return true;}
 delete n.scavengeTarget;
 n.scavengeNext=s.time+(g ? .82 : 1.24);
 const count=api.take(s,n,d,row);if(!count)return false;
 api.pose(s,n,d,row.item);
 api.story(s,'hostile.scavenged',{member:n.id,item:row.item,amount:count,from:d.id});
 // Victory itself is visible to any other interested nearby goblin.
 // Only the two combatants are tired of contesting for a short time.
 if(track.won)delete n.spoilsNext;
 challenge(s,n,d,row,api);
 if(!n.spoilsFight&&access(s,n,d,api)&&describe(s,n,d,api)&&(track.limit??track.until)>s.time+1.3)
  n.scavengeTarget={...track,until:Math.min(track.limit??track.until,s.time+3.7)};
 return true;
}
