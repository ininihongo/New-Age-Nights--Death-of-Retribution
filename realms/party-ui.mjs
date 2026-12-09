export const partyPowers={event:'Create campaign events',resources:'Edit resources',ghost:'Enable invisibility',invite:'Create player invitations',kick:'Kick players',ban:'Ban players',vessels:'Create and remove vessels',soulSwap:'Swap souls'};
const eventKinds=['earthquake','raid','war','fair','survey','build'];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const label=v=>v[0].toUpperCase()+v.slice(1);
const action=(name,act,role)=>'<button data-act="'+act+'"'+(role?' data-target-role="'+role+'"':'')+'>'+name+'</button>';
export function readPartyInvite(hash){
 const m=/^#party=(r[0-9a-f]{32})\.([0-9a-f]{32})\.(player|world)$/.exec(hash);
 return m?{room:m[1],token:m[2],kind:m[3]}:null;
}
// Only names and in-realm IDs populate the controls. HTML-escape both.
function soulControls(roster,role,can){
 const formatTime=at=>Number.isFinite(at)&&at>0?new Date(at).toLocaleString(undefined,{year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'}):null;
 const choices=(rows,label,kind)=>'<option value="">'+label+'</option>'+[...rows].sort((a,b)=>String(a.name??a.id).localeCompare(String(b.name??b.id))||(b.savedAt??b.placedAt??0)-(a.savedAt??a.placedAt??0)||a.id.localeCompare(b.id)).map(({id,name,savedAt,placedAt})=>{
  const saved=formatTime(savedAt),placed=formatTime(placedAt);
  const stamp=kind==='remove'?' · '+(placed?'Placed '+placed:'Placement time unavailable')+(saved?' · Saved '+saved:'')+' · '+id:
   kind==='create'?' · '+(saved?'Saved '+saved:'Save time unavailable'):'';
  return '<option value="'+esc(id)+'">'+esc((name??id)+stamp)+'</option>';
 }).join('');
 const form=(kind,rows,label,button)=>rows.length?'<form class="party-soul" data-kind="'+kind+'" data-role="'+role+'"><label>'+label+' <select name="target" required>'+choices(rows,'Choose…',kind)+'</select></label> <button type="submit">'+button+'</button></form>':
  '<p><button type="button" disabled>'+button+'</button> <small class="dim">'+
  (kind==='create'?'No saved characters available.':kind==='remove'?'No empty vessels available.':'No other characters available for a soul swap.')+'</small></p>';
 return '<details class="party-soul-controls"><summary>Soul and vessel controls for this player</summary>'+
  (can('vessels')?form('create',roster.saved??[],'Saved character','Create vessel')+form('remove',roster.empty??[],'Empty vessel','Remove vessel'):'')+
  (can('soulSwap')?form('swap',(roster.bodies??[]).filter(v=>v.id!=='seat:'+role),'Character or empty vessel','Swap souls'):'')+'</details>';
}
export function partyPanel(p,world,role,solo,hasCode=false,selfHosted=false){
 const opts=Object.values(world.director?.towns??{}).filter(x=>x.kind!=='warcamp').slice(-90).map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+'</option>').join('');
 const can=v=>solo||p.host||p.permissions?.includes(v);
 const players=(p.players??[]).filter(x=>x.role!==role);
 const manageSouls=can('vessels')||can('soulSwap');
 let out='';
 if(p.host&&!solo)out=(selfHosted?'<p>Invite players who can reach this PC. Play from the same browser and address each time. A player invite can copy a hero. A world invite can propose a charted map annex. The host approves every annex.</p>':'<p>Only invited, signed-in players can join. A player invite imports a copy of their cloud hero. A world invite can also propose a charted map annex; it never changes the map without your approval.</p>')+
  (p.canInvite?'<div class="join">'+action('Copy player invite','partyLinkPlayer')+action('Copy player + world invite','partyLinkWorld')+action('Revoke invite links','partyRevoke')+(!p.room?action('Link this cloud realm to my account','partyClaim'):'')+'</div><p class="dim">'+(selfHosted?'Use the host’s reachable private-network address for links.':'This Site is private. Each guest must also have access to the Site.')+' <button data-act="resumeCopy">Copy my cloud resume code</button> (keep private).</p><div id="partyLink"></div>':'<p>Sign in to link and invite players.</p>');
 if(!solo&&!p.host&&p.canInvite)out+='<h3>Player invitations</h3><p class="dim">You can invite a player to this realm. World invites stay with the host.</p>'+
  '<div class="join">'+action('Copy player invite','partyLinkPlayer')+'</div><div id="partyLink"></div>';
 for(const a of world.atlas??[])out+='<p class="dim">Annex '+esc(a.id.replace('annex-',''))+' · eastern atlas at '+Math.round((a.l+a.r)/2)+', '+Math.round((a.t+a.b)/2)+'.</p>';
 if(!solo&&p.host&&!p.identified)return out+'<p>Sign in on the hosted Site to use cloud developer controls.</p>';
 if(can('ghost'))out+='<p>'+action(world.players[role]?.ghost?'Disable invisibility':'Enable invisibility','partyGhost')+'</p>';
 if(can('event')&&(solo||p.aiAllowed))out+='<h3>World events</h3><form id="partyEvent"><label>Action <select name="kind">'+eventKinds.map(k=>'<option value="'+k+'">'+label(k)+'</option>').join('')+'</select></label> <label>Settlement <select name="town"><option value="">Here (earthquake only)</option>'+opts+'</select></label> <label>Rival (war) <select name="rival"><option value="">Choose…</option>'+opts+'</select></label><p><button name="send" value="direct">Start direct event</button></p>'+
  '</form>';
 if(can('resources'))out+='<h3>Resources</h3><form id="partyStock"><label>Player <select name="targetRole"><option value="">None</option><option value="'+role+'">My hero</option><option value="2">Host</option>'+
  players.filter(x=>!x.banned&&!x.kicked).map(x=>'<option value="'+x.role+'">'+esc(x.name)+'</option>').join('')+
  '</select></label> <label>Or town <select name="town"><option value="">None</option>'+opts+'</select></label> <label>Item <input name="item" required maxlength="28" placeholder="wood"></label> <label>Change <input name="amount" type="number" min="-999" max="999" required placeholder="+5 / −5"></label> <button>Apply</button></form>';
 if((!solo&&(p.host||can('kick')||can('ban')))||manageSouls){
  out+='<h3>Players</h3>';
  if(p.host||solo)out+='<p class="dim">Choose Move on map by a connected player, then click or tap clear ground. You can zoom or pan to reach a distant spot.</p>';
  if(manageSouls){
   out+='<p class="dim">Vessels are empty bodies. Swapping transfers control of the body and its stats, not the account or its developer permissions.</p>';
   if(!solo)out+='<p>'+action(p.soulRoster?'Refresh soul roster':'Load soul roster','refreshSoulRoster')+'</p>';
  }
  if(!solo&&!players.length)out+='<p>No other players have joined.</p>';
  const ownPlayer=world.players[role];
  const controlsOverlay=manageSouls&&p.soulRoster;
  const rows=manageSouls?[
   {role:2,name:role===2?(ownPlayer?.name??'My hero'):'Host',online:true,hostRow:true},
   ...(!solo&&role!==2?[{role,name:ownPlayer?.name??'My hero',online:true,ownRow:true}]:[]),...players
  ]:players;
  for(const v of rows){
   out+='<div class="row"><span>'+esc(v.name)+' <small>'+esc(v.hostRow?(solo?'Solo':'Host'):v.ownRow?'You':v.banned?'Banned':v.kicked?'Kicked':v.online?'Online':'Offline')+(v.developer?' · Developer':'')+'</small></span>';
   if((p.host||solo)&&v.online&&!v.banned&&!v.kicked)out+=action('Move on map','partyMovePlayer',v.role);
   if(p.host&&(v.banned||v.kicked))out+=action('Restore access','partyRestore',v.role);
   if(!v.hostRow&&!v.ownRow&&!v.banned&&!v.kicked&&(p.host||!v.developer)){
    if(can('kick'))out+=action('Kick','partyKick',v.role);
    if(can('ban'))out+=action('Ban','partyBan',v.role);
   }
   out+='</div>';
   if(controlsOverlay&&!v.banned&&!v.kicked)out+=soulControls(p.soulRoster,v.role,can);
   if(p.host&&!v.hostRow&&!v.ownRow&&!v.banned&&!v.kicked){
    out+='<form class="party-perms" data-role="'+v.role+'">'+Object.entries(partyPowers).map(([per,name])=>'<label><input type="checkbox" name="permissions" value="'+per+'" '+(v.permissions?.includes(per)?'checked':'')+'>'+name+'</label>').join('')+
     '<label><input type="checkbox" name="ai" '+(v.aiAllowed?'checked':'')+'>'+'Allow starting preset events'+'</label> <button>Save powers</button></form>';
    if(v.annex==='pending')out+='<p>World annex awaiting approval. '+action('Approve atlas annex','partyApprove',v.role)+' '+action('Decline','partyDecline',v.role)+'</p>';
   }
  }
 }
 return out||'<p>You are a guest in this world. The host controls access and developer powers.</p>';
}
