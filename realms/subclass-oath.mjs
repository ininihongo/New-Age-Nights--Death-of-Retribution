// A truth spell verifies deliberately submitted, in-world factual claims,
// not arbitrary chat text or private thoughts. Oath claims and truces
// are gameplay actions; ownership/faction/party are never changed.
const key=(p,id)=>p.id+'|'+id;
const ref=(p,api)=>({id:p.id,life:api.life(p)});
const match=(p,r,api)=>!!p&&p.id===r?.id&&api.life(p)===r.life;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const live=(p,api)=>!!p&&api.alive(p)&&!p.offline&&!p.ghost&&!p.rescue;
const valid=(s,z,api)=>z.until>s.time&&match(api.actor(s,z.owner.id),z.owner,api)&&live(api.actor(s,z.owner.id),api);
const inside=(s,z,n,api)=>live(n,api)&&api.same(s,n,z)&&gap(n,z)<=3.05&&!api.cover(s,n,z);
export function beginOath(s,p,id,ops,api){
 const modes=[...new Set(ops.map(o=>o.mode))],until=s.time+30*api.rate;
 (s.subclassOaths??={})[key(p,id)]={id:key(p,id),owner:ref(p,api),x:p.x,y:p.y,inside:p.inside??null,houseHeight:api.floor(p),modes,until,receipts:[],seen:{}};
 s.subclassOathUntil=Math.max(s.subclassOathUntil??0,until);return true;
}
const CLAIMS={armed:'I am armed',hostile:'I am hostile to you',member:'I am in your party'};
function actual(s,z,n,owner,claim,api){
 if(claim==='armed')return api.armed(n);
 if(claim==='hostile')return api.enemy(s,n,owner);
 if(claim==='member')return n===owner||api.party(s,n,owner);
 return null;
}
function claimResult(s,z,n,owner,claim,value,api){
 const truth=actual(s,z,n,owner,claim,api);
 if(typeof value!=='boolean'||truth===null)return {ok:false,message:'Choose a verifiable statement.'};
 const lie=value!==truth,k=n.id+'|'+claim;
 // Repeating the very same claim cannot extract infinite damage.
 if(lie&&z.modes.includes('burn')&&api.enemy(s,owner,n)&&!z.seen[k]){
  if(Object.keys(z.seen).length<128){z.seen[k]=true;api.burn(s,owner,n);}
 }
 if(lie&&z.modes.includes('ambush')&&api.enemy(s,owner,n))api.ambush(s,owner,n);
 const blocked=lie&&z.modes.includes('truth'),insight=z.modes.includes('truth')||z.modes.includes('insight')||z.modes.includes('burn');
 const receipt={who:n.name??n.creature??'Companion',claim:CLAIMS[claim],value,blocked,...(insight?{truthful:!lie}:null),at:s.time};
 z.receipts.push(receipt);if(z.receipts.length>8)z.receipts.shift();
 // Only the caster and claimant receive the factual result.
 n.subclassOathReply={owner:ref(owner,api),zone:z.id,until:s.time+6*api.rate,receipt};
 return {ok:true,message:blocked?'The oath prevents the false claim.':insight?(lie?'The statement was false.':'The statement was true.'):'Statement made.'};
}
export function oathAction(s,p,a,api){
 if(typeof a.zone!=='string')return {ok:false,message:'Choose an active oath.'};
 const z=Object.hasOwn(s.subclassOaths??{},a.zone)?s.subclassOaths[a.zone]:null,owner=z&&api.actor(s,z.owner.id);
 if(!z||!valid(s,z,api)||!inside(s,z,p,api))return {ok:false,message:'The oath is out of reach or expired.'};
 if(a.command==='oathClaim'){
  if(p===owner)return {ok:false,message:'Let another character answer your oath.'};
  if(typeof a.claim!=='string'||!Object.hasOwn(CLAIMS,a.claim))return {ok:false,message:'Choose a factual claim.'};
  return claimResult(s,z,p,owner,a.claim,a.value,api);
 }
 if(a.command==='oathAsk'){
  if(p!==owner||typeof a.id!=='string'||typeof a.claim!=='string'||!Object.hasOwn(CLAIMS,a.claim))return {ok:false,message:'Only the officiant may question a nearby NPC.'};
  const n=api.actor(s,a.id);if(!n||n.role||n===p||!inside(s,z,n,api)||!api.visible(s,p,n))return {ok:false,message:'Ask a visible nearby NPC; players answer for themselves.'};
  const truth=actual(s,z,n,owner,a.claim,api);
  // A hostile intentionally trying to conceal its relation claims peace
  // when asked. Other factual replies are derived from the actual actor.
  const value=a.claim==='hostile'&&truth&&api.enemy(s,n,owner)?false:truth;
  return claimResult(s,z,n,owner,a.claim,value,api);
 }
 if(a.command==='oathIntimidate'){
  if(p!==owner||typeof a.id!=='string')return {ok:false,message:'Only the officiant may make an intimidation check.'};const n=api.actor(s,a.id);if(!n||n.role||n===p||!inside(s,z,n,api)||!api.visible(s,p,n)||!api.enemy(s,p,n)||z.seen['intimidate|'+n.id]||Object.keys(z.seen).length>=128)return {ok:false,message:'Choose an eligible hostile NPC not yet intimidated in this conversation.'};const result=api.intimidate(s,p,n,z.modes.includes('intimidate')?2:0,z.modes.includes('bonusIntimidate'));if(result.ok)z.seen['intimidate|'+n.id]=true;return result;
 }
 if(a.command==='oathPactEnd'){if(p!==owner||typeof a.id!=='string')return {ok:false,message:'Only the officiant may withdraw.'};const n=api.actor(s,a.id);return n&&api.pact(s,owner,n,z.until,false)?{ok:true,message:'The voluntary pact ended.'}:{ok:false,message:'No such active pact.'};}
 if(a.command==='oathPact'){
  if(!z.modes.includes('pact')||p===owner||typeof a.enabled!=='boolean')return {ok:false,message:'This is not an offered voluntary pact.'};
  return api.pact(s,owner,p,z.until,a.enabled===true)?{ok:true,message:a.enabled?'You and the officiant are bound to a temporary ceasefire.':'You withdrew from the pact.'}:{ok:false,message:'No valid pact could be changed.'};
 }
 return {ok:false,message:'Unknown oath action.'};
}
export function oathView(s,p,api){
 if(!(s.subclassOathUntil>s.time))return [];
 const rows=[];
 for(const z of Object.values(s.subclassOaths??{})){
  if(!valid(s,z,api)||!inside(s,z,p,api))continue;const owner=api.actor(s,z.owner.id),own=owner===p,reply=p.subclassOathReply;
  const nearby=own?api.near(s,z.x,z.y,3).filter(n=>n!==p&&!n.role&&inside(s,z,n,api)&&api.visible(s,p,n)).slice(0,6).map(n=>({id:n.id,name:n.name??n.creature??'Citizen'})):[]; // replaced below
  rows.push({id:z.id,name:owner.name??'Oath caster',own,truth:z.modes.includes('truth'),intimidate:z.modes.includes('intimidate'),bonusIntimidate:z.modes.includes('bonusIntimidate'),partners:own?api.pactMembers(s,p):[],burn:z.modes.includes('burn'),pact:z.modes.includes('pact'),accepted:api.pactActive(s,owner,p),until:z.until,nearby,
   claims:Object.entries(CLAIMS).map(([id,label])=>({id,label})),receipt:own?z.receipts.at(-1):reply?.until>s.time&&reply.zone===z.id?reply.receipt:null});
 }
 return rows.slice(0,6);
}
export function oathFieldView(s,p,api){
 if(!(s.subclassOathUntil>s.time))return [];
 return Object.values(s.subclassOaths??{}).filter(z=>valid(s,z,api)&&api.same(s,z,p)&&gap(p,z)<=26&&api.visible(s,p,z)).map(z=>({x:z.x,y:z.y,inside:z.inside,houseHeight:z.houseHeight,mode:'elementalWard',all:true,angle:0,radius:3,name:'Oath circle',color:'#d7b46e',tier:1,opacity:.45}));
}
export function pruneOaths(s,api){if(s.subclassOaths)for(const [id,z] of Object.entries(s.subclassOaths))if(!valid(s,z,api))delete s.subclassOaths[id];}
