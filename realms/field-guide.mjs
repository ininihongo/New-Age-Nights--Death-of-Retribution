import {woodlandResourceAt} from './world.mjs';
import {LIVESTOCK,livestockFavorite,livestockSymptoms,heldAnimalItem} from './husbandry.mjs';
import {civicRankLevel,isCivicCaptain} from './civic-ranks.mjs';
import {hostileLevel,hostileVeteran,hostileEvolutionForm,orcChieftainClass} from './wildlife.mjs';
import {BUILD,STATS,WEAPONS,display} from './rules.mjs';
import {INDUSTRY_RECIPES,industryBatchSeconds,LOCKPICK_SKILL_TEXT} from './industry.mjs';
import {GEAR_PARTS,GEAR_RUNES} from './gear.mjs';
import {REALM_BIOMES,REALM_FLORA,REALM_OPTIONS,realmOption,realmBiomeAt,groundHeight,waterAt,waterHarvestInfo,nodeAt,roadAt,roadTier,terrain,distance,cellKey,realmClimate,realmCalendarTime} from './world.mjs';
import {realmGender,residentFavor,workSite,roomAt,houseSpec,canTakeDrop,canUseBed,realmVitalCaps,REALM_PLAY_RATE} from './sim.mjs';
import {describeRealmBuilding} from './field-buildings.mjs';
import {buildingHealthLimit} from './building-levels.mjs';
import {describeRealmItem,describeRealmAbility} from './field-items.mjs';
import {availableSkills,skillHotbars,hotbarWeapon} from './reinforced-skills.mjs';
import {specialNode,specialDescription,specialBuff} from './special-tree.mjs';
import {SUBCLASS_ABILITIES} from './subclass-catalog.mjs';
import {subclassCastPlan} from './subclass-runtime.mjs';
import {clearElementText} from './procedural-special.mjs';
import {realmWeaponHotbarInfo,realmProceduralSkillStatus} from './sim.mjs';
import {terrainHex} from './hex-grid.mjs';
import {fineWaterCell,FINE_WATER_BUCKET} from './fine-water.mjs';
import {soilMoisture,soilWaterlogged} from './soil-moisture.mjs';

