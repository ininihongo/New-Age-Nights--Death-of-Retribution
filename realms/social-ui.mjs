import {humanGenderLabel} from './appearance.mjs';
const kinds={party:'Party',faction:'Faction',friend:'Friendship',marriage:'Marriage'};
const valid=role=>Number.isSafeInteger(role)&&role>=2&&role<=10;
const fresh=r=>r&&Array.isArray(r.incoming)&&Array.isArray(r.outgoing)&&Array.isArray(r.friends);
const help={
 party:'Party members may pick up the leader’s belongings. They cannot build in the leader’s territory.',
 faction:'Faction membership starts without access. The faction owner can grant Building, Interaction, Jobs, or Claim separately.',
 friend:'Friends can see each other’s character, online status, reported ping and last known map region in this realm.',
 marriage:'Both players must accept. An eligible adult couple of opposite genders can choose to try for a child at the same bed at night, up to three children together.'
};
const isNpcInvite=o=>o?.npc===true&&typeof o.inviter==='string'&&['party','faction'].includes(o.kind);
const inviteAuthor=(o,name)=>isNpcInvite(o)?o.inviter:name(o.from);
export function inviteHudMarkup(offers,peers,esc,pending=null){
 const validOffers=offers.filter(o=>o&&typeof o.id==='string'&&['party','faction'].includes(o.kind)&&(isNpcInvite(o)||valid(o.from)));
 return validOffers.map(o=>{
  const author=inviteAuthor(o,i=>peers?.[i]?.name??'Player '+i);
  const id=esc(o.id),title=kinds[o.kind]+' invite from '+author;
  const disabled=pending===o.id?' disabled':'';
  return '<div class="social-invite"><strong>'+esc(title)+'</strong>'+
   (o.groupName?'<small>'+esc(o.groupName)+'</small>':'')+
   '<div class="social-invite-actions"><button type="button" class="prim" data-social-reply="'+id+'" data-answer="accept" aria-label="'+esc('Accept '+title)+'"'+disabled+'>Accept</button>'+
   '<button type="button" data-social-reply="'+id+'" aria-label="'+esc('Decline '+title)+'"'+disabled+'>Decline</button></div></div>';
 }).join('');
}
export function socialPane({role,target,view,peers,near,button,esc,memberTabs={}}){
 if(!fresh(view))return '<p>Player relationships are available when connected to an updated multiplayer host.</p>';
 const detail=target!=null;
 const name=i=>peers?.[i]?.name??(i===role?'You':'Player '+i);
 const label=i=>i===role?'You':name(i);
 const incoming=view.incoming.filter(o=>kinds[o.kind]&&(isNpcInvite(o)?!detail:valid(o.from)&&(!detail||o.from===target)));
 const outgoing=view.outgoing.filter(o=>kinds[o.kind]&&valid(o.to)&&(!detail||o.to===target));
 const office=(i,edit)=>{
  if(!view.warMembers||!edit)return view.warOffice?.flag&&i===role?' · Settlement ruler ('+esc(view.warOffice.rank)+')':'';
  const o=view.warMembers[i]??{rank:'member'},label={rank:'Faction rank',flag:'Assigned settlement',regiment:'Assigned regiment'};
  const select=(key,choices)=>'<label>'+label[key]+' <select data-war-office="'+key+'" data-faction-seat="'+i+'">'+
   choices.map(([id,name])=>'<option value="'+esc(id)+'"'+((o[key]??'')===id?' selected':'')+'>'+esc(name)+'</option>').join('')+'</select></label>';
  return '<div class="faction-permissions">'+select('rank',[['member','Member'],['recruit','Recruit'],['captain','Captain']])+
   select('flag',[['','No settlement'],...(view.warSettlements??[]).map(q=>[q.id,q.name])])+
   (o.rank==='captain'&&o.flag?select('regiment',[['','No regiment'],...(view.warRegiments??[]).filter(r=>r.flag===o.flag).map(r=>[r.id,r.name])]):'')+'</div>';
 };
 const describe=i=>esc(name(i))+' · '+(peers?.[i]?.online?'Online':'Offline');
 let out=detail?'<p class="dim">'+describe(target)+'</p>':'<p class="dim">Your friends, invitations and memberships in this realm. Location is shown by map region, not exact coordinates.</p>';
 if(incoming.length)out+='<h3>Incoming offers</h3><ul class="social-list">'+incoming.map(o=>'<li><b>'+kinds[o.kind]+' from '+esc(inviteAuthor(o,name))+'</b><p>'+
  (isNpcInvite(o)?esc(o.groupName)+(o.kind==='party'?'. Join the travelers.':'. Membership does not grant authority over town property.'):help[o.kind])+'</p>'+
  button('Accept',{act:'socialReply',id:o.id,accept:'yes'})+' '+button('Decline',{act:'socialReply',id:o.id})+'</li>').join('')+'</ul>';
 if(outgoing.length)out+='<h3>Awaiting a reply</h3><ul class="social-list">'+outgoing.map(o=>'<li>'+kinds[o.kind]+' offered to '+esc(name(o.to))+'</li>').join('')+'</ul>';
 if(detail){
  out+='<section class="interaction-group" aria-label="Relationships & invitations"><h3>Relationships & invitations</h3><div class="interaction-quick-actions">';
  if(peers?.[target]?.online){
   for(const kind of Object.keys(kinds)){
    const group=view[kind],same=group?.members?.includes(target);
    if(same&&group.owner===role){out+=button('Remove from '+kind,{act:'socialKick',kind,target});continue;}
    if(!near||same||outgoing.some(o=>o.kind===kind))continue;
    if(kind==='friend'&&view.friends.includes(target)||kind==='marriage'&&view.spouse||group?.owner&&group.owner!==role)continue;
    const action={party:'Invite to party',faction:'Invite to faction',friend:'Offer friendship',marriage:'Offer marriage'}[kind];
    out+=button(action,{act:'socialOffer',kind,target});
   }
  }
  if(view.friends.includes(target))out+=button('Remove friend',{act:'socialLeave',kind:'friend',target});
  out+='</div></section>';
  return out+'<details aria-label="Membership permissions"><summary>Membership permissions</summary><p class="dim">'+help.party+'</p><p class="dim">'+help.faction+'</p></details>';
 }
 out+='<h3>Friends</h3>';
 if(!view.friends.length)out+='<p>No friends yet. Stand next to another player and press E or choose Interact to offer friendship.</p>';
 else out+='<ul class="social-list">'+view.friends.filter(valid).map(i=>{
  const p=peers?.[i],who=p?.online?'Online':'Offline';
  const region=Array.isArray(p?.region)&&p.region.length===2&&p.region.every(Number.isSafeInteger)?' · Region '+p.region.join(' / '):' · Region unknown';
  const ping=p?.online&&Number.isFinite(p?.ping)?' · '+p.ping+' ms':'';
  const hero=[humanGenderLabel(p?.gender),Number.isSafeInteger(p?.level)?'Lvl '+p.level:null].filter(Boolean).join(' · ');
  return '<li><b>'+esc(name(i))+'</b><p>'+esc(who+ping+region+(hero?' · '+hero:''))+'</p>'+button('Remove friend',{act:'socialLeave',kind:'friend',target:i})+'</li>';
 }).join('')+'</ul>';
 for(const kind of ['party','faction']){
  const g=view[kind];
  if(!g)continue;
  const perms={build:['Building','Place, build, upgrade, demolish and cancel construction.'],interact:['Interaction','Use private building services, deposit and withdraw stock, and pick up loose belongings.'],jobs:['Jobs','Assign or change your settlement’s resident jobs.'],claim:['Claim','Claim a vacant home or an unclaimed business in this faction and manage that business’s staff.']};
  if(g.npc){
   out+='<h3>'+kinds[kind]+': '+esc(g.name??'Settlement')+'</h3><p>Led by '+esc(g.leaderName)+'</p>'+
    (g.settlement?'<ul class="social-list">'+g.members.filter(valid).map(i=>'<li>'+esc(i===role?'You':label(i))+' · '+(i===role||peers?.[i]?.online?'Online':'Offline')+'</li>').join('')+'</ul>'+
     (kind==='party'?'<p class="dim">Share pings with other members of this settlement party.</p>':
      '<p class="dim">You can take unreserved communal supplies in your settlement. Private property and deliveries stay protected.</p>'):'')+
    button('Leave '+kind,{act:'socialLeave',kind});
   continue;
  }
  if(g.nomad){
   out+='<h3>'+kinds[kind]+' · '+esc(g.name)+'</h3><p>Led by '+esc(g.leaderName)+'</p>'+
    '<ul class="social-list">'+g.members.filter(valid).map(i=>'<li>'+esc(label(i))+' · '+(i===role||peers?.[i]?.online?'Online':'Offline')+'</li>').join('')+
    (g.npcMembers??[]).map(n=>'<li>'+esc(n.name)+' · Companion</li>').join('')+
    '</ul><p class="dim">Speak to the captain or king to leave the nomad tribe.</p>';
   continue;
  }
  out+='<h3>'+kinds[kind]+'</h3><p>Led by '+esc(label(g.owner))+'</p>'+
   (kind==='faction'?'<p class="dim">'+help.faction+'</p>':'')+
   '<ul class="social-list">'+(kind==='faction'&&g.roster?
    [{id:g.owner},...g.roster]: (g.members??[]).filter(valid).map(id=>({id}))).map(({id:i,tab=i,name:bodyName})=>{
    const displayed=i===role?'You':bodyName??label(i);
    const presence=i===role||peers?.[i]?.online?'Online':'Offline';
    const edit=g.owner===role&&i!==role;
    const remove=edit?button('Remove',{act:'socialKick',kind,target:i}):'';
    if(kind!=='faction'||!edit){
     const yours=kind==='faction'&&i===role&&g.owner!==role?(g.permissions?.[i]??[]).filter(k=>Object.hasOwn(perms,k)).map(k=>perms[k][0]):null;
     return '<li>'+esc(displayed)+' · '+presence+(yours?' · '+(yours.join(', ')||'No permissions'):'')+office(i,false)+' '+remove+'</li>';
    }
    const ids=g.permissions?.[i]??[];
    return '<li><details data-faction-member="'+esc(tab)+'"'+(memberTabs[tab]?' open':'')+'><summary>'+esc(displayed)+' · '+presence+
     ' · '+ids.length+' / '+Object.keys(perms).length+' permissions</summary><div class="faction-permissions">'+
     Object.entries(perms).map(([key,[caption,detail]])=>'<label><input type="checkbox" data-faction-seat="'+i+'" data-faction-permission="'+key+'"'+(ids.includes(key)?' checked':'')+'><span><b>'+caption+'</b><small>'+detail+'</small></span></label>').join('')+
     '</div>'+(valid(i)?office(i,true):'')+remove+'</details></li>';
   }).join('')+'</ul>'+(g.owner!==role?button('Leave '+kind,{act:'socialLeave',kind}):'');
 }
 if(valid(view.spouse))out+='<h3>Spouse</h3><p>'+esc(name(view.spouse))+'</p><p class="dim">'+help.marriage+'</p>';
 return out;
}
