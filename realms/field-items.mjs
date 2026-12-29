import {DRINK_HYDRATION,isDrinkItem} from './food-items.mjs';
import {spellMediaGearName,isSpellMediaKind} from './spell-media.mjs';
import {furnitureItem} from './architecture.mjs';
import {proceduralMediumSkill} from './procedural-special.mjs';
import {bandageHealing,bandagesInstant,SPECIAL_MAX,specialNode,ownsSpecial,legacySpecialRank} from './special-tree.mjs';
// Read-only tooltip descriptors for both realm editions. Stats are label/value pairs.
import {BANDAGES,display,GEAR,WEAPONS,REALM_SPELLS,STATS} from './rules.mjs';
import {GEAR_BLUEPRINTS,GEAR_PARTS,GEAR_RUNES,GEAR_RARITIES,gearCraftRank,gearStats,gearEquippedItem,gearRefinedPartCost,gearPartInputs,gearPartStationName,gearCommissionCost} from './gear.mjs';
import {INDUSTRY_ITEMS,INDUSTRY_FOOD,industryRecipe,canHandcraftFurniture,handFurnitureCost,recipeStationName,REALM_FORAGE,LOCKPICK_SKILL_TEXT} from './industry.mjs';
import {realmOption,realmCost} from './world.mjs';

const read=(object,key)=>object&&Object.hasOwn(object,key)?object[key]:null;
const opt=(world,key)=>realmOption(world,key)??1;
const fmt=n=>String(Math.round(n*100)/100);
const duration=n=>fmt(n)+' s';
const quantities=counts=>Object.entries(counts??{}).map(([k,n])=>n+' × '+display(k)).join(', ')||'None';
const spellCost=(s,n)=>Math.round(n*opt(s,'spellCost'));
const description=(title,text,stats=[])=>({title,description:text,stats});
const effects=s=>opt(s,'healingPower');
const nameStat=k=>read(STATS,k)?.[0]??display(k);
const weaponTime=(s,t,line)=>duration(opt(s,'attackRecovery')*(s?.combatRules===2?Math.max(.87,t)*1.4*(line==='melee'?.5:1):t));

