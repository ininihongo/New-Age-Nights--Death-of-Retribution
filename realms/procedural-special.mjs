import {SUBCLASSES} from './subclass-catalog.mjs';
import {naturalTalents} from './special-tree.mjs';

// Authoritative identifiers encode the complete route. No client supplied seed,
// coordinate, magnitude or prerequisite is ever accepted by a purchase.
export const PROCEDURAL_STATS=Object.freeze(['strength','perception','endurance','charisma','intelligence','agility','luck']);
export const PROCEDURAL_ELEMENTS=Object.freeze(['E','A','F','W']);
export const SPECIAL_TUTORIAL='Earn one sub-point for every five ranks in a letter. Select a hex to inspect it; select again or press Learn to spend a point. Choose four of eight small upgrades to complete a medium hex. The other four lock, and 1–3 further branches appear. Percent mastery strengthens your chosen upgrades; flat and conditional mastery grant lasting bonuses, and skill mastery unlocks a usable technique in Skills. Deeper branches combine more effects and may require another SPECIAL attribute, a nearby companion, equipment or an owned animal. Each revealed branch keeps its identity. From tier 4, certain branches can reveal rare necromantic rites, some powered by another necromancer’s paid concord. Assign learned moves to a hotbar; variants of the same technique share recovery. Stacking bonuses taper at high investment, so spread your choices for more variety. Class gates unlock a separate tree with four elemental options per ability.';
const letters='SPECIAL';
const classes=new Map(SUBCLASSES.map(c=>[c.id,c]));
const abilities=new Map(SUBCLASSES.flatMap(c=>c.abilities.map(a=>[a.id,{ability:a,klass:c}])));
const byStat=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,SUBCLASSES.filter(c=>c.stat===s||c.alternatives?.includes(s))]));
// Every entry describes an effect used by the realm authority, not a cosmetic
// label. Percentage bonuses are additive modifiers to the stated base rate.
const effects={
 melee:[.005,'Iron Grip','pp',v=>'Deal '+v+' more melee damage.'],
 doorForce:[.012,'Battering Hand','pp',v=>'Deal '+v+' more damage to doors with melee strikes.'],
 fortForce:[.010,'Siege Strength','pp',v=>'Deal '+v+' more melee damage to fortifications.'],
 meleeFresh:[.006,'Fresh Steel','pp',v=>'Deal '+v+' more melee damage while above 85% health.'],
 meleeLow:[.008,'Finishing Force','pp',v=>'Deal '+v+' more melee damage to enemies below half health.'],
 meleeHurt:[.008,'Wounded Fury','pp',v=>'Deal '+v+' more melee damage while below half health.'],
 axeForce:[.008,'Axe Mastery','pp',v=>'Deal '+v+' more damage with axes.'],
 meleeArmor:[.006,'Steady Posture','pp',v=>'Reduce incoming melee damage by '+v+'.'],
 meleeEffort:[.007,'Balanced Swing','pp',v=>'Melee swings consume '+v+' less stamina.'],
 impactEffort:[.008,'Strong Guard','pp',v=>'Successful blocks consume '+v+' less stamina from impacts.'],
 fullTempo:[.007,'Hammer Rhythm','pp',v=>'Recover '+v+' faster after melee attacks while above 75 stamina.'],
 meleeReprisal:[.008,'Reprisal','pp',v=>'Deal '+v+' more melee damage for four seconds after taking a hit.'],
 sight:[1,'Keen Eyes','tiles',v=>'Reveal terrain up to '+v+' farther around you.'],
 nightSight:[1,'Twilight Sight','tiles',v=>'Reveal terrain up to '+v+' farther at night.'],
 range:[.005,'Long Aim','pp',v=>'Extend ranged weapon reach by '+v+'.'],
 rangedStill:[.006,'Patient Aim','pp',v=>'Deal '+v+' more ranged damage while standing still.'],
 rangedClose:[.006,'Close Aim','pp',v=>'Deal '+v+' more ranged damage within three tiles.'],
 rangedFar:[.008,'Far Shot','pp',v=>'Deal '+v+' more ranged damage at five tiles or farther.'],
 boltForce:[.006,'Bolt Reader','pp',v=>'Deal '+v+' more damage with crossbows.'],
 highShot:[.007,'High Ground','pp',v=>'Deal '+v+' more ranged damage from higher terrain or an upper floor.'],
 rangedArmor:[.006,'Arrow Sense','pp',v=>'Reduce incoming ranged damage by '+v+'.'],
 rangedTempo:[.006,'Swift Reload','pp',v=>'Recover '+v+' faster after ranged attacks.'],
 opening:[.008,'Gap Finder','pp',v=>'Deal '+v+' more attack damage against enemies at 80% health or higher.'],
 eyeTime:[1,'Long Vigil','sec',v=>'Eagle Eye lasts '+v+' longer.'],
 mend:[.025,'Natural Recovery','HP/sec',v=>'Recover '+v+' when above 40 food and water and not hurt for five seconds.'],
 bedHeal:[.10,'Restful Sleep','HP/sec',v=>'Recover '+v+' extra while settled in a bed.'],
 stillRegen:[.008,'Slow Breathing','pp',v=>'Recover '+v+' more stamina while stationary.'],
 foodValue:[.01,'Hardy Digestion','pp',v=>'Food restores '+v+' more hunger.'],
 waterValue:[.01,'Efficient Hydration','pp',v=>'Drinks restore '+v+' more thirst.'],
 emptyRegen:[.012,'Reserve Breath','pp',v=>'Recover '+v+' more stamina while below 20 stamina.'],
 drinkTired:[.01,'Restorative Water','pp',v=>'Drinks restore '+v+' more thirst while below 40 stamina.'],
 starveStamina:[.01,'Survival Instinct','pp',v=>'Regenerate '+v+' more stamina when starving or dehydrated.'],
 hunger:[.008,'Field Rations','pp',v=>'Hunger builds '+v+' more slowly.'],
 thirst:[.008,'Water Discipline','pp',v=>'Thirst builds '+v+' more slowly.'],
 sprintEffort:[.006,'Deep Lungs','pp',v=>'Sprinting consumes '+v+' less stamina.'],
 gift:[1,'Gift of Rapport','favor',v=>'Personal gifts earn '+v+' extra favor.'],
 questFavor:[1,'Trusted Confidant','favor',v=>'Completing a resident’s quest earns '+v+' extra favor.'],
 companyRegen:[.006,'Warm Presence','pp',v=>'Recover '+v+' more mana near an allied companion within six tiles.'],
 companyStamina:[.008,'Field Fellowship','pp',v=>'Recover '+v+' more stamina near an allied companion within six tiles.'],
 companyArmor:[.005,'Shared Resolve','pp',v=>'Take '+v+' less attack damage near an allied companion within six tiles.'],
 companyMend:[.04,'Companion Care','HP/sec',v=>'Recover '+v+' extra near an allied companion while well fed and not recently hurt.'],
 supplyGift:[1,'Common Cause','favor',v=>'Gifts of wood or fiber earn '+v+' extra favor.'],
 rallyDamage:[.006,'Stand Together','pp',v=>'Deal '+v+' more attack damage while rallied.'],
 rallyTime:[.3,'Resonant Rally','sec',v=>'The classic Rally lasts '+v+' longer.'],
 lowFavorQuest:[1,'Earned Esteem','favor',v=>'Earn '+v+' extra favor from a resident’s quest when their favor is below 35.'],
 lowFavorGift:[1,'Hard-Won Trust','favor',v=>'Gifts earn '+v+' extra favor while a resident’s favor is below 25.'],
 favoriteGift:[1,'Generous Host','favor',v=>'A resident’s favorite gift earns '+v+' additional favor.'],
 manaRegen:[.005,'Clear Mind','pp',v=>'Regenerate '+v+' more mana when not channeling.'],
 magic:[.005,'Spellcraft','pp',v=>'Deal '+v+' more magic attack damage.'],
 magicRange:[.008,'Long Channel','pp',v=>'Extend offensive spell projectile reach by '+v+'.'],
 ward:[.008,'Ward Stitching','pp',v=>'Shield spells absorb '+v+' more damage.'],
 fire:[.008,'Tempered Flame','pp',v=>'Deal '+v+' more fire spell damage.'],
 manaLow:[.01,'Deep Focus','pp',v=>'Regenerate '+v+' more mana while below 30 mana.'],
 healSelf:[.01,'Mending Formula','pp',v=>'Your self-targeted healing spell restores '+v+' more health.'],
 magicDamage:[.006,'Elemental Power','pp',v=>'Increase elemental channeling power by '+v+'.'],
 manaEffort:[.006,'Economical Casting','pp',v=>'Spells consume '+v+' less mana.'],
 indoorMana:[.008,'Quiet Study','pp',v=>'Regenerate '+v+' more mana indoors.'],
 magicTempo:[.007,'Measured Casting','pp',v=>'Recover '+v+' faster after magic attacks.'],
 lowManaCost:[.008,'Last Incantation','pp',v=>'Spells consume '+v+' less mana while below 35 mana.'],
 walk:[.003,'Light Foot','pp',v=>'Walk '+v+' faster.'],
 walkRegen:[.006,'Paced Stride','pp',v=>'Recover '+v+' more stamina while walking, not sprinting.'],
 guardWalk:[.005,'Guarded Steps','pp',v=>'Move '+v+' faster while blocking.'],
 roadMove:[.004,'Trail Runner','pp',v=>'Move '+v+' faster on roads.'],
 wildMove:[.004,'Wilderness Step','pp',v=>'Move '+v+' faster off roads.'],
 forestFeet:[.006,'Woodland Feet','pp',v=>'Move '+v+' faster in forests.'],
 snowFeet:[.006,'Surefooted','pp',v=>'Move '+v+' faster on snow-covered land.'],
 riverFeet:[.006,'Ford Runner','pp',v=>'Move '+v+' faster when crossing rivers off bridges.'],
 guardEffort:[.008,'Relaxed Guard','pp',v=>'Holding your guard continuously consumes '+v+' less stamina.'],
 guardRegen:[.008,'Guard Recovery','pp',v=>'Recover '+v+' more stamina for four seconds after blocking a hit.'],
 walkingWounded:[.006,'Unbroken Stride','pp',v=>'Move '+v+' faster for four seconds after taking damage.'],
 fleetTime:[.6,'Fleet-footed','sec',v=>'Fleet Step lasts '+v+' longer.'],
 xp:[.004,'Lucky Lessons','pp',v=>'Gain '+v+' more experience.'],
 killXP:[.006,'Hard Lesson','pp',v=>'Gain '+v+' more experience for personally defeating hostiles.'],
 lootGold:[.005,'Lucky Find','chance',v=>'Each hostile you defeat has a '+v+' chance to drop one extra gold.'],
 goldEcho:[.005,'Glint of Gold','chance',v=>'Each hostile you defeat has a separate '+v+' chance to drop one extra gold.'],
 staminaOnKill:[.15,'Lucky Break','stamina',v=>'Recover '+v+' after defeating a hostile.'],
 critical:[.004,'Fortune Favors','mult',v=>'Add '+v+' to your critical-hit damage multiplier.'],
 luckRegen:[.008,'Turn of Chance','pp',v=>'Recover '+v+' more stamina while a Fortune critical is ready.'],
 luckyDrink:[.01,'Lucky Draught','pp',v=>'Drinks restore '+v+' more thirst while a Fortune critical is ready.'],
 fortuneArmor:[.006,'Narrow Escape','pp',v=>'Take '+v+' less attack damage while a Fortune critical is ready.'],
 dangerArmor:[.006,'Silver Lining','pp',v=>'Take '+v+' less attack damage below 30% of maximum health.'],
 finish:[.008,'Scrappy Finish','pp',v=>'Deal '+v+' more attack damage to enemies below 25% health.'],
 fortuneTime:[.8,'Fortune Held','sec',v=>'Fortune stays ready '+v+' longer.'],
 bondCalm:[.08,'Herdkeeper’s Patience','pp',v=>'Owned animals within six tiles reassess danger '+v+' sooner while fleeing; they still flee real threats.'],
 joinery:[.04,'Swift Joinery','pp',v=>'Reduce the duration of wooden workshop batches by '+v+'. Ingredients are unchanged.'],
 deathCovenant:[.06,'Death’s Covenant','chance',v=>'When a nearby party companion would die to an attack, spend 20 mana for a '+v+' chance to save them at 1 health. One attempt per 90 realm seconds, successful or not.'],
 companionGuard:[.025,'Companion’s Last Stand','pp',v=>'Reduce attack damage taken by a nearby party companion below 25% health by '+v+' at a cost of 6 stamina per triggering hit.'],
 maxHpFlat:[1,'Vitality','HP',v=>'Increase maximum health by '+v+'.'],
 maxStaminaFlat:[1,'Stamina Reserve','stamina',v=>'Increase maximum stamina by '+v+'.'],
 maxManaFlat:[1,'Mana Reserve','mana',v=>'Increase maximum mana by '+v+'.'],
 maxFoodFlat:[1,'Nutrition Reserve','food',v=>'Increase maximum food capacity by '+v+'.'],
 maxWaterFlat:[1,'Hydration Reserve','water',v=>'Increase maximum water capacity by '+v+'.']
};
const pools={
 strength:['melee','doorForce','fortForce','meleeFresh','meleeLow','meleeHurt','axeForce','meleeArmor','meleeEffort','impactEffort','fullTempo','meleeReprisal','maxHpFlat','maxStaminaFlat'],
 perception:['sight','nightSight','range','rangedStill','rangedClose','rangedFar','boltForce','highShot','rangedArmor','rangedTempo','opening','eyeTime'],
 endurance:['mend','bedHeal','stillRegen','foodValue','waterValue','emptyRegen','drinkTired','starveStamina','hunger','thirst','sprintEffort','maxHpFlat','maxStaminaFlat','maxFoodFlat','maxWaterFlat'],
 charisma:['gift','questFavor','companyRegen','companyStamina','companyArmor','supplyGift','rallyDamage','rallyTime','lowFavorQuest','lowFavorGift','favoriteGift','companyMend','bondCalm','companionGuard'],
 intelligence:['manaRegen','magic','magicRange','ward','fire','manaLow','healSelf','magicDamage','manaEffort','indoorMana','magicTempo','lowManaCost','maxManaFlat','joinery'],
 agility:['walk','walkRegen','guardWalk','roadMove','wildMove','forestFeet','snowFeet','riverFeet','guardEffort','guardRegen','walkingWounded','fleetTime','maxStaminaFlat'],
 luck:['xp','killXP','lootGold','goldEcho','staminaOnKill','critical','luckRegen','luckyDrink','fortuneArmor','dangerArmor','finish','fortuneTime','maxHpFlat']
};
const flatMasteries={
 strength:[['maxHpFlat',3,6],['maxStaminaFlat',3,6]],
 perception:[['sight',1,2],['nightSight',1,3],['eyeTime',2,5]],
 endurance:[['maxHpFlat',3,7],['maxStaminaFlat',3,7],['maxFoodFlat',3,6],['maxWaterFlat',3,6],['mend',.15,.35],['bedHeal',.3,.65]],
 charisma:[['gift',1,3],['questFavor',1,3],['favoriteGift',1,3],['rallyTime',2,5],['companyMend',.15,.35]],
 intelligence:[['maxManaFlat',4,8],['maxHpFlat',2,4]],
 agility:[['maxStaminaFlat',3,6],['fleetTime',2,5]],
 luck:[['staminaOnKill',1,3],['fortuneTime',2,5],['maxHpFlat',2,5],['maxStaminaFlat',2,5]]
};
const rootDescriptions={
 strength:'Strength powers strength-based weapons and grants Mighty Blow at rank 4. Its branches favor melee damage, stamina efficiency, defense and powerful close-range techniques.',
 perception:'Perception helps you chart more terrain and powers perception-based weapons. Eagle Eye unlocks at rank 4. Its branches improve sight, ranged damage, reach and defense.',
 endurance:'Endurance powers endurance-based weapons and improves survival. At rank 4 you use food and water more slowly and unlock Second Wind. Its branches improve recovery, reserves and resilience.',
 charisma:'Charisma unlocks Rally at rank 4. Its branches improve relations with residents, cooperation, treatment and support for companions.',
 intelligence:'Intelligence powers magic weapons, healing and wards. Arcane Surge unlocks at rank 4. Its branches improve mana, elemental attacks, recovery and protection.',
 agility:'Agility helps movement and powers agility-based weapons. Fleet Step unlocks at rank 4. Its branches improve traversal, stamina management and evasion.',
 luck:'Luck unlocks Fortune at rank 4. Its branches improve experience, fortunate criticals, loot chances and emergency recovery.'
};
// Template effects are the real signature-move mechanics. The hero and
// route determine the template, strength, duration/reach and recovery time.
// Composable operations use a closed vocabulary shared by the authority.
// The payload is generated by the same deterministic route, never by the client.
// Each row: verb/noun, operation type, magnitude low/high, duration low/high.
const round=(v,d=2)=>Math.round(v*10**d)/10**d,roll=(min,max,r)=>Math.round(min+(max-min)*r);
const primitives={
 strike:['Strike','melee',12,23], sundering:['Sunder','drain',14,28], shock:['Earthshock','area',10,18],
 shot:['Arrow','ranged',10,20], pin:['Pinning','pin',8,15,3,6], mark:['Mark','mark',0,0,5,10],
 blaze:['Ember','fire',12,24], sight:['Farwatch','survey',4,9,5,10],
 heal:['Renewal','heal',10,24], breath:['Breath','stamina',12,29], spring:['Wellspring','mana',10,24],
 ward:['Aegis','ward',14,32], stone:['Bulwark','stone',0,0,4,8], fury:['Fury','fury',0,0,4,9],
 march:['March','march',0,0,6,12], banner:['Courage','banner',0,0,5,10], rally:['Rally','rally',0,0,5,10],
 wind:['Stride','wind',0,0,3,7], evade:['Evasion','evade',0,0,3,7], dance:['Flurry','dance',0,0,3,7],
 dice:['Fortune','dice',0,0,4,8], borrow:['Survival','borrow',0,0,4,8],
 herd:['Herd Call','herd',0,0], care:['Herd Mending','animalHeal',8,18]
};
const activePools={
 strength:['strike','sundering','shock','fury','stone','breath','ward','dance'],
 perception:['shot','pin','mark','sight','evade','breath','wind','ward'],
 endurance:['heal','breath','stone','march','ward','borrow','wind'],
 charisma:['heal','breath','ward','banner','rally','stone','herd','care'],
 intelligence:['blaze','spring','ward','heal','sight','mark','stone'],
 agility:['wind','evade','dance','breath','strike','mark','march'],
 luck:['dice','borrow','heal','breath','evade','mark','ward','wind']
};
const conditionalPools={
 strength:['meleeFresh','meleeLow','meleeHurt','meleeReprisal','fullTempo','impactEffort'],
 perception:['nightSight','rangedStill','rangedClose','rangedFar','highShot','opening'],
 endurance:['mend','bedHeal','stillRegen','emptyRegen','drinkTired','starveStamina'],
 charisma:['companyRegen','companyStamina','companyArmor','companyMend','lowFavorQuest','favoriteGift','bondCalm','companionGuard'],
 intelligence:['manaLow','indoorMana','lowManaCost','fire','joinery','healSelf'],
 agility:['roadMove','wildMove','forestFeet','snowFeet','riverFeet','guardRegen','walkingWounded'],
 luck:['luckRegen','luckyDrink','fortuneArmor','dangerArmor','finish','staminaOnKill']
};
const hostileOps=new Set(['melee','drain','area','ranged','pin','mark','fire']);
const supportOps=new Set(['heal','stamina','ward','stone','fury','banner','rally','evade']);
const animalOps=new Set(['herd','animalHeal']);
const kindName={self:'Self',companion:'Companion',party:'Party',animal:'Owned animal',foe:'Hostile'};
const contextName={companion:'Shared',party:'Fellowship',animal:'Herdkeeper’s',self:'Personal',foe:'Hunter’s'};
const tierName=['','Apprentice','Practiced','Veteran','Master','Exalted'];
const statShort={strength:'S',perception:'P',endurance:'E',charisma:'C',intelligence:'I',agility:'A',luck:'L'};
function routeLabel(n){return statShort[n.stat]+n.path.split('').map(c=>Number(c)+1).join('.');}
function ancestryTag(n,counts){
 if(!n.path||n.path.length===1)return '';
 // Immediate mastered ancestor is immutable. Its four selected small hexes
 // influence every child without rerolling neighbors when an unrelated rank rises.
 const prev=counts?.get(mediumId(n.stat,n.path.slice(0,-1)));
 return prev&&prev.size===4?'/parent-'+[...prev].sort().join(''):'';
}
function requirementText(r){
 if(!r)return '';
 if(r.kind==='rank')return title(r.stat)+' '+r.rank;
 if(r.kind==='companion')return 'a living party companion within '+r.reach+' tiles';
 if(r.kind==='shield')return 'a nearby party companion holding a shield';
 if(r.kind==='crook')return 'a shepherd’s crook in both hands and a calm owned animal nearby';
 if(r.kind==='weapon')return 'an equipped '+r.line+' weapon (its reach limits the attack)';
 if(r.kind==='lowHealth')return 'below 50% maximum health';
 if(r.kind==='necromancer')return 'another living trained necromancer in your party within four tiles';
 if(r.kind==='concord')return 'an active, paid concord offered by a nearby allied necromancer';
 return '';
}
function operationText(o){
 const target=o.target==='self'?'yourself':o.target==='party'?'you and up to four nearby party companions':o.target==='companion'?'the nearest living party companion':o.target==='animal'?'up to four eligible owned animals':'a hostile';
 const time=o.duration?' for '+o.duration+' realm seconds':'';
 const reach=o.reach?' within '+o.reach+' tiles':'';
 switch(o.op){
 case 'melee':return 'Deal '+o.amount+' base melee damage to a foe'+reach+' in front of you.';
 case 'drain':return 'Deal '+o.amount+' base melee damage and drain '+o.drain+' guard stamina from a foe'+reach+' in front of you.';
 case 'area':return 'Deal '+o.amount+' base melee damage to up to four foes'+reach+'.';
 case 'ranged':return 'Fire a physical projectile at a foe'+reach+' in front of you for '+o.amount+' base ranged damage. Consumes ammunition.';
 case 'pin':return 'Fire physical projectiles at up to three foes'+reach+' in a forward cone for '+o.amount+' base ranged damage each. On a damaging hit, slow the target by 25%'+time+'. Consumes ammunition per shot.';
 case 'mark':return 'Mark a foe'+reach+' in front of you to take 20% more attack damage'+time+'.';
 case 'fire':return 'Deal '+o.amount+' base fire damage to up to four foes'+reach+'.';
 case 'survey':return 'Reveal '+o.amount+' extra tiles around yourself'+time+'.';
 case 'heal':return 'Restore '+o.amount+' health to '+target+'.';
 case 'stamina':return 'Restore '+o.amount+' stamina to '+target+'.';
 case 'mana':return 'Restore '+o.amount+' mana to yourself.';
 case 'ward':return 'Give '+target+' a '+o.amount+'-point projectile ward.';
 case 'stone':return 'Reduce attack damage to '+target+' by 45%'+time+'.';
 case 'fury':return 'Give '+target+' 30% more melee damage and 20% faster melee recovery'+time+'.';
 case 'march':return 'Reduce sprint stamina drain by 45% and hunger/thirst buildup by 50% for '+target+time+'.';
 case 'banner':return 'Grant '+target+' 20% more attack damage'+time+'.';
 case 'rally':return 'Hasten '+target+' by 35%'+time+'.';
 case 'wind':return 'Increase movement speed of '+target+' by 30%'+time+'.';
 case 'evade':return 'Reduce ranged damage to '+target+' by 55%'+time+'.';
 case 'dance':return 'Increase melee recovery by 35% and reduce swing stamina cost by 30% for '+target+time+'.';
 case 'dice':return 'Make your next three weapon attacks critical hits'+time+'.';
 case 'borrow':return 'Survive one otherwise fatal attack at one health'+time+'.';
 case 'herd':return 'Call your calm owned animals to follow your crook using the normal herd command.';
 case 'animalHeal':return 'Restore '+o.amount+' health to '+target+reach+' (not sick or injured treatment).';
 }
}
function composeSkill(seed,n,tag){
 const affinity=naturalTalents({talentSeed:seed}),tier=n.path.length,scale=(1+Math.min(.35,Math.log2(tier)*.08))*(1+(affinity[n.stat]??0)/200),random=k=>noise(tag+'/'+k),pick=(list,k)=>list[hash(tag+'/'+k)%list.length];
 const pool=activePools[n.stat],primary=pick(pool,'primary'),keys=[primary];
 const maxOps=tier===1?1:tier<=3?2:3;
 // One direct attack at most; do not combine multiple offensive strikes,
 // self mana generation with mana-cost fire, or animal commands with combat.
 for(let i=1;i<maxOps;i++){
  if(random('extra/'+i)<.18)continue;
  const first=primitives[primary][1];
  const options=pool.filter(k=>!keys.includes(k)&&!hostileOps.has(primitives[k][1])&&!animalOps.has(primitives[k][1])&&
    !animalOps.has(first)&&!['dice','borrow'].includes(primitives[k][1])&&!(first==='fire'&&primitives[k][1]==='mana'));
  if(options.length)keys.push(pick(options,'effect/'+i));
 }
 const first=primitives[primary][1],animal=animalOps.has(first),offensive=hostileOps.has(first);
 const requirements=[];
 if(animal)requirements.push({kind:'crook'});
 else if(['melee','drain','area','ranged','pin'].includes(first))requirements.push({kind:'weapon',line:['ranged','pin'].includes(first)?'ranged':'melee'});
 const companion=!animal&&supportOps.has(first)&&(n.stat==='charisma'?random('target')<.78:random('target')<.24);
 const target=animal?'animal':offensive?'foe':companion?(tier>1&&random('group')>.48?'party':'companion'):'self';
 if(companion)requirements.push({kind:first==='ward'&&random('shield')<.4?'shield':'companion',reach:6});
 if(tier>1&&random('cross')>.25){
  const others=PROCEDURAL_STATS.filter(q=>q!==n.stat),favored=others.filter(q=>(affinity[q]??0)>0),stat=pick(favored.length&&random('affinity')>.35?favored:others,'attribute');
  requirements.push({kind:'rank',stat,rank:Math.min(200,5+tier*5+roll(0,5,random('rank')))});
 }
 if(!animal&&n.stat==='luck'&&random('desperate')>.8)requirements.push({kind:'lowHealth'});
 const ops=keys.map((key,i)=>{
  const [noun,op,lo,hi,dlo,dhi]=primitives[key],t=hostileOps.has(op)?'foe':animalOps.has(op)?'animal':supportOps.has(op)&&companion?target:'self';
  const strength=scale/Math.sqrt(keys.length)/(t==='party'?1.23:1);
  const amount=Math.max(0,Math.round(roll(lo,hi,random('power/'+i))*strength));
  const duration=dlo?Math.max(2,Math.round(roll(dlo,dhi,random('duration/'+i))*strength)):0;
  const reach=op==='herd'?8:op==='animalHeal'?6:['melee','drain'].includes(op)?1.8:['area','fire'].includes(op)?round(2.2+random('reach/'+i),1):['ranged','pin','mark'].includes(op)?roll(4,7,random('reach/'+i)):['party','companion'].includes(t)?6:0;
  return {key,op,target:t,amount,duration,reach,...(op==='drain'?{drain:roll(12,24,random('drain'))}:{})};
 });
 const cost=ops.some(o=>o.op==='fire')?20:0, staminaCost=animal?6:ops.some(o=>o.op==='mana')?8:roll(3,7,random('stamina'))+2*(ops.length-1);
 const cooldown=roll(25,42,random('recovery'))+ops.length*5+Math.min(15,tier);
 const epithet=requirements.some(r=>r.kind==='shield')?'Shieldbound':requirements.some(r=>r.kind==='lowHealth')?'Desperate':contextName[target]??'';
 const noun=ops.map(o=>primitives[o.key][0]).join(' & ');
 const prefix=tier===1?epithet:(pick(['','Tempered','Resolute',tierName[Math.min(5,tier)]],'epithet')+' '+epithet).trim();
 const name=(prefix+' '+noun).trim()+' · '+routeLabel(n);
 const description=ops.map(operationText).join(' ')+' Requires '+requirements.map(requirementText).filter(Boolean).concat(staminaCost+' stamina'+(cost?' and '+cost+' base mana':'')).join('; ')+'.';
 return {id:n.id,stat:n.stat,name,effect:'composition',values:{duration:Math.max(...ops.map(o=>o.duration),1)},amount:1,cooldown,clockId:'procedural-'+n.stat,procedural:true,tier,ops,requirements,cost,staminaCost,description};
}
const statSet=new Set(PROCEDURAL_STATS);
const emptyPicks=Object.freeze([]);
const cache=new WeakMap();
const rootId=s=>'ps:'+s;
const mediumId=(s,path)=>rootId(s)+':'+path;
const gateId=(s,c)=>rootId(s)+':g'+c;
const elementId=(s,a,l)=>rootId(s)+':'+a+':'+l;
const flatId=(medium,i)=>medium+':f'+i;
function hash(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
// Interpolated gradient noise with stable coordinates. Route identity selects
// the sample; its value changes branch shape and percentage but never at runtime.
function noise(t){const x=(hash(t+'/axis')/4294967296)*4096,i=Math.floor(x),f=x-i,w=f*f*(3-2*f),a=hash(t+'/l/'+i)/4294967296,b=hash(t+'/r/'+(i+1))/4294967296;return a+(b-a)*w;}
// Each hero has a stable, private procedural topology. Zero is always a
// continuation so all class gates remain discoverable; other children are
// generated from the authoritative talent seed, attribute and full route.
const treeSeed=p=>Number.isInteger(p?.talentSeed)?p.talentSeed>>>0:0;
function childPaths(seed,stat,path){
 const count=1+Math.floor(hash(seed+'/'+stat+'/'+path+'/fork')/4294967296*3);
 return Array.from({length:count},(_,i)=>path+i);
}
function validEdge(seed,stat,path){
 return childPaths(seed,stat,path.slice(0,-1)).includes(path);
}
function gateRoute(stat,klass){const i=byStat[stat]?.indexOf(klass)??-1;return i<0?null:'0'.repeat(i+1);}
function parse(id){
 if(typeof id!=='string'||!id.startsWith('ps:'))return null;
 const parts=id.split(':');if(parts.length<2||parts.length>4||!statSet.has(parts[1]))return null;
 const [,stat,code,point]=parts;
 if(parts.length===2)return {stat,kind:'root',id};
 if(/^[012]+$/.test(code)){
  if(point!=null&&!/^f[0-7]$/.test(point))return null;
  return {stat,kind:point?'flat':'medium',path:code,medium:mediumId(stat,code),slot:point?+point[1]:null,id};
 }
 if(code.startsWith('g')){
  const klass=classes.get(code.slice(1));if(!klass||!(byStat[stat]?.includes(klass))||point!=null&&!/^f[0-7]$/.test(point))return null;
  return {stat,kind:point?'flat':'class',klass,medium:gateId(stat,klass.id),slot:point?+point[1]:null,id};
 }
 const found=abilities.get(code);if(!found||!byStat[stat]?.includes(found.klass)||point!=null&&!PROCEDURAL_ELEMENTS.includes(point))return null;
 return {stat,kind:point?'element':'ability',...found,element:point??null,id};
}
export function isProceduralPick(id){const n=parse(id);return n?.kind==='flat'||n?.kind==='element';}
function authority(p){
 const picks=Array.isArray(p?.specialPicks)?p.specialPicks:emptyPicks;
 const seed=treeSeed(p);let a=cache.get(picks);if(a?.seed===seed)return a;
 const counts=new Map(),elementSets=new Map(),gateStats=new Map(),gateBinding=new Map(),spent=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,0])),generated=Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,0])),owned=new Set();
 for(const id of picks){if(owned.has(id))continue;const n=parse(id);
  if(!n){const stat=typeof id==='string'&&(id.match(/^(?:reinforced-)?(strength|perception|endurance|charisma|intelligence|agility|luck)-?/)??[])[1];if(stat){spent[stat]++;owned.add(id);}continue;}
  if(n.kind==='flat'){
   if(n.path&&!validEdge(seed,n.stat,n.path))continue;
   const set=counts.get(n.medium)??new Set();if(set.size>=4)continue;
   if(n.path&&n.path.length>1&&(counts.get(mediumId(n.stat,n.path.slice(0,-1)))?.size??0)!==4)continue;
   if(n.klass){if((counts.get(mediumId(n.stat,gateRoute(n.stat,n.klass)))?.size??0)!==4||gateBinding.has(n.klass.id)&&gateBinding.get(n.klass.id)!==n.stat)continue;gateBinding.set(n.klass.id,n.stat);}
   set.add(n.slot);counts.set(n.medium,set);owned.add(id);spent[n.stat]++;generated[n.stat]++;
   if(n.klass&&set.size===4&&!gateStats.has(n.klass.id))gateStats.set(n.klass.id,n.stat);
  }else if(n.kind==='element'&&gateStats.get(n.klass.id)===n.stat){
   const set=elementSets.get(n.ability.id)??new Set();if(set.has(n.element))continue;
   set.add(n.element);elementSets.set(n.ability.id,set);owned.add(id);spent[n.stat]++;generated[n.stat]++;
  }
 }
 const buffs=Object.create(null);
 for(const [id,set] of counts){const n=parse(id);const reward=mediumReward(seed,n,counts),mult=set.size===4&&reward.type==='percent'?1+reward.percent/100:1;
  for(const i of set){const [key,amount]=flatValue(seed,n.stat,id,i);buffs[key]=(buffs[key]??0)+amount*mult;}
  if(set.size===4)for(const row of reward.bonuses??[])buffs[row.key]=(buffs[row.key]??0)+row.amount;
 }
 a={seed,counts,elementSets,gateStats,gateBinding,spent,generated,owned,buffs};cache.set(picks,a);return a;
}
const mediumPercent=id=>Math.round(6+noise(id+'/power')*14);
function flatValue(seed,stat,id,i){
 const pool=pools[stat],shift=hash(seed+'/'+id+'/pool')%pool.length,key=pool[(shift+i)%pool.length],row=effects[key];
 const amount=row[0],unit=row[2],r=noise(seed+'/'+id+'/f'+i+'/value');
 return [key,['favor','tiles','HP','stamina','mana','food','water'].includes(unit)&&amount>=1?Math.max(1,Math.round(amount*(.8+.8*r))):round(amount*(.8+.6*r),4)];
}
const number=n=>String(Math.round(n*1e4)/1e4);
const valueString=(amount,unit)=>unit==='pp'||unit==='chance'?number(amount*100)+'%':unit==='mult'?number(amount)+'×':unit==='HP/sec'?number(amount)+' HP per second':unit==='sec'?number(amount)+' seconds':number(amount)+' '+unit;
const effectText=(key,amount)=>effects[key][3](valueString(amount,effects[key][2]));
// Rare advanced rites are curated real mechanics, integrated as additional
// operations rather than replacing the existing authored necromancer classes.
export const NECROMANCER_CLASSES=Object.freeze(['cls-the-ossuary-palanquin-bearer','cls-the-soul-lantern-shepherd','cls-the-bile-vicar-blood-bellows','cls-the-choir-master-of-the-damned','cls-the-phylactery-artificer','cls-the-shadow-puppeteer','cls-the-grave-robber-gambler']);
const necroPools={
 intelligence:['recallSoul','raiseThrall','graveLegion','soulExchange','concord','soulWalk','deathCovenant'],
 charisma:['recallSoul','graveLegion','soulExchange','concord','deathCovenant'],
 luck:['recallSoul','raiseThrall','graveLegion','soulExchange','soulWalk','deathCovenant','concord']
};
function necroMastery(seed,n,tag){
 const tier=n.path.length,pool=necroPools[n.stat];
 if(!pool||tier<4||hash(tag+'/rare-necromancy')%100>=8)return null;
 const op=pool[hash(tag+'/rite')%pool.length],r=k=>noise(tag+'/'+k),route=routeLabel(n);
 if(op==='deathCovenant'){
  const amount=round(.10+.08*r('covenant')+Math.min(.04,(tier-4)*.004),3);
  return {type:'conditional',key:'deathCovenant',amount,bonuses:[{key:'deathCovenant',amount}],rare:true};
 }
 const support=op==='concord',coop=!support&&['recallSoul','graveLegion','soulExchange'].includes(op)&&r('cooperative')>.64;
 const duration=op==='concord'?roll(14,22,r('duration')):op==='raiseThrall'||op==='graveLegion'?roll(18,34,r('duration')):0;
 const amount=op==='recallSoul'||op==='soulExchange'?roll(22,38,r('amount')):op==='concord'?roll(20,35,r('amount')):op==='graveLegion'?roll(2,3,r('legion')):1;
 const requirements=[{kind:'rank',stat:n.stat==='intelligence'?'charisma':'intelligence',rank:Math.min(160,20+tier*5)}];
 if(support)requirements.push({kind:'necromancer'});if(coop)requirements.push({kind:'concord'});
 const names={recallSoul:'Soul Recall',raiseThrall:'Raise Thrall',graveLegion:'Gravebound Legion',soulExchange:'Soul Exchange',concord:'Necromantic Concord',soulWalk:'Soul Walk'};
 const descriptions={
  recallSoul:'Return an unexpired party companion’s spirit to their intact original body within 2.5 tiles, restoring '+amount+' health. No resurrection after succession, soul fade or possession of another body.',
  raiseThrall:'Animate one nearby available non-person corpse into an owned undead thrall for '+duration+' realm seconds. Binding consumes the actual corpse temporarily; the original contents return on release.',
  graveLegion:'Animate up to '+amount+' nearby available non-person corpses into undead thralls for '+duration+' realm seconds, subject to existing construct limits. Each thrall consumes 2 mana every 10 active-play seconds and unbinds if unfunded.',
  soulExchange:'Sacrifice a nearby owned undead binding to recall a fallen companion to their real body with '+amount+' health. The sacrificed construct returns its corpse and original loot.',
  concord:'Offer a paid concord to the nearest living party necromancer for '+duration+' realm seconds. Their next supported necromancer cast gains '+amount+'% extra power or duration while you remain present. A concord is consumed once; it cannot stack.',
  soulWalk:'Leave your own living body tethered and enter Ghost Mode. Use the ordinary possession and return mechanics; damage to your body still interrupts the projection.'
 };
 const cost={recallSoul:55,raiseThrall:28,graveLegion:46,soulExchange:28,concord:32,soulWalk:40}[op],staminaCost=op==='concord'?8:12,cooldown=roll(78,112,r('recovery'))+(op==='recallSoul'?30:0);
 const adjective=coop?'Concordant ':['','Gravebound ','Veiled ','Ossuary '][hash(tag+'/rite-title')%4];
 const name=adjective+names[op]+' · '+route;
 const description=descriptions[op]+' Requires '+requirements.map(requirementText).concat(staminaCost+' stamina and '+cost+' base mana').join('; ')+'.';
 return {type:'skill',rare:true,skill:{id:n.id,stat:n.stat,name,effect:'composition',values:{duration:duration||1},amount,cooldown,clockId:'procedural-necromancy',procedural:true,necromantic:true,tier,ops:[{key:op,op,target:op==='concord'?'companion':'corpse',amount,duration,reach:op==='graveLegion'?5:op==='concord'?4:2.5}],requirements,cost,staminaCost,description}};
}
function mediumReward(seed,n,counts){
 const id=n.medium??n.id,tag=seed+'/'+id+ancestryTag(n,counts);
 if(n.klass)return {type:'percent',percent:mediumPercent(id)};
 const necro=necroMastery(seed,{...n,id},tag);if(necro)return necro;
 const type=hash(tag+'/reward')%10;
 if(type<3)return {type:'percent',percent:mediumPercent(tag)};
 if(type<7){
  const conditional=type>=5,list=conditional?conditionalPools[n.stat]:flatMasteries[n.stat],tier=n.path.length;
  const count=Math.min(3,1+Math.floor((tier-1)/2)),bonuses=[],used=new Set();
  const initial=hash(tag+'/flat')%list.length;
  for(let i=0;i<count;i++){
   const row=list[(initial+i)%list.length],key=conditional?row:row[0];if(used.has(key))continue;used.add(key);
   const r=noise(tag+'/value/'+i),raw=conditional?effects[key][0]*(2.8+2*r):row[1]+(row[2]-row[1])*r;
   const amount=['favor','tiles','HP','stamina','mana','food','water'].includes(effects[key][2])?Math.max(1,Math.round(raw/Math.sqrt(count))):round(raw/Math.sqrt(count),4);
   bonuses.push({key,amount});
  }
  return {type:conditional?'conditional':'flat',...bonuses[0],bonuses};
 }
 return {type:'skill',skill:composeSkill(seed,{...n,id},tag)};
}
export function proceduralRankRequirement(p,n){return n?.requirements?.find(r=>r.kind==='rank'&&(p.stats?.[r.stat]??1)<r.rank)??null;}
export function proceduralMediumSkill(p,id){
 const n=parse(id);if(n?.kind!=='medium'||(authority(p).counts.get(id)?.size??0)!==4)return null;
 const reward=mediumReward(treeSeed(p),n,authority(p).counts);return reward.type==='skill'?reward.skill:null;
}
export function proceduralMediumSkills(p){
 const a=authority(p),out=[];for(const [id,set] of a.counts)if(set.size===4){
  const n=parse(id);if(n?.kind!=='medium')continue;const reward=mediumReward(a.seed,n,a.counts);if(reward.type==='skill')out.push(reward.skill);
 }return out;
}
const title=s=>s[0].toUpperCase()+s.slice(1);
export function clearElementText(value){
 const source=String(value??'').trim();
 // Expand shorthand without pretending that every complex authored effect
 // is a generic damage spell. Preserve its conditional or named mechanic.
 const common={
  'knockback resist':'Resist forced knockback.',
  'temp hp on hit':'Gain temporary health when you land a hit.',
  'root target':'Prevent the target from moving.',
  'root enemy':'Prevent the enemy from moving.',
  'stun target 1 turn':'Stun the target for one round (six seconds).',
  'blind target 1 turn':'Blind the target for one round (six seconds).',
  'extinguish fire on self':'Extinguish fire on yourself.',
  'end 1 slow/root':'Remove one slowing or rooting effect.',
  'immune to forced move':'Become immune to forced movement.',
  'immune to disarm':'Become immune to disarming effects.',
  'disarm weapon':'Disarm the target’s equipped weapon.',
  'clear difficult terrain':'Clear difficult terrain in the affected area.'
 };
 if(Object.hasOwn(common,source.toLowerCase()))return common[source.toLowerCase()];
 let m;
 if((m=/^\+(\d+)d(\d+) ([a-z -]+?)(?: dmg| damage)?$/i.exec(source)))
  return 'Add '+m[1]+'d'+m[2]+' '+m[3]+' damage (roll '+m[1]+'–'+Number(m[1])*Number(m[2])+').';
 if((m=/^\+(\d+) ft (reach|range|throw range|cone range|aura radius)$/i.exec(source)))
  return 'Increase '+m[2]+' by '+number(Number(m[1])/5)+' '+(Number(m[1])===5?'tile':'tiles')+' ('+m[1]+' feet).';
 if((m=/^(?:restore|recover|regain) (\d+) stamina$/i.exec(source)))return 'Restore '+m[1]+' stamina.';
 if((m=/^(?:heal|restore) (\d+) hp(?: to self)?$/i.exec(source)))return 'Restore '+m[1]+' health to yourself.';
 const v=source.replace(/\btemp HP\b/gi,'temporary health').replace(/\bHP\b/g,'health').replace(/\bdmg\b/gi,'damage').replace(/\bft\b/g,'feet').replace(/\bAoE\b/g,'area of effect').replace(/\bDC\b/g,'difficulty').replace(/\bAC\b/g,'armor').replace(/\bDR\b/g,'damage resistance').replace(/\bOAs?\b/g,'opportunity attacks').replace(/\bSTR\b/g,'Strength').replace(/\bDEX\b/g,'Agility').replace(/\bCON\b/g,'Endurance').replace(/\bINT\b/g,'Intelligence').replace(/\bCHA\b/g,'Charisma').replace(/\bcrit dmg\b/gi,'critical damage').replace(/\bcrit\b/gi,'critical hit');
 return v?title(v)+( /[.!?]$/.test(v)?'':'.'):'';
}
const bank=(p,a,s)=>Math.max(0,Math.floor(Math.max(1,Number.isFinite(p?.stats?.[s])?Math.floor(p.stats[s]):1)/5)-a.spent[s]);
export function proceduralBanks(p){const a=authority(p);return Object.fromEntries(PROCEDURAL_STATS.map(s=>[s,bank(p,a,s)]));}
export function proceduralSpent(p,stat){return authority(p).generated[stat]??0;}
// Unlimited investments remain useful, but the sim's sight scan, projectile
// reach and locomotion must stay numerically and computationally bounded.
// Keep early small allocations linear; later raw points approach a safe
// asymptote smoothly. Legacy effects are not part of this curve.
const softLimits={sight:12,nightSight:8,range:.35,magicRange:.35,walk:.14,roadMove:.14,wildMove:.14,forestFeet:.12,snowFeet:.12,riverFeet:.12,guardWalk:.2,bedHeal:4,mend:2,staminaOnKill:10,gift:12,questFavor:12,supplyGift:12,rallyTime:8,lootGold:.35,goldEcho:.35,xp:.5,killXP:.5,ward:.5,magicDamage:.35,companyArmor:.2,meleeArmor:.2,companyMend:2,eyeTime:12,fleetTime:12,fortuneTime:15,favoriteGift:12,lowFavorGift:12,lowFavorQuest:12,maxHpFlat:40,maxManaFlat:40,maxStaminaFlat:35,maxFoodFlat:30,maxWaterFlat:30,bondCalm:.60,joinery:.35,companionGuard:.25,deathCovenant:.25};
export function proceduralBuff(p,key){const raw=authority(p).buffs[key]??0,limit=softLimits[key]??.5,linear=limit*.25;return raw<=linear?raw:linear+(limit-linear)*(-Math.expm1(-(raw-linear)/(limit-linear)));}
export function proceduralNode(p,id){
 const n=parse(id);if(!n)return null;const a=authority(p),{stat}=n,canSpend=bank(p,a,stat)>0;
 if(n.path&&!validEdge(a.seed,stat,n.path))return null;
 if(n.kind==='root')return {...n,name:letters[PROCEDURAL_STATS.indexOf(stat)]+' — '+title(stat),description:rootDescriptions[stat],branches:childPaths(a.seed,stat,'').length,owned:true,available:(p?.points??0)>0,locked:false,progress:0};
 if(n.kind==='ability'||n.kind==='element'){
  const gateStat=a.gateStats.get(n.klass.id),set=a.elementSets.get(n.ability.id)??new Set(),ready=gateStat===stat,chosen=n.element?set.has(n.element):set.size===4;
  const parent=n.kind==='element'?elementId(stat,n.ability.id,null).replace(/:null$/,''):gateId(stat,n.klass.id);
  return {...n,classId:n.klass.id,abilityId:n.ability.id,parent,owned:chosen,available:n.kind==='element'&&ready&&!chosen&&canSpend,locked:!ready||n.kind==='element'&&set.size===4&&!chosen,progress:set.size,
   name:n.element?({E:'Earth',A:'Air',F:'Fire',W:'Water'})[n.element]+' — '+n.ability.name:n.ability.name,description:n.element?clearElementText(n.ability.elements[n.element]):(n.ability.kind==='skill'?'Active class skill. ':'Channelled class spell. ')+PROCEDURAL_ELEMENTS.map(e=>({E:'Earth',A:'Air',F:'Fire',W:'Water'})[e]+': '+clearElementText(n.ability.elements[e])).join(' • ')};
 }
 const set=a.counts.get(n.medium)??new Set(),progress=set.size,complete=progress===4;
 const parent=n.path?(n.path.length===1?rootId(stat):mediumId(stat,n.path.slice(0,-1))):mediumId(stat,gateRoute(stat,n.klass));
 const wrongGate=n.klass&&a.gateBinding.has(n.klass.id)&&a.gateBinding.get(n.klass.id)!==stat;
 const prereq=!wrongGate&&(parent===rootId(stat)||(a.counts.get(parent)?.size??0)===4);
 if(n.kind==='flat'){
  const [key,amount]=flatValue(a.seed,stat,n.medium,n.slot),owned=set.has(n.slot),reward=mediumReward(a.seed,n,a.counts),bonus=complete&&reward.type==='percent'?amount*(1+reward.percent/100):amount;
  return {...n,parent:n.medium,classId:n.klass?.id,name:effects[key][1],description:effectText(key,bonus),owned,available:prereq&&!owned&&!complete&&canSpend,locked:!prereq||complete&&!owned,progress,key,amount:bonus};
 }
 const reward=mediumReward(a.seed,n,a.counts),variety=['Discipline','Mastery','Focus','Practice','Expertise','Attunement','Resolve','Technique'][hash(a.seed+'/'+id+'/name')%8];
 const name=n.klass?.name??(reward.type==='skill'?reward.skill.name:reward.bonuses?reward.bonuses.map(q=>effects[q.key][1]).join(' & ')+' · '+routeLabel(n):title(stat)+' '+variety+' · '+routeLabel(n));
 const description=(n.klass?.concept?n.klass.concept+' ':'')+(reward.type==='skill'?reward.skill.description+' Recovery: '+reward.skill.cooldown+' realm seconds.':reward.bonuses?reward.bonuses.map(q=>effectText(q.key,q.amount)).join(' '):'Increase the strength of the four surrounding upgrades you learn by '+reward.percent+'%.')+(wrongGate?' Class is already bound to another letter.':'');
 return {...n,parent,classId:n.klass?.id,name,description,rewardType:reward.type,rare:!!reward.rare,percent:reward.percent,key:reward.key,amount:reward.amount,bonuses:reward.bonuses,skill:reward.skill,owned:complete,available:prereq&&!complete&&canSpend,locked:!prereq,progress};
}
export function proceduralChoose(p,id){
 // A deep route needs four prior purchases for every predecessor. Reject
 // impossible path lengths before noise generation even on hostile input.
 if(typeof id!=='string'||id.length>128+(p?.specialPicks?.length??0))return 'Choose a reachable upgrade hex.';
 const node=proceduralNode(p,id);if(!node||!['flat','element'].includes(node.kind))return 'Choose a small upgrade hex.';
 if(node.owned)return 'This upgrade is already learned.';
 if(node.locked&&node.classId&&authority(p).gateBinding.has(node.classId)&&authority(p).gateBinding.get(node.classId)!==node.stat)return 'This class is already bound to another SPECIAL letter.';
 if(node.locked)return node.kind==='flat'&&node.progress===4?'The four chosen upgrades already locked this hex.':'Unlock the prerequisite first.';
 if(!node.available)return 'Earn another five ranks in this letter for a sub-point.';
 p.specialPicks=[...(Array.isArray(p.specialPicks)?p.specialPicks:[]),id];return null;
}

