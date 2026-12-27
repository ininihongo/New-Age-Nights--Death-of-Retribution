import {proceduralChoose,proceduralBuff,proceduralSpent,restoreProceduralPicks} from './procedural-special.mjs';
import {BANDAGES} from './rules.mjs';
import {REINFORCED_SKILLS} from './reinforced-skills.mjs';
export const BANDAGE_AID_PERK='charisma-6',BANDAGE_INSTANT_PERK='charisma-8';
export const bandagesInstant=p=>p?.bandageInstant===true&&ownsSpecial(p,BANDAGE_INSTANT_PERK);
// Ordinary treatment improves steadily. Instant Treatment trades the full
// baseline dose at low proficiency for stronger healing at high proficiency.
export function bandageHealing(p,item,multiplier=1){
 const base=Object.hasOwn(BANDAGES,item)?BANDAGES[item].heal:0;
 const talent=(talentFactor(p,'intelligence')*.65+talentFactor(p,'charisma')*.35)-1;
 const rank=(specialRank(p,'intelligence')*.65+specialRank(p,'charisma')*.35)-1;
 const factor=bandagesInstant(p)?Math.max(.5,Math.min(1.75,.58+rank*.027+talent*.8)):
  Math.max(.8,Math.min(1.55,1+rank*.009+talent*.35));
 const expertise=specialBuff(p,'bandageDose')+(bandagesInstant(p)?specialBuff(p,'instantDose'):0);
 return Math.round(base*factor*(1+expertise)*multiplier*10)/10;
}
// Ranks count toward a letter's own budget. Allocations are immutable arrays so
// clients can replay the same movement rules and cached bonuses cannot go stale.
// JavaScript safe integer is the representational limit, not a game-tree cap.
export const SPECIAL_MAX=Number.MAX_SAFE_INTEGER;
export const SPECIAL_TIER_SIZES=Object.freeze([3,5,7,3]);
const sundry={
 strength:[
 ['Iron Grip','melee',.04,'Deal 4% more melee damage.'],
 ['Balanced Swing','meleeEffort',.06,'Melee attacks use 6% less stamina.'],
 ['Hammer Hand','doorForce',.08,'Melee strikes deal 8% more damage to doors.'],
 ['Hold Fast','impactEffort',.08,'Blocking a hit uses 8% less stamina.'],
 ['Heavy Follow-through','meleeLow',.08,'Deal 8% more melee damage to foes below half health.'],
 ['Steady Posture','meleeArmor',.07,'Take 7% less melee damage.'],
 ['War-tempered','meleeHurt',.1,'Deal 10% more melee damage while below half health.'],
 ['Measured Force','meleeTempo',.1,'Recover 10% faster after melee attacks.'],
 ['Full Draw','rangedFull',.1,'Deal 10% more ranged damage with at least 80 stamina.'],
 ['Earthshaker','quake',2.5,24,'Strike nearby foes in every direction and delay their next attacks.'],
 ['Berserker','fury',10,40,'For 10 seconds, deal 30% more melee damage and recover 20% faster after melee attacks.'],
 ['Shieldbreaker','break',2,30,'Sunder the nearest foe in front of you and drain up to 35 of its guard stamina.']
 ],
 perception:[
 ['Keen Eyes','sight',1,'Reveal one extra tile of fog around you.'],
 ['Still Aim','rangedStill',.05,'Deal 5% more ranged damage when standing still.'],
 ['True Distance','range',.04,'Extend the reach of ranged attacks by 4%.'],
 ['Gap Finder','opening',.08,'Deal 8% more damage against foes at 80% health or higher.'],
 ['Spell Recognition','magicArmor',.08,'Take 8% less magic damage.'],
 ['Patient Archer','rangedTempo',.08,'Recover 8% faster after ranged attacks.'],
 ['Arrow Sense','rangedArmor',.1,'Take 10% less ranged damage.'],
 ['Long Sight','eyeTime',4,'The classic Perception move lasts 4 seconds longer.'],
 ['Far Shot','rangedFar',.12,'Deal 12% more ranged damage at 5 tiles or farther.'],
 ['Eagle Survey','survey',12,36,'Immediately survey 12 extra tiles, then retain the wider sight for 12 seconds.'],
 ['Marked Prey','mark',7,28,'Mark the nearest foe in front of you. All attackers deal 20% more damage to it for 9 seconds.'],
 ['Pinning Volley','pin',7,32,'Hit up to three foes in a forward cone and slow their movement for 5 seconds.']
 ],
 endurance:[
 ['Deep Lungs','sprintEffort',.06,'Sprinting drains 6% less stamina.'],
 ['Field Rations','hunger',.06,'Hunger builds 6% more slowly.'],
 ['Water Discipline','thirst',.06,'Thirst builds 6% more slowly.'],
 ['Slow Breathing','stillRegen',.08,'Recover 8% more stamina while standing still.'],
 ['Tough Constitution','starvation',.08,'Take 8% less damage from starvation and dehydration.'],
 ['Mend Naturally','mend',.2,'Regain 0.2 health per second when well fed and not recently hurt.'],
 ['Hardy Digestion','foodValue',.1,'Food restores 10% more hunger.'],
 ['Efficient Hydration','waterValue',.1,'Drinks restore 10% more thirst.'],
 ['Safe Recovery','bedHeal',.5,'Recover 0.5 health per second while resting in a safe bed.'],
 ['Unbroken Resolve','renew',30,37,'Immediately restore 30 health and 55 stamina.'],
 ['Stone Skin','stone',10,44,'Take 45% less damage from attacks for 10 seconds.'],
 ['Long March','march',16,45,'For 16 seconds, sprinting costs 45% less stamina and hunger and thirst build at half speed.']
 ],
 charisma:[
 ['Gift of Rapport','gift',1,'Personal gifts grant 1 additional favor.'],
 ['Trusted Confidant','questFavor',1,'Completing a resident’s quest grants 1 additional favor.'],
 ['Warm Presence','companyRegen',.06,'Recover 6% more mana near a party member.'],
 ['Shared Resolve','companyArmor',.07,'Take 7% less attack damage near a party member.'],
 ['Field Encourager','rallyTime',4,'The classic Charisma move rallies allies for 4 extra seconds.'],
 ['Battlefield Medic','bandageAid',0,'Interact with a nearby character and choose Heal to apply a bandage. Cloth bandages and wrappings stop the bleeding and let downed allies get back up.'],
 ['Banner Courage','homeArmor',.1,'Take 10% less attack damage on land you own.'],
 ['Instant Treatment','bandageInstant',0,'Toggle to make bandage healing immediate instead of gradual. Intelligence, Charisma and natural talents determine the dose. Cloth bandages still take three seconds to get a downed ally back up.'],
 ['Generous Host','favoriteGift',2,'A gift the resident particularly likes grants 2 extra favor.'],
 ['Battle Standard','banner',14,44,'Boost attack damage by 20% for yourself and nearby allies for 14 seconds.'],
 ['Mercy Circle','mercy',6,42,'Restore 25 health to yourself and nearby injured allies.'],
 ['Rallying Cry','rally',10,35,'Restore 35 stamina and speed up yourself and nearby allies for 10 seconds.']
 ],
 intelligence:[
 ['Clear Mind','manaRegen',.05,'Regenerate 5% more mana.'],
 ['Economical Casting','manaEffort',.06,'Spells consume 6% less mana.'],
 ['Spellcraft','magic',.04,'Deal 4% more spell damage.'],
 ['Measured Casting','magicTempo',.08,'Recover 8% faster after casting attacks.'],
 ['Ward Stitching','ward',.08,'Shield spells absorb 8% more projectile damage.'],
 ['Tempered Flame','fire',.08,'Deal 8% more fire damage.'],
 ['Deep Focus','manaLow',.1,'Regenerate 10% more mana while below 30 mana.'],
 ['Mending Formula','healSelf',.1,'Healing spells restore 10% more health when cast on yourself.'],
 ['Full Reservoir','magicFull',.1,'Deal 10% more spell damage with at least 80 mana.'],
 ['Arcane Burst','burst',3.5,34,'Spend 20 mana to blast nearby foes with fire.'],
 ['Mana Spring','spring',12,45,'Restore 25 mana now and triple mana regeneration for 12 seconds.'],
 ['Aegis','aegis',5,46,'Protect yourself and nearby allies with projectile wards worth at least 45 damage.']
 ],
 agility:[
 ['Light Foot','walk',.04,'Walk 4% faster.'],
 ['Paced Stride','walkRegen',.06,'Recover 6% more stamina while walking.'],
 ['Guarded Steps','guardWalk',.05,'Move 5% faster while blocking.'],
 ['Trail Runner','roadMove',.08,'Move 8% faster on roads.'],
 ['Wilderness Step','wildMove',.08,'Move 8% faster off roads.'],
 ['Short Burst','runFull',.04,'Move 4% faster while sprinting with at least 80 stamina.'],
 ['Relaxed Guard','guardEffort',.1,'Holding your guard drains 10% less stamina.'],
 ['Fleet-footed','fleetTime',4,'The classic Agility move lasts 4 seconds longer.'],
 ['Quick Recovery','emptyRegen',.1,'Recover 10% more stamina while below 20 stamina.'],
 ['Windrunner','wind',8,35,'Move 30% faster for 8 seconds without going through obstacles.'],
 ['Evasive Rhythm','evade',8,43,'Take 55% less damage from ranged hits for 8 seconds.'],
 ['Blade Dance','dance',8,38,'Recover 35% faster after melee attacks and spend 30% less stamina on swings for 8 seconds.']
 ],
 luck:[
 ['Lucky Lessons','xp',.04,'Gain 4% more experience.'],
 ['Fortune Favors','critical',.05,'Fortune critical hits deal 5% more damage.'],
 ['Silver Lining','dangerArmor',.04,'Take 4% less attack damage below 30% health.'],
 ['Fortune Held','fortuneTime',5,'Your classic Luck move stays ready for 5 extra seconds.'],
 ['Scrappy Finish','finish',.08,'Deal 8% more attack damage to foes below 25% health.'],
 ['Lucky Escape','nearDeathMove',.08,'Move 8% faster below 30 health.'],
 ['Lucky Find','lootGold',.1,'A 10% seeded chance that a hostile drops one extra gold when you defeat it.'],
 ['Turn of Chance','luckRegen',.1,'Recover 10% more stamina while a Fortune critical is ready.'],
 ['Daring Strike','emptyPower',.1,'Deal 10% more attack damage below 25 stamina.'],
 ['Loaded Dice','dice',10,37,'Your next three weapon attacks within 10 seconds are Fortune criticals.'],
 ['Borrowed Time','borrow',10,52,'Survive one otherwise fatal attack at 1 health within 10 seconds.'],
 ['Fortunate Reversal','reversal',22,42,'Restore 22 health and reset all seven original SPECIAL move cooldowns.']
 ]
};
// New nodes append IDs 13–18 to preserve all learned nodes and move slots.
const tierExtras={
 strength:[
 ['Fresh Steel','meleeFresh',.08,'Deal 8% more melee damage while above 85% health.'],
 ['Blacksmith’s Grip','axeForce',.08,'Deal 8% more damage with axes.'],
 ['Battering Ram','fortForce',.12,'Deal 12% more damage to defensive towers with melee strikes.'],
 ['Hammer Rhythm','fullTempo',.10,'Recover 10% faster from melee attacks while above 75 stamina.'],
 ['Fierce Reprisal','meleeReprisal',.12,'Deal 12% more melee damage for 4 seconds after taking a hit.'],
 ['Unyielding Grip','lowMeleeEffort',.12,'Melee swings cost 12% less stamina when below 30 stamina.']
 ],
 perception:[
 ['Close Aim','rangedClose',.08,'Deal 8% more ranged damage within 3 tiles.'],
 ['Bolt Reader','boltForce',.08,'Deal 8% more damage with crossbows.'],
 ['Track the Mark','markedForce',.12,'Deal 12% more ranged damage against foes marked by Marked Prey.'],
 ['Dusk Eyes','nightSight',2,'Reveal two extra tiles of fog at night.'],
 ['Warden’s Optics','eyeRange',.12,'Extend ranged weapon reach by an additional 12% while Eagle Eye is active.'],
 ['High Ground','highShot',.12,'Deal 12% more ranged damage from higher ground or an upper floor.']
 ],
 endurance:[
 ['Trail Hydration','runThirst',.08,'Thirst builds 8% more slowly while sprinting.'],
 ['Cold Water','drinkTired',.08,'Drinks restore 8% more thirst when tired, below 40 stamina.'],
 ['Rested Metabolism','bedNeed',.12,'Hunger and thirst build 12% more slowly while resting in a bed.'],
 ['Steel Stomach','lowFood',.12,'Hunger builds 12% more slowly when below 30 food.'],
 ['Desert Conditioning','lowWater',.12,'Thirst builds 12% more slowly when below 30 water.'],
 ['Survival Instinct','starveStamina',.12,'Regenerate 12% more stamina while starving or dehydrated.']
 ],
 charisma:[
 ['Common Cause','supplyGift',1,'Gifting wood or fiber to a resident earns one additional favor.'],
 ['Field Fellowship','companyStamina',.08,'Recover 8% more stamina near a party member.'],
 ['Earned Esteem','lowFavorQuest',3,'Finish a resident’s quest while below 35 favor with them to earn 3 extra favor.'],
 ['Hard-Won Trust','lowFavorGift',3,'Give a gift while below 25 favor with a resident to earn 3 extra favor.'],
 ['Hold the Banner','bannerResist',.12,'Take 12% less attack damage while under your Battle Standard buff.'],
 ['Stand Together','rallyDamage',.12,'Deal 12% more attack damage while rallied.']
 ],
 intelligence:[
 ['Quiet Study','indoorMana',.08,'Regenerate 8% more mana indoors.'],
 ['Warding Lore','wardMeleeArmor',.08,'While a projectile ward is active, take 8% less melee damage.'],
 ['Last Incantation','lowManaCost',.12,'Cast for 12% less mana while below 35 mana.'],
 ['Lance Focus','lanceForce',.12,'Deal 12% more damage with Aether Lance.'],
 ['Long Channel','magicRange',.10,'Extend the range of offensive spell projectiles by 10%.'],
 ['Solitary Focus','arcaneMana',.12,'Regenerate 12% more mana while Arcane Surge is waiting to empower a spell.']
 ],
 agility:[
 ['Woodland Feet','forestFeet',.08,'Move 8% faster over forest terrain.'],
 ['Spring Step','lightSprint',.08,'Sprint 8% faster while not wearing armor.'],
 ['Surefooted','snowFeet',.12,'Move 12% faster over snow-covered land.'],
 ['Ford Runner','riverFeet',.12,'Move 12% faster while crossing a river off its bridge.'],
 ['Silent Tread','silentFootsteps',.90,'Footsteps are 90% quieter while moving, including while sneaking or sprinting.'],
 ['Guard Recovery','guardRegen',.12,'Regain 12% more stamina for 4 seconds after successfully blocking a hit.']
 ],
 luck:[
 ['Narrow Escape','fortuneArmor',.08,'Take 8% less attack damage while a Fortune critical is ready.'],
 ['Lucky Break','staminaOnKill',2,'Recover 2 stamina after defeating a hostile.'],
 ['Lucky Draught','luckyDrink',.12,'Drinks restore 12% more thirst while a Fortune critical is ready.'],
 ['Hard Lesson','killXP',.12,'Earn 12% more experience for personally defeating hostiles.'],
 ['Streak of Fortune','diceForce',.12,'Deal 12% more damage while Loaded Dice is active.'],
 ['Glint of Gold','goldEcho',.12,'A separate 12% chance that a hostile drops one extra gold when you defeat it.']
 ]
};