const number=(x,d=1)=>Number.isFinite(x)?Math.round(x*10**d)/10**d:null;
const quantities=pack=>Object.entries(pack??{}).filter(([,n])=>Number.isFinite(n)&&n>0).map(([k,n])=>n+' '+display(k)).join(' · ');
const range=(v,max)=>v!=null?v+(max!=null?' / '+max:''):null;
const caption=(title,description,stats=[])=>title?{title,description,stats:stats.filter(([,v])=>v!=null&&v!=='')}:null;
const own=(o,k)=>o&&Object.hasOwn(o,k)?o[k]:null;
const withRows=(card,...rows)=>card?{...card,stats:[...(card.stats??[]),...rows.filter(([,v])=>v!==null&&v!==undefined&&v!=='')]}:null;
const notes={
 hp:['Health','Reaching zero ends this character’s life. Food, rest, and healing can help you recover.'],
 mana:['Mana','Casting uses mana. It gradually regenerates when spent.'],
 stamina:['Stamina','Sprint, block, and swing with stamina. Walking recovers it; standing still recovers it faster.'],
 water:['Water','Drink to stay hydrated. Running out can damage your health.'],
 xp:['Experience','Earn experience through play. Every 50 XP advances your level.']
};
const buttonHelp={
 live:'Create a realm on this host for multiplayer.',solo:'Start a new single-player world in this browser.',resume:'Continue the most recent realm saved in this browser.',
 interact:'Talk to someone, use a nearby door, or use the selected object.',block:'Block cancels your attack before it connects. Hold with a melee weapon or empty hands to guard; guarding uses stamina.',attack:'Attack in the direction you face with your equipped weapon.',
 touchSprint:'Toggle automatic sprinting. It starts again at 25 stamina and stops at zero.',fullscreen:'Switch between full-screen and windowed play.',
 openMenu:'Open inventory, building, quests, and game settings.',menuClose:'Close the field menu.',menuBack:'Go back to the previous page.',close:'Close this window.',
 pack:'Inspect and use your supplies, equipment, crafting components, and runes.',spellbook:'Review learned spells and ready a spell for your primary attack.',
 special:'Spend points on attributes. Every 5 ranks earns a sub-point for that letter.',quests:'Review active quests and travel leads.',
 build:'Choose a structure or begin a building project.',ledger:'Review settlement buildings, projects, and known expeditions.',chronicle:'Review recent news and events in this realm.',
 talk:'Open the talk box. Sent messages appear above your character.',room:'Open realm, session, multiplayer, and save options.',options:'Change game rules, display, sound, and connection settings.',help:'Browse what you can do, with tips for PC and touch controls.',
 interior:'See the controls and services for the room you are in.',
 undoFlag:'Remove the last point from your planned market boundary.',cancelAction:'Cancel the current action or wake from rest.',touchInspect:'Inspect the next tile you tap without using it.'
};
const actionHelp={
 placement:'Choose where to stake out this structure.',upgrade:'Improve an existing structure in place.',road:'Choose the route for a road or bridge.',wall:'Place a modular wall section.',
 gearEquip:'Equip this gear.',gearRepair:'Restore this gear’s durability at the forge.',gearSalvage:'Break this gear down at the forge.',
 deploy:'Place the mini-ballista on suitable ground.',readySpell:'Use this spell for your primary attack.',learnSpell:'Learn the spell written on this scroll.',
 deposit:'Move goods into this building’s storage.',withdraw:'Take goods out of this building’s storage.',party:'Invite this resident or release your companion.',
 goto:'Set a walking destination to this spot.',residentGift:'Give this resident one item to earn favor.',
 forge:'Order equipment at the forge.',gearPart:'Make one component at the forge.',gearRune:'Craft a rune that can be installed in compatible equipment.',
 move:'Move this stack into or out of the trade basket.',commit:'Confirm the staged transactions and exchange the goods and gold.',
 inspect:'Inspect the next tile you tap.',h:'Cast Heal with an equipped magical weapon.',r:'Cast a ward with an equipped magical weapon.'
};
function label(el){
 const inner=el.querySelector?.('b,strong,.shop-stack-name')?.textContent;
 return (inner||el.getAttribute('aria-label')||el.textContent||el.id).trim().replace(/\s+/g,' ').slice(0,100);
}
function itemCard(s,p,key,instance=null){return describeRealmItem(s,key,p,instance);}
function recipeCard(s,p,k){
 const r=own(INDUSTRY_RECIPES,k);
 if(!r)return itemCard(s,p,k);
 const base=itemCard(s,p,k),shop=s.buildings?.[p.inside];
 return caption(r.name,k==='lockpick'?LOCKPICK_SKILL_TEXT:base?.description||'Process these ingredients into a finished batch.',
  [['Output',r.count+' × '+r.name],['Workshop',display(r.station)],['Ingredients',quantities(r.inputs)],
   ['Batch time',number(industryBatchSeconds(r,shop?.type===r.station&&shop.hp>0?shop:null,specialBuff(p,'joinery'))/REALM_PLAY_RATE)+' sec active play'],['In your pack',p.pack?.[k]??0]]);
}
// One source of truth for every skill hotbar (including extra bars and
// generated mastery moves). Never guess a move from its icon or key.
export function realmHotbarCard(s,p,bar,slot,sourceId=null){
 if(!s||!p)return null;
 const layout=skillHotbars(p),isSlot=sourceId===null;
 if(isSlot&&(!Number.isInteger(bar)||!Number.isInteger(slot)||!layout.bars[bar]||slot<0||slot>9))return null;
 const id=isSlot?layout.bars[bar][slot]:sourceId,label=String((slot+1)%10);
 const shortcut=isSlot?['Shortcut','Shift + '+label+' · '+(layout.active===bar?'active bar '+(bar+1):'select bar '+(bar+1)+' first')]:['Assign','Select or drag this skill to a hotbar'];
 if(!id)return caption('Empty hotbar slot','Assign a learned skill from Skills, or drag a carried weapon into this slot.',[shortcut]);
 if(hotbarWeapon(id)){
  const info=realmWeaponHotbarInfo(s,p,id),base=info?.kind?itemCard(s,p,info.kind,info.gear):null;
  const title=info?.gear?.name??base?.title??'Assigned weapon';
  const action=!info?.available?'This weapon is not currently in your carried inventory.':info.held?
   'Stow this weapon'+(info.destination?' in its original '+info.destination+' and restore what it displaced.':' in a carried pack with available space.'):
   'Equip this weapon from your '+(info.source??'carried inventory')+'. Swap conflicting hand items into its original location; if they do not fit, nothing is dropped.';
  return caption(title,action,[['Activation','Equip / stow toggle'],shortcut,['Recovery','1 second'],['Status',!info?.available?'Unavailable':info.broken&&!info.held?'Repair before equipping':info.remaining>0?'Recovering · '+Math.ceil(info.remaining)+' s':info.held?'Equipped · ready to stow':'Ready to equip'],
   ...(base?.stats??[]).filter(([k])=>/damage|reach|range|condition|durability|ammunition/i.test(k)).slice(0,5)]);
 }
 const q=availableSkills(p,specialNode,specialDescription,s.time).find(n=>n.id===id);
 if(!q)return caption('Unavailable skill','This assigned skill is no longer learned by this character. Clear the slot or assign another skill in Skills.',[shortcut]);
 const cls=id.startsWith('subclass:'),core=id.startsWith('classic-'),plan=cls?subclassCastPlan(p,id.slice(9),null,'skill'):null;
 // Class plans specify real seconds; older signature and core timers use
 // simulation seconds. Report the same active-play time the player waits.
 const seconds=q.cooldown>0?Math.ceil(q.cooldown/(cls?1:REALM_PLAY_RATE)):null;
 const baseMana=plan?.cost??q.cost??(q.effect==='burst'?20:null),mana=baseMana==null?null:Math.max(0,Math.round(baseMana*realmOption(s,'spellCost'))*(1-specialBuff(p,'manaEffort')-(p.mana<35?specialBuff(p,'lowManaCost'):0)));
 const unmet=q.ops?realmProceduralSkillStatus(s,p,q):null;
 const rows=[shortcut,['Activation',q.magic?'Channel & auto-release':cls?'Class skill · all learned elements':'Active skill'],
  ['Recovery',seconds===null?null:seconds+' s active play'],
  ['Status',q.unavailable?'Cannot activate this combination':q.remaining>0?'Recovering · '+Math.ceil(q.remaining/REALM_PLAY_RATE)+' s':unmet??(mana!=null&&p.mana<mana?'Not enough mana':'Ready (if requirements are met)')]];
 if(q.ops)rows.push(['Stamina cost',q.staminaCost],['Tier',q.tier]);
 if(q.magic)rows.push(['Channel',q.magic.seconds+' active-play seconds'],['Elements',q.magic.elements.map(k=>({E:'Earth',A:'Air',F:'Fire',W:'Water'}[k])).join(' + ')]);
 let description=q.description;
 if(cls){
  const a=SUBCLASS_ABILITIES.get(id.slice(9)),names={E:'Earth',A:'Air',F:'Fire',W:'Water'};
  description='Activates '+q.name+' with all of its currently learned elements. Target and class-resource requirements still apply.';
  if(plan){rows.push(['Mana cost',number(mana,1)+' ('+baseMana+' base)']);if(Number.isFinite(plan.range))rows.push(['Base reach',number(plan.range,2)+' tiles']);}
  if(a)for(const l of q.letters??[])rows.push([names[l],clearElementText(a.elements[l])]);
 }else if(core){
  const c=describeRealmAbility(s,id.slice(8),p);if(c){description=c.description;const stat=id.slice(8);
   for(const [k,raw] of c.stats.filter(([k])=>!['Ability cooldown','Current rank','S.P.E.C.I.A.L.','Unlocks at'].includes(k))){
    let v=raw;
    if(stat==='perception'&&k==='Duration')v=number(22+specialBuff(p,'eyeTime'),2)+' realm s';
    if(stat==='agility'&&k==='Duration')v=number(18+specialBuff(p,'fleetTime'),2)+' realm s';
    if(stat==='luck'&&k==='Expires after')v=number(35+specialBuff(p,'fortuneTime'),2)+' realm s';
    if(stat==='luck'&&k==='Critical bonus')v=number((s.combatRules===2?1.55:1.75)+specialBuff(p,'critical'),3)+'× weapon damage';
    if(stat==='charisma'&&k==='Haste'){const extra=specialBuff(p,'rallyTime');v=number(20+extra,2)+' / '+number(12+extra,2)+' realm s';}
    rows.push([k,v]);
   }}
 }else if(q.magic)rows.push(['Base mana',q.cost+' (focus, Intelligence and mana efficiency alter cost)']);
 else if(mana!=null)rows.push(['Mana cost',number(mana,1)+' ('+baseMana+' base)']);
 if(q.magic)rows.push(['Effect timing','Active-play seconds']);
 else if(!cls&&/\bseconds?\b|\bs\b/.test(description??''))rows.push(['Effect timing','Realm seconds; recovery shown in active-play seconds']);
 return caption(q.name,description,rows);
}
export function realmControlCard(s,p,el,context={}){
 const a=el.dataset??{},act=a.act,id=a.tipId??a.id,section=a.tipKind??a.section,t=label(el);
 if(a.skillSlot!==undefined)return realmHotbarCard(s,p,Number(a.skillBar),Number(a.skillSlot));
 if(a.skillSource)return realmHotbarCard(s,p,0,0,a.skillSource);
 if(a.meter&&own(notes,a.meter)){
  const [title,details]=notes[a.meter],bar=el.querySelector('[role=meter]');
  return caption(title,details,[['Current',range(bar?.getAttribute('aria-valuenow'),bar?.getAttribute('aria-valuemax'))]]);
 }
 if(['phase','climate'].includes(el.id)){
  const c=realmClimate(s);
  return caption(el.id==='climate'?'Weather and seasons':'Realm clock',el.id==='climate'?'Conditions change with the season and local weather.':'The realm clock drives daylight, work, and resource growth.',
   [['Season',c.season+' · day '+c.day+' of '+c.length],['Weather',c.weather],['Temperature',c.temperature+'°C'],['Current time',context.clock]]);
 }
 if(el.id==='region')return caption('Current region','Your location and the settlement or wilderness around you.',[['Region',el.textContent.trim()]]);
 if(el.id==='heroTitle'||el.id==='heroLevel')return caption(p.name??'Wayfarer','Your character in this realm.',[['Level',1+Math.floor((p.xp??0)/50)],['Experience',p.xp??0]]);
 const field=a.ruleKey??el.querySelector('[name]')?.name??el.name;
 if(a.ruleSearch&&own(REALM_OPTIONS,field)){
  const r=REALM_OPTIONS[field],v=el.querySelector('[name]')??el;
  return caption(r.label,r.description,[['Current',v.value??realmOption(s,field)],['Default',r.default],['Range',r.min+' to '+r.max]]);
 }
 const ability=a.special??a.stat??a.statTip??a.spell;
 if(ability){
  const key=el.querySelector("kbd")?.textContent;
  return withRows(describeRealmAbility(s,ability,p),["Shortcut",a.special&&key?"Shift+"+key:null],["Status",a.cooling==="true"?"Recovering":null]);
 }
 if(a.touchAction==='h'||a.touchAction==='r')return describeRealmAbility(s,a.touchAction==='h'?'heal':'shield',p);
 if(a.rshopItem){
  const base=itemCard(s,p,a.rshopItem);
  return withRows(base,['At this counter',el.querySelector('.shop-stack-count')?.textContent],
   ['Price',el.querySelector('small')?.textContent]);
 }
 if(section==='inventory'&&id){
  const [kind,...split]=id.split(':'),key=split.join(':');
  if(kind==='gear'||kind==='part'){
   const g=own(kind==='gear'?p.gearItems:p.gearParts,key);
   return g?itemCard(s,p,g.kind,g):null;
  }
  return itemCard(s,p,kind==='rune'?'rune:'+key:key);
 }
 if(section==='recipe'||act==='industry'&&a.item)return recipeCard(s,p,a.item??id);
 if(section==='build'||act==='placement')return describeRealmBuilding(s,a.type??id);
 if(['road','wall'].includes(act)&&['dirt','wood','stone'].includes(a.kind)){
  const labor=a.kind==='stone'?4:2.5,material=a.kind==='dirt'?'Labor only':a.kind==='wood'?'1 wood':'1 stone';
  return caption(display(a.kind)+' '+act,a.kind==='dirt'?'Choose dry ground for this route.':act==='road'?'This route can include eligible bridge crossings.':'Place along a clear boundary, leaving a gate for paths.',
   [['Per segment',material],['Work per segment','~'+number(labor/Math.max(.025,realmOption(s,'workSpeed'))/REALM_PLAY_RATE)+' sec of active work']]);
 }

 if(section==='spellbook')return describeRealmAbility(s,id,p);
 if(['storage','forgeParts'].includes(section))return itemCard(s,p,id);
 if(section==='quests'){
  const q=own(p.quests,id);
  return q?caption(q.name,q.description??(q.kind==='supplies'?'Bring '+q.qty+' '+display(q.item)+'.':q.kind==='hunt'?'Defeat the foe at the marked location.':'Visit the marked survey point.'),[['Status',display(q.state)],['Distance',q.target?number(distance(q.target,p))+' tiles':null]]):
   caption(t,'An exploration lead to a nearby settlement.');
 }
 const gear=own(p.gearItems,a.gear)||(act==='gearUnequip'?own(p.gearItems,p.gearEquipped?.[a.slot]):null);
 if(gear)return withRows(itemCard(s,p,gear.kind,gear),['Action',own(actionHelp,act)]);
 const personId=['converse','residentService','party','assign','npcQuest'].includes(act)?id:null;
 const npc=own(s.people,personId);
 if(npc)return personCard(s,p,npc);
 const building=own(s.buildings,id);
 if(building&&['upgrade','building','viewBuilding','muster','zoning'].includes(act))return describeRealmBuilding(s,building.type,building);
 const item=a.item??(a.part?'part:'+a.part:null)??(a.rune?'rune:'+a.rune:null)??(act==='gearCommission'?a.kind:null)??(act==='deploy'?'ballista':null);
 if(item)return withRows(itemCard(s,p,item),['Action',own(actionHelp,act)]);
 if(el.classList.contains('loot-card')){
  const btn=el.querySelector('[data-act][data-item],[data-tip-id],[data-gear],[data-part],[data-rune]');
  const precise=btn&&realmControlCard(s,p,btn,context);if(precise)return precise;
 }
 if(el.classList.contains('rpg-balance'))return itemCard(s,p,'gold');
 const native=a.tipNative,child=el.querySelector('.dim,small')?.textContent.trim();
 const orders={charge:'Advance and engage nearby enemies.',hold:'Hold this position.',follow:'Follow the player in formation.'};
 const kindHelp={melee:'Select close-combat troops.',ranged:'Select bow and crossbow troops.',magic:'Select spellcasters.'};
 const description=own(buttonHelp,el.id)??own(actionHelp,act)??own(actionHelp,a.rshopCommand)??own(actionHelp,a.touchAction)??own(orders,a.order)??own(kindHelp,a.kind)??native??child;
 const hotkey=el.querySelector('kbd')?.textContent;
 if(description&&t)return caption(t,description,[['Shortcut',hotkey],['State',el.disabled?'Unavailable':null]]);
 return null;
}
function personCard(s,p,n){
 const rank=n.royalCrown||n.royalTitle?'King':n.royalDeputy?'Stand-in king':isCivicCaptain(n)?'Captain':null;
 const party=n.party===p.role?'Your companion':n.event?'On an expedition':n.adventurer?'Tavern adventurer':n.watch||n.unit?'Town guard':n.advisor?'Settlement advisor':null;
 const work=s.buildings?.[n.job];
 return caption(n.name??'Resident',party??(n.child?'A child who stays close to their family.':n.settled?'A resident you can speak with.':'A visitor in the area.'),
  [['Gender',realmGender(s,n)??'Genderless'],['Level',s.royalRealms===1&&n.settled?civicRankLevel(n)+' / 10':null],['Rank',rank],['Work',work?display(work.type):null],['Duty',party],['Condition',realmConditionRating(n.hp,realmVitalCaps(s,n).hp)],['Favor',residentFavor(p,n)+' / 100'],['Equipment',n.weapon?display(n.weapon):n.watch?.issued?display(n.watch.issued):null]]);
}