const ordinary={
 wood:'A basic material for construction and crafting, and fuel for several workshops.',
 stone:'Used in buildings, stone roads, walls, and crafting.',
 dirt:'Use it to raise terrain, fill excavations, or shape a building site.',
 ore:'Raw metal ore. Smelt it at a bloomery or use it in basic forge recipes.',
 crystal:'A magical material for spell implements and forge runes.',
 fiber:'Used for binding gear, making arrows, and spinning yarn.',
 fernFrond:'Raw forest fern fronds. Combine with leaf litter in the woodland crafting menu to make compost.',
 moss:'Soft wild moss. Combine with leaf litter to make compost.',
 wildflower:'Fresh woodland flowers. Crush with water and ash to make dyestuff.',
 leafLitter:'Fallen dry leaves. Mix with fern fronds or moss to make compost.',
 sedgeReed:'Tough sedge reeds. Strip them into useful crafting fiber.',
 wildGreens:'Edible wild greens in this realm. Eat or store as food.',
 woodSorrel:'Edible woodland sorrel in this realm. Eat or store as food.',
 forestMushroom:'Edible forest mushrooms in this realm. Eat or store as food.',
 meat:'Fresh meat from a hunted animal. Eat it from your inventory to restore food, or trade it as a separate good.',
 water:'Drink it to restore thirst, or use it in recipes and farming.',
 seed:'Plant a tree on suitable open ground outdoors.',
 gold:'Currency for market purchases and paid services.',
 arrows:'Ammunition fired by longbows.',
 bolts:'Ammunition fired by crossbows and deployed mini-ballistae.',
 sand:'Melt it with ash and charcoal at a glassworks.',
 clay:'Fire it into bricks or pots at a potter’s kiln.',
 snow:'Loose, frozen precipitation.',
 ice:'Solid frozen water.',
 quartz:'A pale mineral recovered from veins in the crust.',
 feldspar:'A common mineral found in shallow veins and deep bedrock.',
 calcite:'A light mineral recovered from upper-crust sediment.',
 coal:'A carbon-rich rock found in shallow sediment seams.',
 goldOre:'Unrefined gold-bearing rock. Trade it as raw ore, not as currency.',
 silverOre:'A rare silver-bearing ore from the upper crust.',
 copperOre:'A copper-bearing ore recovered from shallow mineral veins.',
 zincOre:'A zinc-bearing ore recovered from shallow mineral veins.',
 granite:'A coarse igneous rock mined from continental bedrock.',
 basalt:'A dark igneous rock mined from oceanic bedrock.',
 gabbro:'A dense, coarse igneous rock mined from oceanic bedrock.',
 mica:'A mineral that splits into thin sheets.',
 amphibole:'A dark mineral recovered from deep rock pockets.',
 pyroxene:'A common silicate found in the deep crust and upper mantle.',
 peridotite:'A dense greenish-black rock from the upper mantle.',
 olivine:'An olive-green mineral recovered from mantle rock.',
 garnet:'A reddish crystal found in the upper mantle.',
 diamond:'An uncut gemstone from a rare, deep high-pressure pocket.',
 hide:'Take it to a tannery to make leather.',
 lockpick:'Use it at a locked door to try opening the lock.'
};
const arms={
 quarterstaff:'A two-handed melee staff with a longer reach than most hand weapons.',
 axe:'A melee weapon with a hard hit. For forestry, use a hatchet instead.',
 sword:'A forged melee blade with a sweeping strike.',
 gauntlet:'Iron knuckle plates for close-range melee.',
 bow:'Fires arrows in the direction you aim.',
 crossbow:'Fires bolts and takes longer to ready again than a longbow.',
 ballista:'Deploy it on clear, dry ground; stand beside it to aim and fire bolts.',
 wand:'A magic implement that can cast learned spells, Heal, and Shield.',
 spellstaff:'A magic staff with a stronger primary attack and a longer reach than a wand.',
 book:'A spellcasting grimoire, not a consumable scroll.',
 armor:'Mail protects you from damage when equipped.',
 leathers:'Leather armor reduces damage when equipped.',
 robes:'Runespun robes grant a small amount of armor defense.',
 hatchet:'A forestry tool. Equipping a modular hatchet can improve wood yield where batch harvesting applies.',
 shepherdCrook:"A two-handed tool for herding. Hold it and say ‘let’s go’, ‘that way’, ‘stay here’, or ‘go home’ where your animals can hear.",
 pick:'A mining tool. Equipping a modular pick can improve stone yield where batch mining applies.',
 shovel:'Equip a working modular shovel to reduce the stamina cost of excavating terrain.'
};

function spell(s,key,p){
 const def=read(REALM_SPELLS,key),int=legacySpecialRank(p,'intelligence');
 if(key==='heal')return description('Heal','Restore health to yourself or an injured living ally nearby. Requires an equipped magic implement.',[
  ['Mana',spellCost(s,17)],['Healing',fmt((27+int*2)*effects(s))+' HP'],['Range','6 tiles'],['Recovery',duration(1.6*opt(s,'attackRecovery'))]]);
 if(key==='shield')return description('Shield','Give yourself a ward that absorbs missile hits until depleted. Requires an equipped magic implement.',[
  ['Mana',spellCost(s,21)],['Ward strength',fmt((28+int*3)*effects(s))+' HP'],['Recovery',duration(1.6*opt(s,'attackRecovery'))]]);
 if(!def)return null;
 const learned=['Learned',p?.learnedSpells?.includes(key)?'Yes':p?'No':'From its scroll'];
 if(def.kind==='channel')return description(def.name,def.description+' Requires an equipped magic implement.',[
  ['Mana',spellCost(s,def.mana)],['Channel',def.channelHours?def.channelHours+' realm hours minimum':'Until cancelled or interrupted'],learned]);
 if(key==='kickSoul')return description(def.name,def.description+' Requires an equipped magic implement.',[
  ['Mana',spellCost(s,def.mana)],['Range',fmt(def.range)+' tiles'],['Effect','Sever the soul tether'],
  ['Recovery',weaponTime(s,def.time,'magic')],learned]);
 const base=read(WEAPONS,p?.weapon),gear=p&&gearEquippedItem(p,'weapon');
 const d=base?.line==='magic'&&(!gear||gear.durability>0)?Math.max(1,(gear?gearStats(gear)?.damage??base.damage:base.damage)+def.damage-WEAPONS.wand.damage):null;
 return description(def.name,def.description+' Requires an equipped magic implement.',[
  ['Mana',spellCost(s,def.mana)],['Range',fmt(def.range)+' tiles'],
  [d===null?'Base damage (wand)':'Base damage (equipped)',fmt(d??def.damage)],
  ['Recovery',weaponTime(s,def.time,'magic')],...(def.blast?[['Impact radius',fmt(def.blast)+' tiles']]:[]),
  ['Learned',p?.learnedSpells?.includes(key)?'Yes':p?'No':'From its scroll']]);
}

