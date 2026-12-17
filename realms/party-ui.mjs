export const partyPowers={event:'Create campaign events',resources:'Edit resources',ghost:'Enable invisibility',invite:'Create player invitations',kick:'Kick players',ban:'Ban players',vessels:'Create and remove vessels',soulSwap:'Swap souls',gameplay:'Test with their own character'};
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
export function partyPanel(p,world,role,solo,hasCode=false,selfHosted=false,gameplayEnabled=false){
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
 if(gameplayEnabled)out+='<h3>Gameplay testing</h3><p>'+action('Open gameplay editor','openGameplay')+'</p>';
 if(solo||p.host)out+='<h3>Free Play</h3><p>Realm-wide: valid construction finishes immediately, and crafting needs no ingredients. Permissions and placement limits still apply.</p><p><button type="button" data-act="partyFreePlay" aria-pressed="'+(world.freePlay===true)+'" id="freePlayToggle">'+(world.freePlay===true?'Disable Free Play':'Enable Free Play')+'</button></p>';
 else if(world.freePlay===true)out+='<p>Free Play is enabled in this realm.</p>';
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


const devVitals=[['hp','Health'],['sp','Stamina'],['mp','Mana'],['food','Food'],['water','Water']];
const devCaps=[['maxHp','Max health'],['maxSp','Max stamina'],['maxMp','Max mana'],['maxFood','Max food'],['maxWater','Max water']];
const devGrowth=[['level','Level'],['xp','Experience'],['skillPoints','Unspent skill points']];
const devStats={strength:'Strength',perception:'Perception',endurance:'Endurance',charisma:'Charisma',intelligence:'Intelligence',agility:'Agility',luck:'Luck'};
const devWorldNumbers=[['year','Year'],['month','Month'],['day','Day of month'],['rate','Clock rate (×)'],['weatherIntensity','Weather intensity'],['rainfall','Rainfall amount']];
function devNumeric(key,label,value,limit){
 if(!Number.isFinite(value))return '';
 return '<label class="rule-field"><span>'+esc(label)+'</span><input type="number" inputmode="'+(limit?.step===1?'numeric':'decimal')+'" name="'+esc(key)+'" value="'+value+'" data-value="'+value+'" aria-label="'+esc(label)+'" step="'+(limit?.step??'any')+'"'+
  (Number.isFinite(limit?.min)?' min="'+limit.min+'"':'')+(Number.isFinite(limit?.max)?' max="'+limit.max+'"':'')+'></label>';
}
const devEnum=(key,label,value,rows)=>rows?.length?'<label class="rule-field"><span>'+esc(label)+'</span><select name="'+esc(key)+'" data-value="'+esc(value??'')+'" aria-label="'+esc(label)+'">'+rows.map(v=>{
 const id=typeof v==='string'?v:v.id,label=typeof v==='string'?v:v.label??id;
 return '<option value="'+esc(id)+'"'+(value===id?' selected':'')+'>'+esc(label)+'</option>';
}).join('')+'</select></label>':'';
const devToggle=(key,label,value)=>typeof value!=='boolean'?'':'<label class="rule-field"><span>'+esc(label)+'</span><input type="checkbox" name="'+esc(key)+'" data-value="'+value+'"'+(value?' checked':'')+'></label>';
export function developerGameplayPanel(view,role,others=[],busy=false){
 const selector='<label>Player <select id="gameplayCharacter" aria-label="Player to edit">'+[{role,name:'My character'},...others]
  .map(p=>'<option value="'+p.role+'"'+((view?.targetRole??role)===p.role?' selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>';
 const c=view?.character,w=view?.world,lock=busy?' disabled':'';
 const list=(rows,source)=>rows.map(([key,label])=>devNumeric(key,label,source[key],source.limits?.[key])).join('');
 const submit=text=>'<button type="submit">'+text+'</button>';
 const form=(scope,text)=>'<form id="gameplay'+scope+'" autocomplete="off"><fieldset'+lock+'>'+text+'</fieldset></form>';
 const quick='<div class="commands"><button type="button" data-act="refreshGameplay">Refresh values</button></div>';
 let html='<p>Only edited fields are applied. These changes affect the current saved realm.</p>'+selector;
 if(c){
  html+=form('Vitals','<h3>Vitals</h3>'+list(devVitals,c)+
   '<details><summary>Maximum vitals</summary>'+list(devCaps,c)+'</details>'+submit('Apply vitals')+
   ' <button type="button" data-act="devRefill">Refill all vitals</button> <button type="button" data-act="devClearRecovery" title="Weapon, basic magic, gathering and terrain work recovery">Clear basic recovery</button>');
  html+=form('Growth','<h3>Progression and S.P.E.C.I.A.L.</h3><p class="dim">Lowering a stat removes perks and hotbar skills it no longer supports. Points are not refunded.</p>'+list(devGrowth,c)+Object.entries(c.special??{}).filter(([key])=>Object.hasOwn(devStats,key)).map(([key,value])=>devNumeric('special.'+key,devStats[key],value,c.limits?.special)).join('')+submit('Apply progression'));
  const toggles=devToggle('invulnerable','Invulnerability',c.invulnerable)+devToggle('unlimitedStamina','Unlimited stamina',c.unlimitedStamina)+devToggle('unlimitedMana','Unlimited mana',c.unlimitedMana);
  if(toggles)html+=form('Perks','<h3>Testing switches</h3>'+toggles+submit('Apply switches'));
 }else html+='<p class="dim">'+(busy?'Loading character values…':'A living character is needed to edit these values.')+'</p>';
 if(w){
  const season=devEnum('season','Season',w.season,w.seasons??['Spring','Summer','Fall','Winter']),weather=devEnum('weather','Weather override',w.weather,w.weathers??w.weatherChoices);
  const minutes=Math.round(w.hour*60),hh=String(Math.floor(minutes/60)).padStart(2,'0'),mm=String(minutes%60).padStart(2,'0'),clock=hh+':'+mm;
  html+=form('World','<h3>World clock and weather</h3><p class="dim">Current weather: '+esc(w.weather)+' • 1× is the default clock rate.</p>'+list(devWorldNumbers,w)+
   '<label class="rule-field"><span>Time of day</span><input type="time" name="hour" aria-label="Time of day" data-value="'+clock+'" value="'+clock+'"></label>'+season+weather+submit('Apply world changes')+
   ' <button type="button" data-act="devSetHour" data-hour="8">Set 8 AM</button> <button type="button" data-act="devSetHour" data-hour="22">Set 10 PM</button>');
 }
 return html+quick;
}