const specialTierOrder=[[1,2,3],[4,5,6,13,14],[7,8,9,15,16,17,18],[10,11,12]];
export const SPECIAL_NODES_PER_STAT=1000;
export const SPECIAL_TIER_COUNT=9;
const CORE_TREE_MAX=SPECIAL_TIER_SIZES.reduce((sum,n)=>sum+n,0);
const nullObject=()=>Object.create(null);
const freezeNodes=Object.freeze;
const statEntries=Object.keys(sundry);

const legacyParents={4:[1],5:[1],6:[2],13:[1],14:[3],7:[4],8:[4],9:[6],15:[13],16:[13],17:[13],18:[13],10:[7],11:[7],12:[7]};
const legacyLinks={
 strength:{15:[3,13],16:[14]},
 perception:{5:[2],13:[2],15:[13,14],16:[4],17:[6],18:[5]},
 endurance:{13:[3],14:[2],15:[4,13],16:[5],18:[13,14]},
 charisma:{6:[1],8:[6],13:[2],15:[13,14],16:[4],17:[5],18:[6]},
 intelligence:{5:[3],14:[2,3],16:[14,6],17:[5,6]},
 agility:{14:[2],16:[6],17:[14],18:[4,14]},
 luck:{13:[2,3],14:[2],17:[5],18:[6,14]}
};
const legacyParentIds=(stat,i)=>legacyLinks[stat][i]??legacyParents[i]??[];