function equipment(s,k,data,item){
 const value=item&&gearStats(item),stats=[];
 if(data.line){
  stats.push(['Type',display(data.line)],['Base damage',fmt(value?value.damage:data.damage)],
   ['Reach',fmt(value?value.reach:data.range)+' tiles'],['Damage stat',nameStat(data.stat)]);
  if(!value||value.durability>0)stats.push(['Recovery',weaponTime(s,data.time,data.line)]);
  if(data.ammo)stats.push(['Ammo per shot',opt(s,'ammoUse')+' '+display(data.ammo).toLowerCase()]);
  if(data.line==='magic') stats.push(['Primary attack mana',spellCost(s,s?.combatRules===2?Math.max(8,data.mana??10):data.mana??0)]);
  if(data.line==='melee')stats.push(['Stamina per attack',s?.combatRules===2?7:4]);
 }else if(data.defense) stats.push(['Defense',fmt(value?value.defense:data.defense)]);
 if(value){
  stats.push(['Grade',GEAR_RARITIES[item.rarity]??'Common'],
   ['Durability',value.durability+' / '+value.maxDurability],['Condition',value.condition+'%']);
  if(data.slot==='tool'&&k!=='shovel')stats.push(['Tool yield rating',value.yield]);
  if(k==='shovel'&&value.durability>0)stats.push(['Excavation stamina',Math.max(1,5-value.yield)]);
  if(item.sockets?.length)stats.push(['Rune slots',item.sockets.map(x=>read(GEAR_RUNES,x)?.name??'Empty').join(' · ')]);
 }else if(data.cost){
  stats.push(k==='shepherdCrook'?['Workshop Table',quantities({wood:3})]:s?.stationCraftingVersion===1?['Blacksmith commission',quantities(gearCommissionCost(s,k)??data.cost)]:['Basic craft',quantities(realmCost(s,data.cost,'gearCost'))]);
  const slots=read(GEAR_BLUEPRINTS,k)?.slots;
  if(slots?.length)stats.push(['Forge parts',slots.map(x=>GEAR_PARTS[x].name).join(', ')]);
 }
 return description(data.name,(arms[k]??'Equipment for your character.')+(value?.durability===0?' Broken; repair it at a forge.':''),stats);
}