// Restoring a long valid progression should not rebuild the accumulated state
// on every imported purchase. The working array is private to this replay;
// normal interactive purchases remain immutable for the simulation cache.
export function restoreProceduralPicks(p,ids){
 const accepted=[...(Array.isArray(p.specialPicks)?p.specialPicks:[])];
 p.specialPicks=accepted;const a=authority(p);
 for(const id of ids){
  if(typeof id!=='string'||id.length>128+accepted.length)continue;
  const n=proceduralNode(p,id);if(!n?.available||n.owned||n.locked||!['flat','element'].includes(n.kind))continue;
  accepted.push(id);a.owned.add(id);a.spent[n.stat]++;a.generated[n.stat]++;
  if(n.kind==='flat'){
   const set=a.counts.get(n.medium)??new Set();set.add(n.slot);a.counts.set(n.medium,set);
   if(n.klass){a.gateBinding.set(n.klass.id,n.stat);if(set.size===4&&!a.gateStats.has(n.klass.id))a.gateStats.set(n.klass.id,n.stat);}
  }else{const set=a.elementSets.get(n.ability.id)??new Set();set.add(n.element);a.elementSets.set(n.ability.id,set);}
 }
 cache.delete(accepted); // Recompute the amortized passive totals on demand.
}
export function proceduralClassUnlocked(p,id){return authority(p).gateStats.has(id);}
export function proceduralLearned(p){const a=authority(p),out=[];for(const [id,set] of a.elementSets){const {klass,ability}=abilities.get(id),letters=PROCEDURAL_ELEMENTS.filter(e=>set.has(e));out.push({...ability,classId:klass.id,stat:a.gateStats.get(klass.id),letters,mask:letters.reduce((n,e)=>n|(1<<PROCEDURAL_ELEMENTS.indexOf(e)),0),complete:letters.length===4});}return out;}
function place(node,x,y){return {...node,x,y};}
function polar(r,angle){return [r*Math.cos(angle),r*Math.sin(angle)];}
function neighbors(nodes,edges,p,n,x,y,count,r,rotation=0){
 for(let i=0;i<count;i++){const offset=polar(r,Math.PI*2*i/count+rotation),id=n.kind==='ability'?elementId(n.stat,n.abilityId,PROCEDURAL_ELEMENTS[i]):flatId(n.id,i),child=proceduralNode(p,id);nodes.push(place(child,x+offset[0],y+offset[1]));edges.push({from:n.id,to:id});}
}
function makeBoard(p,classId=null){
 const nodes=[],edges=[],banks=proceduralBanks(p),a=authority(p),klass=classes.get(classId);
 if(klass){const stat=a.gateStats.get(klass.id)??a.gateBinding.get(klass.id)??klass.stat,center=rootId(stat)+':g'+klass.id;
  nodes.push(place({...proceduralNode(p,center),kind:'root',classId:klass.id},0,0));
  for(let i=0;i<klass.abilities.length;i++){const ability=klass.abilities[i],id=rootId(stat)+':'+ability.id,angle=Math.PI*2*i/klass.abilities.length-Math.PI/2,[x,y]=polar(324,angle),n=proceduralNode(p,id);nodes.push(place(n,x,y));edges.push({from:center,to:id});neighbors(nodes,edges,p,n,x,y,4,49,angle);}
  return {nodes,edges,banks,classId};
 }
 for(let si=0;si<PROCEDURAL_STATS.length;si++){
  const stat=PROCEDURAL_STATS[si],angle=Math.PI*2*si/PROCEDURAL_STATS.length-Math.PI/2,root=rootId(stat),[rx,ry]=polar(116,angle);
  nodes.push(place(proceduralNode(p,root),rx,ry));let row=childPaths(a.seed,stat,'').map(path=>mediumId(stat,path)),r=116;
  while(row.length){const width=(row.length-1)*146;r=Math.max(r+162,width/(2*Math.tan(Math.PI/7-.055))+128);const next=[];
   for(let i=0;i<row.length;i++){const id=row[i],n=proceduralNode(p,id),t=(i-(row.length-1)/2)*146+(noise(a.seed+'/'+id+'/jitter')-.5)*10,[x0,y0]=polar(r,angle),x=x0-Math.sin(angle)*t,y=y0+Math.cos(angle)*t;
    nodes.push(place(n,x,y));edges.push({from:n.parent,to:id});neighbors(nodes,edges,p,n,x,y,8,46,angle);
    if(n.kind==='medium'&&n.owned){for(const path of childPaths(a.seed,stat,n.path))next.push(mediumId(stat,path));for(const klass of byStat[stat])if(gateRoute(stat,klass)===n.path)next.push(gateId(stat,klass.id));}
   }row=next;
  }
 }
 return {nodes,edges,banks};
}

// A stationary menu may redraw at the simulation update rate. Reuse its
// immutable layout until the actual purchase array or point budget changes.
const boardCache=new WeakMap();
export function proceduralBoard(p,classId=null){
 const picks=Array.isArray(p?.specialPicks)?p.specialPicks:emptyPicks,key=PROCEDURAL_STATS.map(s=>p?.stats?.[s]??1).join(',')+':'+(p?.points??0)+':'+treeSeed(p);
 let row=boardCache.get(picks);if(!row||row.key!==key){row={key,boards:new Map()};boardCache.set(picks,row);}
 const tag=classes.has(classId)?classId:null;
 if(!row.boards.has(tag))row.boards.set(tag,makeBoard(p,tag));
 return row.boards.get(tag);
}