// Five schools per letter. Each school links four real effects, not generic
// levels: the chosen focus and subsequent combinations shape its bonuses.
// Two numbers are shown for the schools with cross-branch prerequisites.
const schools={
 strength:[
 ['Sword Form',[7],[1,2,8,13]],
 ['Iron Guard',[8,6],[4,6,7,18]],
 ['Breachcraft',[15],[3,14,15,16]],
 ['Counterforce',[16,14],[5,7,17,18]],
 ['Arsenal',[18],[9,14,16,2]]
 ],
 perception:[
 ['Watchcraft',[7],[8,17,5,7]],
 ['Hunter Optics',[8,6],[2,3,9,18]],
 ['Marksman',[15],[4,6,13,14]],
 ['Foe Study',[16,14],[5,7,15,4]],
 ['Far Horizon',[18],[3,9,17,18]]
 ],
 endurance:[
 ['Trailcraft',[7],[1,2,3,13]],
 ['Body Temper',[8,6],[4,5,6,18]],
 ['Hearth Healing',[15],[6,7,9,15]],
 ['Watercraft',[16,14],[3,8,14,17]],
 ['Lean Season',[18],[2,5,16,18]]
 ],
 charisma:[
 ['Courtly Bonds',[7],[1,2,13,15]],
 ['Field Company',[8,6],[3,4,14,18]],
 ['Hearth Ward',[15],[4,7,17,18]],
 ['Public Esteem',[16,14],[2,9,15,16]],
 ['Mercy School',[18],['dose','instant',5,14]]
 ],
 intelligence:[
 ['Spell Economy',[7],[1,2,7,15]],
 ['Warder',[8,6],[5,14,8,'aid']],
 ['Battle Scholar',[15],[3,4,6,16]],
 ['Reservoir',[16,14],[7,9,13,18]],
 ['Astral Geometry',[18],[3,5,16,17]]
 ],
 agility:[
 ['Trail Step',[7],[1,4,5,13]],
 ['Footwork',[8,6],[2,3,7,18]],
 ['Tundra Path',[15],[1,15,16,9]],
 ['Strong Stride',[16,14],[6,8,14,4]],
 ['Close Escort',[18],[3,7,18,'wounded']]
 ],
 luck:[
 ['Fortune Wheel',[7],[1,2,4,14]],
 ['Last Chance',[8,6],[3,5,6,9]],
 ['Road Reward',[15],[7,16,14,13]],
 ['Risk Taker',[16,14],[3,8,9,15]],
 ['Long Odds',[18],[2,17,4,18]]
 ]
};
const newChannels={
 dose:Object.freeze({name:'Bandage Practice',effect:'bandageDose',amount:.08,description:'Increase the health restored by normal and instant bandages.'}),
 instant:Object.freeze({name:'Swift Dressing',effect:'instantDose',amount:.08,description:'Increase the health restored specifically by Instant Treatment.'}),
 aid:Object.freeze({name:'Companion Mending',effect:'healOther',amount:.09,description:'Increase the health restored by healing spells cast on other characters.'}),
 wounded:Object.freeze({name:'Wounded Footwork',effect:'walkingWounded',amount:.06,description:'Increase walking speed for 4 seconds after taking a hit.'})
};
const graphMemory=new Map();
const coreCatalog=Object.fromEntries(statEntries.map(stat=>{
 const rows=[...sundry[stat],...tierExtras[stat]];
 return [stat,freezeNodes(specialTierOrder.flatMap((ids,tier)=>ids.map((index,lane)=>{
  const r=rows[index-1];
  return Object.freeze({id:stat+'-'+index,stat,tier,lane,focus:null,name:r[0],effect:r[1],amount:r[2],
   requires:freezeNodes(legacyParentIds(stat,index).map(parent=>stat+'-'+parent)),
   cooldown:tier===3?r[3]:0,description:r.at(-1)});
 })))];
}));
const coreById=Object.assign(nullObject(),Object.fromEntries(Object.values(coreCatalog).flat().map(n=>[n.id,n])));
const schoolRanks=['School','Method','Practice','Specialty','Mastery'];
const crestNames=['Devotion','Versatility','Focus','Harmony'];
const bonusCaps=nullObject();
for(const n of [...Object.values(coreById),...Object.values(newChannels)])if(!n.cooldown&&n.amount>0)bonusCaps[n.effect]=n.amount*.7;
function channelFor(stat,i){return typeof i==='string'?newChannels[i]:coreById[stat+'-'+i];}
function nodeTitle(school,depth,path,channels){
 const route=path.map(i=>channels[i].name);
 if(depth===0)return school+' School';
 if(depth===1)return school+': '+route[0];
 if(depth===2)return school+': '+route.join(' + ')+' Practice';
 if(depth===3)return school+': '+route.join(' + ')+' Specialty';
 return school+': '+route.slice(0,3).join(' + ')+' '+crestNames[path[3]];
}
function nodeBonuses(depth,path,channels){
 // Later nodes offer more leverage, with a choice between concentrating on
 // one technique or blending two/three. The effect budget is fixed by depth
 // and never grows with the 1,000-node catalog.
 const [a=0,b=0,c=0,crest=0]=path,parts=new Map();
 const add=(slot,w)=>{const {effect,amount,name,description}=channels[slot];const prev=parts.get(effect);
  parts.set(effect,{effect,name,description,amount:(prev?.amount??0)+amount*w});};
 if(depth===0)add(0,.11);
 if(depth===1)add(a,.16);
 if(depth===2){add(a,.19);add(b,.12);}
 if(depth===3){add(a,.20);add(b,.10);add(c,.16);}
 if(depth===4){
  if(crest===0){add(c,.29);add(a,.14);add(b,.07);}
  if(crest===1){add(a,.19);add(b,.19);add(c,.19);}
  if(crest===2){add(b,.32);add(c,.11);add(a,.08);}
  if(crest===3){add(a,.34);add(b,.12);add(c,.12);}
 }
 return freezeNodes([...parts.values()].map(v=>Object.freeze({...v,amount:Math.round(v.amount*1e6)/1e6})));
}
function advancedNode(stat,school,group,depth,path,channels,requires){
 const id=stat+'-s'+(group+1)+(path.length?'-'+path.join('-'):'');
 const bonuses=nodeBonuses(depth,path,channels);
 return Object.freeze({id,stat,tier:4+depth,lane:group,focus:school,rankLabel:schoolRanks[depth],
  route:path.length?stat+'-s'+(group+1)+'-'+path[0]:null,
  name:nodeTitle(school,depth,path,channels),
  requires:freezeNodes([...new Set(requires)]),bonuses,
  effect:bonuses[0].effect,amount:bonuses[0].amount,cooldown:0,
  description:bonusDescription(bonuses,1)});
}
const schoolShapes={
 strength:[[4,4,4],[3,4,4],[4,4,4],[4,3,4],[4,4,3]],
 perception:[[4,3,4],[4,4,4],[3,3,4],[4,4,3],[4,3,3]],
 endurance:[[3,4,4],[4,4,4],[4,4,4],[3,4,3],[4,4,4]],
 charisma:[[4,3,4],[4,3,4],[4,4,3],[4,3,4],[4,4,3]],
 intelligence:[[4,4,4],[4,4,4],[4,4,4],[4,4,4],[4,4,4]],
 agility:[[4,4,4],[4,4,4],[3,4,3],[4,4,4],[3,4,3]],
 luck:[[4,4,3],[4,4,3],[4,4,3],[3,4,4],[4,4,4]]
};
const splitProfiles={
 // Offset rotates the joining technique; the boolean sets an outer rather
 // than an inner degree lane. Growth shapes are genuinely different graphs.
 strength:[1,true],perception:[2,false],endurance:[0,true],charisma:[3,false],
 intelligence:[1,false],agility:[2,true],luck:[3,true]
};
const reinforcedPrerequisites={
 'reinforced-strength':['strength-s2-0-0','endurance-s2-0-0'],
 'reinforced-perception':['perception-s1-0-0','intelligence-s5-0-0'],
 'reinforced-endurance':['endurance-s1-0-0','agility-s1-0-0'],
 'reinforced-charisma':['charisma-s2-0-0','strength-s1-0-0'],
 'reinforced-intelligence':['intelligence-s2-0-0','charisma-s5-0-0'],
 'reinforced-agility':['agility-s2-0-0','luck-s1-0-0'],
 'reinforced-luck':['luck-s5-0-0','perception-s3-0-0']
};
function reinforcedNode(stat){
 const id='reinforced-'+stat,skill=REINFORCED_SKILLS[id];
 return Object.freeze({id,stat,tier:7,lane:5,focus:'Reinforced Skills',rankLabel:'Confluence',
  route:null,name:skill.name,requires:freezeNodes(reinforcedPrerequisites[id]),
  otherStat:skill.other,effect:id,amount:0,cooldown:0,reinforced:true,reinforcedKey:id,
  skillCooldown:skill.cooldown,skillCost:skill.cost,description:skill.description});
}
function makeGraph(stat){
 const rows=[[],[],[],[],[]],index=Object.assign(nullObject(),Object.fromEntries(coreCatalog[stat].map(n=>[n.id,n]))),put=(depth,...params)=>{
  const node=advancedNode(stat,...params);rows[depth].push(node);index[node.id]=node;return node.id;};
 const specialties=[],[twist,outer]=splitProfiles[stat];
 for(const [group,[focus,anchors,channelIds]] of schools[stat].entries()){
  const channels=channelIds.map(i=>channelFor(stat,i)),prefix=stat+'-s'+(group+1);
  const [methods,degrees,variants]=schoolShapes[stat][group];
  const root=put(0,focus,group,0,[],channels,anchors.map(i=>stat+'-'+i));
  for(let a=0;a<methods;a++){
   const method=put(1,focus,group,1,[a],channels,[root]);
   const side=(a+1+(twist%(methods-1)))%methods;
   for(let b=0;b<degrees;b++){
    const joined=b===(outer?degrees-1:1)&&a!==(twist%methods);
    const degree=put(2,focus,group,2,[a,b],channels,joined?[method,prefix+'-'+side]:[method]);
    for(let c=0;c<variants;c++){
     const couple=(b+1+(twist%(degrees-1)))%degrees;
     const junction=c===(twist%variants)&&b===(outer?0:degrees-1);
     const specialty=put(3,focus,group,3,[a,b,c],channels,junction?[degree,prefix+'-'+a+'-'+couple]:[degree]);
     specialties.push({focus,group,a,b,c,channels,specialty,prefix,variants});
    }
   }
  }
 }
 const bridge=reinforcedNode(stat);
 rows[3].push(bridge);index[bridge.id]=bridge;
 // Different branching plans leave different room for the mastery forks.
 // Allocate the remaining nodes uniformly across specialties, preserving the
 // per-attribute cap without placing a concentration in the first school.
 const leaves=SPECIAL_NODES_PER_STAT-CORE_TREE_MAX-rows.flat().length;
 for(const [i,{focus,group,a,b,c,channels,specialty,prefix,variants}] of specialties.entries()){
  const count=Math.floor((i+1)*leaves/specialties.length)-Math.floor(i*leaves/specialties.length);
  for(let crest=0;crest<count;crest++){
   const link=prefix+'-'+a+'-'+b+'-'+((c+1+(twist%(variants-1)))%variants);
   put(4,focus,group,4,[a,b,c,crest],channels,crest===1||crest===3?[specialty,link]:[specialty]);
  }
 }
 return {nodes:freezeNodes([...coreCatalog[stat],...rows.flat()]),index};
}
function graph(stat){
 if(!Object.hasOwn(schools,stat))return null;
 if(!graphMemory.has(stat))graphMemory.set(stat,makeGraph(stat));
 return graphMemory.get(stat);
}
// Build the large catalogue on demand, no 7,000-node startup step.
export const SPECIAL_TREES=Object.freeze(Object.defineProperties({},Object.fromEntries(statEntries.map(stat=>[stat,
 {enumerable:true,get:()=>graph(stat).nodes}
]))));
export function specialNode(id){
 if(typeof id!=='string')return null;
 if(Object.hasOwn(coreById,id))return coreById[id];
 if(Object.hasOwn(reinforcedPrerequisites,id))return graph(id.slice(11)).index[id]??null;
 const hit=/^(strength|perception|endurance|charisma|intelligence|agility|luck)-s[1-5](?:-[0-3]){0,4}$/.exec(id);
 return hit?graph(hit[1]).index[id]??null:null;
}
export function specialRank(p,stat){const n=p?.stats?.[stat];return Number.isFinite(n)?Math.min(SPECIAL_MAX,Math.max(1,Math.floor(n))):1;}
// Keep older combat/gear balance: further investment chiefly funds perks.
export const legacySpecialRank=(p,stat)=>Math.min(10,specialRank(p,stat));
const specialCache=new WeakMap(),noSpecial=Object.freeze({}),lastTier=SPECIAL_TIER_COUNT-1;
function chosenSpecial(p){
 const ids=p?.specialPicks;if(!Array.isArray(ids))return noSpecial;
 let picks=specialCache.get(ids);
 if(!picks){
  const nodes=new Set(),effects=nullObject(),byStat=nullObject(),advanced=nullObject();
  for(const id of ids){
   const n=specialNode(id);if(!n||nodes.has(id))continue;
   nodes.add(id);const branch=byStat[n.stat]??={total:0,deepest:-1,counts:Array(lastTier+1).fill(0)};
   branch.total++;branch.counts[n.tier]++;branch.deepest=Math.max(branch.deepest,n.tier);
   if(n.bonuses)for(const row of n.bonuses){
    const v=advanced[row.effect]??={stat:n.stat,amount:0};
    v.amount=Math.min(bonusCaps[row.effect],v.amount+row.amount);
   }
   else if(!n.cooldown&&!n.reinforced)effects[n.effect]={stat:n.stat,amount:n.amount};
  }
  for(const [k,v] of Object.entries(advanced)){
   const legacy=effects[k];
   effects[k]={stat:v.stat,amount:(legacy?.amount??0)+v.amount};
  }
  picks={nodes,effects,byStat};specialCache.set(ids,picks);
 }
 return picks;
}
export function ownsSpecial(p,id){return chosenSpecial(p).nodes?.has(id)??false;}
export function specialBuff(p,key){const n=chosenSpecial(p).effects?.[key];return (n?n.amount*talentFactor(p,n.stat):0)+proceduralBuff(p,key);}
function branchState(p,stat){
 const state=chosenSpecial(p).byStat?.[stat],bank=Math.max(0,Math.floor(specialRank(p,stat)/5)-(state?.total??0)-proceduralSpent(p,stat));
 return {counts:state?.counts?.slice()??Array(lastTier+1).fill(0),bank,visibleTier:Math.min(lastTier,(state?.deepest??-1)+2)};
}
export function specialBranch(p,stat){return {nodes:graph(stat)?.nodes??[],...branchState(p,stat)};}
export function specialNodeState(p,n){
 if(typeof n==='string')n=specialNode(n);
 if(!n)return {owned:false,visible:false,available:false,missing:[]};
 const picks=chosenSpecial(p),track=picks.byStat?.[n.stat],bank=Math.floor(specialRank(p,n.stat)/5)-(track?.total??0)-proceduralSpent(p,n.stat),
  visibleTier=Math.min(lastTier,(track?.deepest??-1)+2),owned=picks.nodes?.has(n.id)??false;
 const missing=n.requires.filter(id=>!picks.nodes?.has(id));
 return {owned,visible:owned||n.tier<=visibleTier,available:!owned&&bank>0&&!missing.length,missing};
}
export function chooseSpecial(p,id){
 if(typeof id==='string'&&id.startsWith('ps:'))return proceduralChoose(p,id);
 const n=specialNode(id);if(!n)return 'Choose an upgrade from your SPECIAL tree.';
 const {owned,missing,available}=specialNodeState(p,n);
 if(owned)return 'You already know that upgrade.';
 if(missing.length)return 'Learn '+missing.map(parent=>specialNode(parent).name).join(' and ')+' first.';
 if(!available)return 'Earn another 5 ranks in that letter for a sub-point.';
 p.specialPicks=[...(Array.isArray(p.specialPicks)?p.specialPicks:[]),id];
 return null;
}
// Old saves need not have the newly connected parents for already-learned
// core perks. A transferred profile still must cover the old row gates and
// rank budget; every newly introduced node is replayed with full graph rules.
export function restoreSpecialPicks(p,ids){
 if(!Array.isArray(ids))return;
 const unique=[...new Set(ids)];
 const learnt=unique.map(specialNode).filter(Boolean);
 for(const stat of statEntries){
  const want=new Set(learnt.filter(n=>n.stat===stat).map(n=>n.id));
  if(!want.size)continue;
  const oldCounts=[0,0,0,0];
  for(const n of coreCatalog[stat]){
   if(!want.has(n.id)||n.tier&&!oldCounts[n.tier-1]||!branchState(p,stat).bank)continue;
   oldCounts[n.tier]++;p.specialPicks=[...(p.specialPicks??[]),n.id];
  }
 }
 // Recheck all newly connected nodes in a global topological traversal.
 // Independent stat ranks and saved order never bypass a foreign requirement.
 const extras=learnt.filter(n=>n.tier>=4).sort((a,b)=>a.tier-b.tier);
 for(const n of extras)chooseSpecial(p,n.id);
 // Replay purchase order and verify every generated prerequisite and budget.
 restoreProceduralPicks(p,unique);
}
function bonusDescription(rows,scale){
 const measure=(row)=>{
  const amount=row.amount*scale;
  if(row.effect==='walkingWounded')return 'Move '+talentNumber(amount*100)+'% faster for 4 seconds after taking a hit.';
  const match=row.description.match(/\d+(?:\.\d+)?%?/);
  if(match){
   const percent=match[0].endsWith('%'),n=talentNumber(amount*(percent?100:1));
   return row.description.replace(match[0],n+(percent?'%':''));
  }
  if(row.effect==='supplyGift')return 'Gifting wood or fiber to a resident earns '+talentNumber(amount)+' additional favor.';
  return row.description+' Bonus: '+talentNumber(amount*100)+'%.';
 };
 return rows.map(measure).join(' ');
}
export function equippedSpecial(p){
 return Array.from({length:3},(_,i)=>{const id=p?.specialSlots?.[i],n=specialNode(id);return n?.cooldown&&ownsSpecial(p,id)?id:null;});
}
export function assignSpecialSlot(p,id,slot){
 if(!Number.isInteger(slot)||slot<0||slot>2)return 'Choose a move slot from 1 to 3.';
 if(id!==null&&(!specialNode(id)?.cooldown||!ownsSpecial(p,id)))return 'Learn that final-tier move before equipping it.';
 const slots=equippedSpecial(p).map(i=>i===id?null:i);slots[slot]=id;p.specialSlots=slots;return null;
}