export function describeRealmItem(s,key,p=null,instance=null){
 if(key&&typeof key==='object'){instance=key;key=key.kind??key.id;}
 key=String(key??'');
 const [prefix,id]=key.includes(':')?key.split(/:(.*)/s,2):['',key];
 if(prefix==='spell')return describeRealmAbility(s,id,p);
 if(prefix==='stat'||prefix==='special'||prefix==='ability')return describeRealmAbility(s,id,p);
 const gearInstance=read(p?.gearItems,id),partInstance=read(p?.gearParts,id);
 if(typeof instance==='string')instance=read(p?.gearItems,instance)??read(p?.gearParts,instance);
 const obj=instance??gearInstance??partInstance,k=obj?.kind??id;
 const part=read(GEAR_PARTS,k),rune=read(GEAR_RUNES,k),gear=read(GEAR,k);
 if(prefix==='rune'&&rune||!part&&!gear&&rune&&(!read(REALM_SPELLS,k)||prefix==='rune')){
  const extra=k==='reach'?[['Reach bonus','+0.18 tiles melee / +1.3 tiles ranged or magic']]:[];
  return description(rune.name,rune.description+'. Fit it to a compatible socket at a forge.',[
   ['Fits',rune.slot==='any'?'Any equipment':display(rune.slot)],...extra,['Forge materials',quantities(realmCost(s,rune.cost,'gearCost'))]]);
 }
 if(prefix==='part'||part&&!gear&&!read(INDUSTRY_ITEMS,k)||obj&&part&&!obj.parts){
  if(!part)return description(display(k),'Forge component.');
  const refined=gearRefinedPartCost(k),stats=[['Crafting stat',nameStat(part.stat)]];
  if(obj)stats.push(['Grade',GEAR_RARITIES[obj.rarity]??'Common'],['Potency',fmt(obj.potency)],['Durability contribution',obj.durability]);
  else if(p)stats.push(['Current crafting rank',gearCraftRank(p,k)+' / 10']);
  stats.push(['Crafting station',gearPartStationName(s,k)],['Ingredients',quantities(realmCost(s,gearPartInputs(s,k),'gearCost'))]);
  if(refined&&s?.stationCraftingVersion!==1)stats.push(['Refined alternative',quantities(realmCost(s,refined,'gearCost'))]);
  return description(part.name,'Assemble this component into compatible gear at a forge. Its quality helps determine the finished item’s stats.',stats);
 }
 if(isSpellMediaKind(k)){
  const data=obj?.spellMedia,entries=data?.entries??[],cards=data?.cards??[];
  const title=spellMediaGearName(obj)??display(k);
  if(k==='spellDeck')return description(title,'Equip this deck in one hand. Draw cards with your free hand, Block to queue and Attack to cast in queue order.',[['Cards',cards.length+' / 30']]);
  if(k==='parchmentRoll')return description(title,'Write up to ten spells and cast the selected inscription from the equipped roll. Only the ink burns.',[['Recorded spells',entries.length+' / 10'],['Max duration','40 s']]);
  const r=entries[0];return description(title,k==='spellScroll'?'Equip this individual scroll and channel its spell; it burns only on success.':'Put this card into a spell deck. A successful offensive throw burns the card; utility and ward cards become blank.',r?[['Spell',r.name],['Elements',r.elements.join(' + ')||'Light'],['Recorded time',r.duration+' s']]:[]);
 }
 if(gear)return equipment(s,k,gear,obj);
 const bandage=read(BANDAGES,k);
 if(bandage)return description(bandage.name,'Use from your pack to treat yourself. Battlefield Medic lets you treat others.',[
  ['Craft from your pack',quantities(bandage.cost)],
  ['Healing',fmt(bandageHealing(p,k,effects(s)))+' HP '+(bandagesInstant(p)?'immediately':'over '+bandage.seconds+' s')],
  ['Downed allies',bandage.stabilize===null?'Cannot stabilize':bandage.stabilize?'Back up after 3 s standing still':'Back up immediately']]);
 const knownSpell=Object.keys(REALM_SPELLS).find(x=>REALM_SPELLS[x].scroll===k);
 if(knownSpell){
  const info=spell(s,knownSpell,p);
  return description(info.title+' scroll','Use once to permanently learn '+info.title+'. '+info.description,info.stats);
 }
 if(read(REALM_SPELLS,k)||k==='heal'||k==='shield')return describeRealmAbility(s,k,p);
 const rec=industryRecipe(k,s),meal=isDrinkItem(k)?DRINK_HYDRATION[k]:read(INDUSTRY_FOOD,k),nutrient=isDrinkItem(k)?'Thirst':meal?'Food':null,stats=[];
 if(nutrient)stats.push([nutrient+' restored',fmt((meal??36)*opt(s,isDrinkItem(k)?'waterRestore':'foodRestore'))]);
 const prop=furnitureItem(k);
 if(s?.stationCraftingVersion===1&&canHandcraftFurniture(s,prop))stats.push(['Craft by hand',quantities(handFurnitureCost(s,prop))]);
 else if(rec?.station==='workshop')stats.push(['Workshop Table',quantities(rec.inputs)]);
 else if(rec){
  stats.push(['Workshop',recipeStationName(rec.station)+(rec.station==='joinery'?' or Workshop Table':'')],['Batch',rec.count+' × '+rec.name],
   ['Ingredients',quantities(rec.inputs)],['Work time',duration(rec.seconds)]);
  if(k==='lockpick')stats.push(['Forge requirement',LOCKPICK_SKILL_TEXT]);
 }
 const inPack=read(p?.pack,k);if(Number.isFinite(inPack))stats.push(['In pack',inPack]);
 const text=read(ordinary,k)??(read(REALM_FORAGE,k)?'Eat this fruit or store it as food.':isDrinkItem(k)?'Drink to replenish thirst.':meal?'Eat it to replenish food.':rec?'A workshop product that can be stored or traded.':read(INDUSTRY_ITEMS,k)?'A material for workshops, storage, and trade.':'Inventory item.');
 return description(display(k),text,stats);
}