export function realmConditionRating(hp,max=100){
 if(!Number.isFinite(hp)||!Number.isFinite(max)||max<=0)return null;
 const ratio=hp/max;
 return ratio<=.25?'Dying':ratio<.70?'Injured':'Healthy';
}
function worldBuildingCard(s,type,b){
 const card=describeRealmBuilding(s,type,b);
 if(!card||!Number.isFinite(b?.hp))return card;
 const health=realmConditionRating(b.hp,buildingHealthLimit(b));
 return {...card,stats:[['Condition',health],...(card.stats??[]).filter(([label])=>label!=='Condition')]};
}
// Use the same datum for the bed and water surface. The exact hex stock
// is not a count of neighboring buckets, and the pointer can lie above a
// wet hex's center on its dry, rising bank.
const fieldWaterUnits=(n,d=3)=>Number(n.toFixed(d));
export function realmHexWaterReadout(s,x,y,sample=null){
 if(s.fineWaterVersion!==1||!Number.isFinite(x+y))return null;
 const [q,r]=terrainHex(x,y),w=sample??fineWaterCell(s,q,r),ground=groundHeight(s,x,y);
 const localDepth=w.head==null?0:Math.max(0,w.head-ground);
 const soil=s.fineSoilVersion===1?soilMoisture(s,q,r):null;
 const depthText=localDepth<.001?'< 0.001 deep':fieldWaterUnits(localDepth)+' deep';
 const stock=w.mass/(10*FINE_WATER_BUCKET);
 const stats=[
  ['Hex',q+', '+r],
  ['Ground height',fieldWaterUnits(ground)],
  ['Surface at pointer',localDepth>1e-8?(w.ice?'Ice · ':'Water · ')+depthText:'Dry'],
  ['Surface level',w.head!=null?fieldWaterUnits(w.head):null],
  ['Standing water in hex',w.sea?null:(w.ice?'Frozen · ':'')+String(fieldWaterUnits(stock))+' units'],
  ['Soil moisture',soil==null?null:soil.toFixed(soil===0||soil>=.1?1:3)+' / 20.0'+(soilWaterlogged(s,x,y)?' · Waterlogged':'')],
  ['Hex center height',Math.abs(ground-w.bed)>=.005?fieldWaterUnits(w.bed):null]
 ];
 return {q,r,w,ground,localDepth,stats};
}
function groundCard(s,px,py,fine){
 const x=Math.floor(px),y=Math.floor(py),t=terrain(s,x,y),b=REALM_BIOMES[realmBiomeAt(s,x,y)],road=roadAt(s,x,y),tier=roadTier(s,x,y);
 const desc={grass:'Open land suitable for travel and building where flat.',forest:'Wooded ground with trees and forage.',hill:'Higher, sloping ground. A foundation may need leveling.',peak:'Steep high ground. It is not a build site.',sand:'Loose shoreline soil.',river:'A river channel that can carry water.',ocean:'The sea. Tides change its level.'};
 return caption(tier?display(road??tier)+' '+(tier==='foot'?'path':'road'):b?.name??display(t),tier?
  'A traveled route. Built roads and adequate bridges provide easier travel.':desc[t],
  [['Terrain',display(t)],...(fine?.stats??[['Location',x+', '+y],['Ground height',number(groundHeight(s,x+.5,y+.5),2)]]),['Road class',tier?display(tier):null]]);
}
export function realmWorldCard(s,p,o,tile,{resourceNodeAt}){
 if(!o){
  const x=Math.floor(tile.x),y=Math.floor(tile.y),b=!tile.forceTerrain&&roomAt(s,tile.x,tile.y);
  if(b){const card=worldBuildingCard(s,b.type,b);return card?{...card,key:'building:'+b.id}:null;}
  const fine=realmHexWaterReadout(s,tile.x,tile.y);
  return {...groundCard(s,tile.x,tile.y,fine),key:'terrain:'+(fine?fine.q+','+fine.r:x+','+y)};
 }
 const {sel,id}=o,b=own(s.buildings,id);
 let card;
 if(sel==='building')card=worldBuildingCard(s,b?.type??o.type,b??o);
 if(sel==='door'){
  const condition=b?.door?.hp!=null?b.door.hp<=0?'Broken':b.door.locked?'Locked':b.door.open?'Open':'Closed':null;
  card=caption(display(b?.type??'Building')+' door',condition==='Locked'?'Knock, use a lockpick, or break it down.':'Interact to open or close this entrance.',
   [['State',condition],['Condition',realmConditionRating(b?.door?.hp,b?.door?.maxHp??100)],['Building',b?display(b.type):null]]);
 }
 if(sel==='livestock'){
  const model=LIVESTOCK[o.animal],owner=p.id+'@'+(p.life??0),yours=o.owner===owner,favorite=o.favoriteFood??livestockFavorite(o.animal);
  const held=heldAnimalItem(p)?.item,signs=o.symptoms??livestockSymptoms(o),startled=o.startled??o.startledUntil>realmCalendarTime(s);
  const captive=o.campCaptive||o.campPen||String(o.owner??'').startsWith('camp:');
  const civic=o.civicCaptive||o.civicPen||String(o.owner??'').startsWith('civic-livestock:');
  const tethered=Boolean(o.campLeash||o.campBeingLed||o.civicLeash);
  const context=held==='rag'?'Use nearby and stand still to bandage.':held==='shears'?'Use nearby to shear a full fleece.':
   held==='furn_bowl'?'Use nearby to milk a lactating animal.':p.earthHands==='shepherdCrook'?'Talk to lead the herd. Use nearby to practice handling.':
   yours&&o.animal==='horse'&&o.training>=45?'Face it and use Interact to ride. Click or tap with free hands to groom.':
   yours?'Click or tap with free hands to groom in any stance. Leave food in the pen or fill its trough.':'Hold a stack of suitable raw feed. Approach slowly, crouch, and stay still; it will come to you.';
  card=caption(o.nickname?o.nickname+' ('+(model?.name??'Livestock')+')':model?.name??'Livestock',
   tethered?(o.civicLeash?'A settlement herder is leading this animal.':'A camp herder is leading this animal.'):civic?'Livestock kept by this settlement.':captive?'Livestock kept by a hostile camp.':!o.owner?context:yours?context:o.sale?'Inquire at the nearby market.':'Belongs to another wayfarer.',
   [['State',tethered?'On a lead':startled?(o.activity==='Fleeing'?'Spooked, fleeing':'Spooked'):o.activity],['Age',o.stage],['Health',realmConditionRating(o.hp,100)],
    ...(!o.owner&&!tethered&&!captive&&!civic?[['Favorite food',favorite?display(favorite):null],['Trust offers',((o.taming?.owner===owner?o.taming.count:o.tameProgress)??0)+'/4']]:[]),
    ...(yours?[['Trust',Math.floor(o.familiarity??0)+'%'],['Training',Math.floor(o.training??0)+'%'],
     ['Hunger',(o.food??0)<30?'Hungry':(o.food??0)<64?'Could eat':'Fed'],['Water',(o.water??0)<35?'Thirsty':'Adequate']]:[]),
    ['Signs',signs.length?signs.join(', '):null],['Condition',yours&&o.diagnosed?'Herd sickness':null]]);
 }
 if(sel==='person')card=personCard(s,p,own(s.people,id)??o);
 if(sel==='partner'||sel==='hero'||sel==='rescue'){
  const n=own(s.players,o.role)??o;
  card=caption(n.name??'Wayfarer',sel==='hero'?'Your character.':'Another player in this realm.',
   [['Health',range(number(n.hp),number(realmVitalCaps(s,n).hp))],['Weapon',n.weapon?display(n.weapon):null],['Armor',n.armor?display(n.armor):null]]);
 }
 if(sel==='project'){
  const q=workSite(s,id)??o,raw=own(s.construction,id),cardBuilding=raw?.type?describeRealmBuilding(s,raw.type,raw):null;
  card=cardBuilding??caption(q.label??o.label??'Work site','Supply the materials and complete the work on site.',
   [['Status',q.state],['Required',quantities(q.required)||'Labor only'],['Delivered',quantities(q.materials)||'None'],
    ['Labor',Number.isFinite(q.labor)?number(q.work??0)+' / '+q.labor:null],
    ['Time remaining',q.labor!=null?'~'+number(Math.max(0,q.labor-(q.work??0))/Math.max(.025,realmOption(s,'workSpeed'))/REALM_PLAY_RATE)+' sec of work':null]]);
 }
 if(sel==='node'){
  if(o.kind==='snowCover')return {...caption(o.label,o.loose?'Scoop with a free hand, or use a shovel to clear it twice as fast.':'Walk on it like firm ground. Use a shovel to clear it.',
   [['Loose snow',o.loose?o.loose+' units':null],['Packed snow',o.packed?o.packed+' units':null]]),key:'snow:'+id};
  if(o.kind==='woodland'){
   const row=woodlandResourceAt(s,Math.floor(o.x),Math.floor(o.y));
   return {...caption(o.label,row?'Gather one unit by hand. This plant replenishes naturally.':'Depleted or out of season.',
    [['Available',row?range(row.amount,row.cap):0],['Yield',row?display(row.item):null]]),key:'node:'+id};
  }
  const x=Math.floor(o.x),y=Math.floor(o.y),q=resourceNodeAt(s,x,y,o.kind==='grass'&&s.meadowClusters===1?{grassSlot:String(id).endsWith('~g')?1:0}:undefined),k=o.kind==='water'?'water':q?.kind??o.kind??nodeAt(s,x,y);
  if(k==='water'||k==='spring'){
   if(k==='water'&&s.fineWaterVersion===1){
    const fine=realmHexWaterReadout(s,o.x,o.y),w=fine.w;
    const title=w.sea?'Seawater':terrain(s,x,y)==='river'?'River water':'Water';
    return {...caption(title,'Draw one bucket at a time. A shallow spot may draw from connected nearby water.',fine.stats),key:'water:'+fine.q+','+fine.r};
   }
   const water=waterHarvestInfo(s,x,y),labels={spring:'Spring',river:'River water',sea:'Seawater',pool:'Water pool'};
   const desc=water.draws?'Draw one bucket at a time. Each bucket removes 0.1 from this supply.':'Dry. There is nothing to draw until water returns.';
   return {...caption(labels[water.type],desc,[['Water available',water.amount.toFixed(1)],['Draws left',water.draws]]),key:'node:'+id};
  }
  const species=own(REALM_FLORA,q?.species),desc={grass:'Cut by hand for one fiber. Take the last fiber to clear the clump. Partly cut grass can regrow on dry ground.',
   tree:'Gather wood. Leave the stump to regrow; uproot it to clear the ground.',stump:'Leave it intact to regrow. The first root cut stops regrowth.',deadStump:'Does not regrow. Gather all remaining wood to clear the ground.',deadTree:'Harvest dead wood. Felling it leaves a permanent dead stump.',fallenTree:'Gather loose timber until the log is gone.',sapling:'A young tree. Leave it to grow.',
   bush:'Pick the food first, then gather the stems for fiber.',stone:'Gather stone or mineral material from this deposit.',
   spring:'Collect water while the source has a supply.',water:'Collect water if there is enough here.'};
  card=caption(['tree','bush','sapling'].includes(k)?species?.name??display(q?.deposit??k):display(q?.deposit??k),desc[k]??'A wild resource.',
   [['Available',Number.isFinite(q?.amount)?range(q.amount,q.cap):['water','spring'].includes(k)?waterAt(s,x,y):null],
    ['Food',q?.food],['Fiber',k==='grass'?q?.amount:q?.fiber],['Yield',q?.deposit?display(q.deposit):null],
    ['Growth',q?.growth!=null?Math.round(q.growth*100)+'%':null]]);
 }
 if(sel==='corpse'){
  const d=own(s.drops,id)??o;
  const unseen=d.corpse?.captain&&!p?.inspectedCorpses?.[d.id];
  card=caption(unseen?'Unexamined remains':d.corpse?.name??'Remains','Open the body to loot, harvest, or carry it. A handcart holds three bodies. A carcass is gone when all its contents are taken.',
   [['Loot',unseen?null:quantities(d.pack)||null],['Meat',d.corpse?.meat>0?d.corpse.meat:null]]);
 }
 if(sel==='enemy'){
  const n=own(s.foes,id)??o,cls=orcChieftainClass(n),form=hostileEvolutionForm(n);
  const classLabel={melee:'Melee',ranged:'Ranged',magic:'Mage'}[cls];
  const raw=n.creature??o.label??'Hostile',name=cls?(form??'Orc')+' Chieftain · '+classLabel:n.hostileForm&&form?form:raw;
  const classIntro={melee:'A close-range commander who fights with real weapons and can lead a warband.',ranged:'A ranged commander who shoots with carried ammunition and falls back to melee if needed.',magic:'A spellcasting commander. A carried focus makes its spells stronger.'};
  const hints=[[/Bugbear/i,'A broader and stronger form of Hobgoblin.'],[/Stone Giant/i,'A massive, slow-moving form with a rocky hide.'],[/Ogre/i,'A slower, heavier form built for strength.'],
   [/Goblin/i,'Quick and lightly built. Nearby allies may answer a shout.'],[/Orc/i,'A strong fighter. Nearby warband members can rally to it.'],
   [/ooze/i,'Attacks on contact and can absorb another ooze it defeats.'],[/raptor/i,'Often moves and hunts in a group.']];
  card=caption(name,classIntro[cls]??hints.find(([re])=>re.test(name))?.[1]??'A hostile creature. Watch its movement before engaging.',
   [['Gender',realmGender(s,n)??'Genderless'],['Condition',realmConditionRating(n.hp,realmVitalCaps(s,n).hp)],['Level',hostileLevel(n)+' / 10'],
    ['Rank',hostileVeteran(n)?n.chieftain?'Veteran chieftain':n.eliteUnder||/Goblin|Bugbear/i.test(name)?'Elite':'Alpha':null],
    ['Fighting style',classLabel??(n.tier===1?'Melee':n.tier===2?'Ranged':n.tier===3?'Magic':null)],['Distance',number(distance(p,o))+' tiles']]);
 }
 if(sel==='drop'){
  const drop=own(s.drops,id)??o;
  card=caption('Dropped supplies',canTakeDrop(s,p,drop)?'Gather the supplies if you are within reach.':'These supplies belong to someone else.',[['Contents',quantities(drop.pack)]]);
 }
 if(sel==='ballista')card=itemCard(s,p,'ballista',o.gearItem);
 if(sel==='bed')card=caption('Bed',canUseBed(s,p,o)?'Rest here and let time pass.':'You cannot use this bed. Stay somewhere you have permission.');
 if(sel==='furniture')card=itemCard(s,p,o.item)??caption(o.label??'Furnishing','A piece of placed furniture.');
 if(sel==='bodyCart')card=caption('Handcart','A cart for hauling supplies and bodies.');
 if(sel==='teardown')card=caption(o.label??'Dismantling site','Work here to dismantle this marked site.');
 if(sel==='wall')card=caption(o.gate?'Gate':o.stair?'Wall stair':o.towerId?'Guard tower':'Wall','Part of the settlement defenses.',[['Material',o.kind?display(o.kind):null],['Condition',realmConditionRating(o.gate?.hp??o.hp,o.gate?.maxHp??o.maxHp??100)]]);
 if(sel==='site')card=caption(o.name??o.label??'Settlement','Explore the settlement to discover residents, trade, and quests.',[['Type',display(o.kind)],['Distance',number(distance(p,o))+' tiles']]);
 return card?{...card,key:sel+':'+(id??[o.x,o.y].join(','))}:null;
}