// One compact seed travels with each born character instead of a mutable
// array of percentages. The deterministic affinity roll is independent
// of age, assigned job, stats, equipment, or the current world clock.
const naturalBranches=Object.freeze(Object.keys(SPECIAL_TREES));
const naturalProfiles=new Map(),emptyNatural=Object.freeze(Object.create(null));
function talentMix(n){
 n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);return (n^(n>>>15))>>>0;
}
export function validNaturalTalent(seed){return Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff;}
export function naturalTalentSeed(seed,identity){
 const key=String(identity);
 let n=(seed>>>0)^0x4ac5825b;
 for(let i=0;i<key.length;i++)n=Math.imul(n^key.charCodeAt(i),16777619);
 return talentMix(n);
}
export function naturalTalents(p){
 const seed=p?.talentSeed;
 if(p?.homunculus||!validNaturalTalent(seed))return emptyNatural;
 let result=naturalProfiles.get(seed);
 if(!result){
  const keys=[...naturalBranches],perks=Object.create(null);
  let roll=seed;const next=()=>{roll=talentMix((roll+0x9e3779b9)>>>0);return roll/4294967296;};
  for(let j=keys.length-1;j>0;j--){const k=Math.floor(next()*(j+1));[keys[j],keys[k]]=[keys[k],keys[j]];}
  const intensity=6+Math.floor(next()*20);
  perks[keys[0]]=intensity;perks[keys[1]]=Math.max(3,Math.round(intensity*(.49+.32*next())));
  perks[keys[2]]=-intensity;perks[keys[3]]=-Math.max(3,Math.round(intensity*(.49+.32*next())));
  result=Object.freeze(perks);naturalProfiles.set(seed,result);
  if(naturalProfiles.size>1024)naturalProfiles.delete(naturalProfiles.keys().next().value);
 }
 return result;
}
export const talentFactor=(p,stat)=>validNaturalTalent(p?.talentSeed)?1+(naturalTalents(p)[stat]??0)/100:1;