const passive={
 strength:'Boosts damage for equipment that uses Strength.',
 perception:'At rank 4, uncovers more terrain while exploring. Also boosts the damage of weapons that use Perception.',
 endurance:'At rank 4, reduces hunger and thirst drain by 20%. Also boosts weapons that use Endurance.',
 charisma:'Rally helps nearby party members and other heroes.',
 intelligence:'Improves Heal and Shield, and the damage of weapons that use Intelligence.',
 agility:'At rank 4, adds 10% regular movement speed. Also boosts damage for weapons that use Agility.',
 luck:'Fortune empowers your next attack. In legacy combat, rank also increases natural critical chance.'
};
export function describeRealmAbility(s,key,p=null){
 const k=String(key??'').replace(/^(special|ability|stat|spell):/,'');
 const sp=spell(s,k,p);if(sp)return sp;
 const generated=proceduralMediumSkill(p,k);if(generated)return description(generated.name,generated.description,[['Recovery',generated.cooldown+' s']]);
 const n=specialNode(k);if(n)return ownsSpecial(p,k)?description(n.name,n.description,[['Cooldown',n.cooldown+' s']]):null;
 const def=read(STATS,k);if(!def)return description(display(k),'Character ability.');
 const [title,ability]=def,scale=effects(s),duels=s?.combatRules===2;
 const details={
  strength:['A stronger melee strike.',[['Effect',duels?'1.30× weapon damage and a wider arc':'Targeted heavy attack']]],
  perception:['Extends sight and ranged reach while active.',[['Ranged reach','+4 tiles'],['Duration','22 s']]],
  endurance:['Recover health and stamina, and temporarily take less combat damage.',[['Healing',fmt(30*scale)+' HP'],['Stamina','+40'],['Protection','10 s']]],
  charisma:['Heal and hasten nearby party members and allied heroes.',[
   ['Party healing',fmt(40*scale)+' HP within 10 tiles'],['Hero healing',fmt(15*scale)+' HP within 8 tiles'],['Haste','20 s for party; 12 s for heroes']]],
  intelligence:['Restore mana and empower your next magic attack.',[['Mana','+40'],['Damage bonus',duels?'1.30× weapon damage':'1.50× weapon damage'],['Expires after','25 s']]],
  agility:['Move faster temporarily.',[['Movement','+35%'],['Duration','18 s']]],
  luck:['Make your next attack a critical hit.',[['Critical bonus',duels?'1.55× weapon damage':'1.75× weapon damage'],['Expires after','35 s']]]
 }[k];
 return description(ability,details[0]+' '+passive[k],[
  ['S.P.E.C.I.A.L.',title],['Unlocks at',title+' 4'],...(p?[['Current rank',(p.stats?.[k]??1)+' / '+SPECIAL_MAX]]:[]),
  ...details[1],['Ability cooldown','35 s']]);
}