// Active values live here so descriptions and simulation never disagree.
// Discrete counts, resource costs and cooldowns do not change. Duration
// moves scale duration while direct effects scale their reach and amount.
export function signatureValues(p,n){
 if(n.procedural)return n.values;
 const scale=talentFactor(p,n.stat),value=n.amount*scale;
 switch(n.effect){
 case 'quake':return {reach:value,damage:20*scale,delay:1.2*scale};
 case 'break':return {reach:value,damage:29*scale,drain:35*scale};
 case 'pin':return {reach:value,damage:16*scale,duration:5*scale};
 case 'burst':return {reach:value,damage:25*scale};
 case 'survey':return {radius:value,duration:value};
 case 'mark':return {reach:value,duration:9*scale};
 case 'renew':return {heal:value,stamina:55*scale};
 case 'mercy':return {reach:value,heal:25*scale};
 case 'rally':return {duration:value,stamina:35*scale};
 case 'spring':return {duration:value,mana:25*scale};
 case 'aegis':return {reach:value,ward:45*scale};
 case 'reversal':return {heal:value};
 default:return {duration:value};
 }
}
const talentNumber=v=>String(Math.round(v*1000)/1000);
export function specialDescription(p,n){
 if(n.reinforced||n.procedural)return n.description;
 if(n.bonuses)return bonusDescription(n.bonuses,talentFactor(p,n.stat));
 if(n.id===BANDAGE_AID_PERK||n.id===BANDAGE_INSTANT_PERK||talentFactor(p,n.stat)===1)return n.description;
 if(!n.cooldown){
  const v=n.amount*talentFactor(p,n.stat);
  if(n.effect==='sight'||n.effect==='nightSight')return 'Reveal '+talentNumber(v)+' extra tiles of fog '+(n.effect==='nightSight'?'at night.':'around you.');
  const sentence=n.description.replace(/(\d+(?:\.\d+)?)(%?)/,(total,base,sign)=>talentNumber(v*(sign?100:1))+sign);
  // Some unmodified text spells out values rather than using digits.
  return sentence===n.description&&!/\d/.test(n.description)?n.description+' Your bonus: '+talentNumber(v)+'.':sentence;
 }
 const v=signatureValues(p,n),f=talentNumber;
 switch(n.effect){
 case 'quake':return 'Deal '+f(v.damage)+' base damage to foes within '+f(v.reach)+' tiles and delay their next attacks by up to '+f(v.delay)+' seconds.';
 case 'break':return 'Sunder the nearest foe within '+f(v.reach)+' tiles in front of you, dealing '+f(v.damage)+' base damage and draining up to '+f(v.drain)+' guard stamina.';
 case 'survey':return 'Survey '+f(v.radius)+' extra tiles and retain the wider sight for '+f(v.duration)+' seconds.';
 case 'mark':return 'Mark the nearest foe in front of you within '+f(v.reach)+' tiles. All attackers deal 20% more damage to it for '+f(v.duration)+' seconds.';
 case 'pin':return 'Deal '+f(v.damage)+' base damage to up to three foes within '+f(v.reach)+' tiles in a forward cone and slow them for '+f(v.duration)+' seconds.';
 case 'renew':return 'Immediately restore '+f(v.heal)+' health and '+f(v.stamina)+' stamina.';
 case 'mercy':return 'Restore '+f(v.heal)+' health to yourself and injured allies within '+f(v.reach)+' tiles.';
 case 'rally':return 'Restore '+f(v.stamina)+' stamina and speed up yourself and nearby allies for '+f(v.duration)+' seconds.';
 case 'burst':return 'Spend 20 mana to deal '+f(v.damage)+' base fire damage to foes within '+f(v.reach)+' tiles.';
 case 'spring':return 'Restore '+f(v.mana)+' mana now and triple mana regeneration for '+f(v.duration)+' seconds.';
 case 'aegis':return 'Give yourself and allies within '+f(v.reach)+' tiles projectile wards worth at least '+f(v.ward)+' damage.';
 case 'reversal':return 'Restore '+f(v.heal)+' health and reset all seven original SPECIAL move cooldowns.';
 default:return n.description.replace(/\b\d+(?:\.\d+)?(?= seconds)/,f(v.duration));
 }
}
