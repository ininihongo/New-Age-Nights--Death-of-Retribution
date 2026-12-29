import {TENT_RADIUS,WAR_TENT_RADIUS} from './architecture.mjs';
import {INDUSTRY_ITEMS,INDUSTRY_RECIPES,INDUSTRY_RAW} from './industry.mjs';
export const STATS={
 strength:['Strength','Mighty Blow','A melee strike that hits nearby foes.'],
 perception:['Perception','Eagle Eye','Expose terrain farther away and extend your next ranged shot.'],
 endurance:['Endurance','Second Wind','Recover health and stamina.'],
 charisma:['Charisma','Rally','Heal and hasten nearby party members.'],
 intelligence:['Intelligence','Arcane Surge','Restore mana and empower your next spell.'],
 agility:['Agility','Fleet Step','Move faster for a short time.'],
 luck:['Luck','Fortune','Your next strike is a critical hit.']
};
export const WEAPONS={
 quarterstaff:{name:'Quarterstaff',line:'melee',range:1.6,damage:12,time:.65,stat:'agility',cost:{wood:3}},
 axe:{name:'Iron axe',line:'melee',range:1.2,damage:19,time:.88,stat:'strength',cost:{wood:2,ore:2}},
 sword:{name:'Longsword',line:'melee',range:1.45,damage:17,time:.69,stat:'strength',cost:{wood:1,ore:3}},
 gauntlet:{name:'Iron knuckles',line:'melee',range:.95,damage:10,time:.33,stat:'endurance',cost:{ore:2}},
 bow:{name:'Longbow',line:'ranged',range:10,damage:14,time:.75,stat:'agility',cost:{wood:4,fiber:2},ammo:'arrows'},
 crossbow:{name:'Crossbow',line:'ranged',range:13,damage:23,time:1.45,stat:'perception',cost:{wood:4,ore:2,fiber:1},ammo:'bolts'},
 ballista:{name:'Mini-ballista',line:'ranged',range:19,damage:47,time:2.8,stat:'perception',cost:{wood:10,ore:5,fiber:3},ammo:'bolts'},
 wand:{name:'Willow wand',line:'magic',range:8,damage:16,time:.63,stat:'intelligence',cost:{wood:2,crystal:1},mana:6},
 spellstaff:{name:'Runed staff',line:'magic',range:12,damage:26,time:1.3,stat:'intelligence',cost:{wood:5,crystal:3},mana:14},
 book:{name:'Grimoire',line:'magic',range:9,damage:19,time:1.12,stat:'intelligence',cost:{fiber:6,crystal:2,ore:1},mana:10}
};
export const GEAR={
 ...Object.fromEntries(Object.entries(WEAPONS).map(([k,v])=>[k,{...v,slot:'weapon'}])),
 armor:{name:'Mail armor',slot:'armor',stat:'endurance',cost:{ore:5,fiber:2},defense:6},
 leathers:{name:'Ranger leathers',slot:'armor',stat:'agility',cost:{fiber:6,wood:2},defense:3},
 robes:{name:'Runespun robes',slot:'armor',stat:'intelligence',cost:{fiber:6,crystal:2},defense:4},
 shepherdCrook:{name:"Shepherd’s crook",slot:"tool",stat:"charisma",cost:{wood:3}},
 hatchet:{name:'Forester’s hatchet',slot:'tool',stat:'strength',cost:{wood:2,ore:1}},
 pick:{name:'Miner’s pick',slot:'tool',stat:'strength',cost:{wood:2,ore:2}},
 shovel:{name:'Iron shovel',slot:'tool',stat:'endurance',cost:{wood:2,ore:1}}
};
// Spell media are hand-held implements, not ordinary weapons or forge recipes.
export const SPELL_MEDIA_GEAR=Object.freeze(['spellScroll','spellCard','spellDeck','parchmentRoll']);
Object.assign(GEAR,Object.fromEntries(SPELL_MEDIA_GEAR.map((k,i)=>[k,{name:['Spell scroll','Spell card','Spell deck','Roll of parchment'][i],slot:'weapon',stat:'intelligence',cost:{},spellMedia:true}])));
export const WOOD_SHIELD_COST=Object.freeze({wood:3,fiber:1});
// Out of the weapon and armor slots: light and shield use the same off hand.
GEAR.woodShield={name:'Wooden shield',slot:'offhand',stat:'endurance',cost:WOOD_SHIELD_COST,guardEffort:.84};
export const REALM_SPELLS={
 ember:{element:'fire',name:'Ember Orb',scroll:'scrollEmber',price:9,mana:13,range:8,damage:20,time:1.05,blast:1.10,speed:7.5,description:'A slow fire orb that bursts on impact. Your party is safe from the blast.'},
 lance:{name:'Aether Lance',scroll:'scrollLance',price:16,mana:16,range:12,damage:23,time:1.10,blast:0,speed:12,description:'A precise bolt with no splash damage.'},
 kickSoul:{name:'Kick Soul',kind:'projectile',scroll:'scrollKickSoul',price:48,mana:32,range:8,damage:0,time:1.25,blast:0,speed:9,description:'Fire a bolt that knocks the soul out of the body it hits. The untethered soul has three days to possess another vessel. The bolt deals no damage.'},
 possessBody:{name:'Possess Body',kind:'channel',scroll:'scrollPossessBody',price:55,mana:28,range:0,damage:0,time:1.10,blast:0,description:'Enter Ghost Mode: leave your body channeling and move as a white ghost. Touch an empty vessel to possess it, or channel beside it with Interact. Return to your original body while its tether holds.'},
 createHomunculus:{name:'Create Homunculus',kind:'channel',scroll:'scrollCreateHomunculus',price:64,mana:45,range:0,damage:0,time:1.10,blast:0,channelHours:24,description:'Channel for at least 24 in-game hours, then end the channel to form a pale, empty vessel in front of you. The vessel starts with no assigned SPECIAL points or natural talents.'}
};
// Old saves and cached controls used two IDs for the same projection.
export const canonicalPossessionSpell=k=>k==='ghostForm'?'possessBody':k;
export const canonicalPossessionScroll=k=>k==='scrollGhostForm'?'scrollPossessBody':k;
export function mergePossessionScrollStack(bag){
 if(!bag||!Object.hasOwn(bag,'scrollGhostForm')||!Number.isSafeInteger(bag.scrollGhostForm)||bag.scrollGhostForm<0)return false;
 const count=bag.scrollGhostForm;
 if(count)bag.scrollPossessBody=(Number.isSafeInteger(bag.scrollPossessBody)&&bag.scrollPossessBody>0?bag.scrollPossessBody:0)+count;
 delete bag.scrollGhostForm;
 return true;
}
// Ordinary merchant stock; farms and hostile camps do not sell soul scrolls.
export function realmSoulScrollStock(kind){
 switch(kind){
  case 'village':return {scrollPossessBody:1,scrollKickSoul:1};
  case 'town':return {scrollPossessBody:3,scrollKickSoul:2,scrollCreateHomunculus:1};
  case 'city':return {scrollPossessBody:5,scrollKickSoul:3,scrollCreateHomunculus:2};
  default:return {};
 }
}
// Bandage cloth is an item distinct from woven loom cloth.
export const BANDAGES=Object.freeze({
 rag:Object.freeze({name:'Rag',cost:Object.freeze({fiber:2}),heal:12,seconds:6,price:5,stabilize:null}),
 clothBandage:Object.freeze({name:'Cloth bandage',cost:Object.freeze({rag:2,fiber:1}),heal:28,seconds:8,price:13,stabilize:3}),
 wrapping:Object.freeze({name:'Wrapping',cost:Object.freeze({clothBandage:4,fiber:1}),heal:56,seconds:10,price:56,stabilize:0})
});
export const MATERIALS=['farmEgg','rawWool','freshMilk','wood','stone','dirt','wetDirt','ore','crystal','fiber','water','seed','gold','arrows','bolts',...Object.keys(INDUSTRY_ITEMS),...Object.keys(BANDAGES),...Object.values(REALM_SPELLS).map(v=>v.scroll)];
export const COMMODITIES=[...new Set([...MATERIALS,...Object.keys(GEAR)])];
export const BUILD={
 flag:['Claim flag',{},.72],
 tent:['Tent',{wood:4,fiber:3},TENT_RADIUS,1],
 hovel:['Hut',{wood:9,stone:4},1.05,2],
 house:['Hovel',{wood:15,stone:9},1.2,3],
 home:['House',{wood:19,stone:15},1.3,4],
 gatherer:['Gatherer',{wood:6,stone:3},1.30],
 well:['Well',{wood:6,stone:10},.78],
 lumber:['Lumberyard',{wood:8,stone:3},1.25],
 mine:['Mineshaft',{wood:8,stone:5},1.15],
 store:['Storehouse',{wood:7,stone:4},1.2],
 granary:['Granary',{wood:9,stone:6},1.19],
 armory:['Armory',{wood:12,stone:18},1.43],
 builder:['Construction Hut',{wood:6,stone:3,fiber:2},1.18],
 market:['Market',{wood:10,stone:6},1.2],
 bank:['Bank',{wood:7,stone:12},1.12],
 tavern:['Tavern',{wood:14,stone:8,fiber:4},1.8],
 school:['School',{wood:12,stone:7,fiber:2},1.55],
 smith:['Blacksmith',{wood:8,stone:12},1.2],
 cemetery:['Cemetery',{wood:9,stone:7},1.22],
 posthouse:['Post Office',{wood:10,stone:6,fiber:2},1.27],
 trapperYard:['Trappers yard',{wood:8,stone:3,fiber:2},1.17],
 warTent:['War tent',{wood:3,fiber:2},WAR_TENT_RADIUS,1],
 warCommand:['Command tent',{wood:5,fiber:4},1.22],
 jail:['Jail',{wood:18,stone:36},2.35],
 barracks:['Barracks',{wood:13,stone:11},1.2],
 range:['Archery range',{wood:13,stone:7},1.2],
 university:['University',{wood:12,stone:13},1.15],
 tower:['Watchtower',{wood:9,stone:16},.85],
 bloomery:['Bloomery',{wood:9,stone:16},1.28],
 joinery:['Joinery',{wood:12,stone:5},1.32],
 tannery:['Tannery',{wood:12,stone:8},1.38],
 loomhouse:['Loomhouse',{wood:12,stone:6},1.27],
 dyehouse:['Dyehouse',{wood:10,stone:12},1.30],
 pottery:['Potter’s kiln',{wood:7,stone:13},1.22],
 glassworks:['Glassworks',{wood:11,stone:18},1.38],
 gristmill:['Gristmill',{wood:14,stone:12},1.34],
 bakehouse:['Bakehouse',{wood:9,stone:13},1.25],
 farmstead:['Farmstead',{wood:10,stone:6},1.40]
};
// Worker-seconds, with larger housing tiers and specialized masonry taking longer.
const BUILD_LABOR={flag:6,tent:8,hovel:14,house:23,home:36,gatherer:12,well:18,lumber:15,mine:18,store:16,granary:18,armory:28,market:22,bank:25,builder:13,tavern:26,school:24,smith:24,barracks:29,jail:46,range:24,university:34,tower:33,cemetery:22,posthouse:21,trapperYard:21,warTent:9,warCommand:13,bloomery:29,joinery:19,tannery:25,loomhouse:21,dyehouse:25,pottery:21,glassworks:32,gristmill:29,bakehouse:23,farmstead:21};
export const structureLabor=type=>BUILD_LABOR[type]??16;
export const HOUSING=['tent','hovel','house','home'];
// Preserve serialized housing/mesh IDs: the visible chain is Tent, Hut, Hovel, House.
export const realmHousingTier=type=>HOUSING.indexOf(type);
export const realmHousingStudy='housing';
export const JOBS={gatherer:'Gatherer',lumber:'Forester',mine:'Miner',store:'Hauler',granary:'Granary Hauler',armory:'Armory Clerk',builder:'Builder',market:'Trader',bank:'Banker',tavern:'Innkeeper',school:'Teacher',posthouse:'Messenger',cemetery:'Cemetery worker',smith:'Smith',bloomery:'Smelter',joinery:'Joiner',tannery:'Tanner',loomhouse:'Weaver',dyehouse:'Dyer',pottery:'Potter',glassworks:'Glassworker',gristmill:'Miller',bakehouse:'Chef / Baker',farmstead:'Farmer'};
export const MILITARY={barracks:{line:'melee',arms:['quarterstaff','axe','sword','gauntlet'],armor:['armor','leathers']},
 range:{line:'ranged',arms:['bow','crossbow'],armor:['leathers','armor']},
 university:{line:'magic',arms:['wand','spellstaff','book'],armor:['robes','leathers']}};
export const display=k=>BUILD[k]?.[0]??GEAR[k]?.name??(Object.hasOwn(INDUSTRY_ITEMS,k)?INDUSTRY_ITEMS[k][0]:undefined)??(Object.hasOwn(BANDAGES,k)?BANDAGES[k].name:undefined)??Object.values(REALM_SPELLS).find(v=>v.scroll===k)?.name?.concat(' scroll')??({furn_feedTrough:'Livestock trough', farmEgg:'Egg', rawWool:'Wool', freshMilk:'Fresh milk', furn_bench:'Workshop Table',arrows:'Arrows',bolts:'Bolts',seed:'Tree seed',emptyBucket:'Empty bucket',wetDirt:'Wet dirt',deadTree:'Dead tree',fallenTree:'Fallen tree',deadStump:'Dead stump'})[k]??String(k).replace(/^./,x=>x.toUpperCase());
export const PRICE={farmEgg:3,rawWool:5,freshMilk:4,wood:2,stone:2,dirt:1,wetDirt:1,ore:6,crystal:10,fiber:2,water:2,seed:1,gold:1,arrows:1,bolts:2,...Object.fromEntries(Object.values(REALM_SPELLS).map(v=>[v.scroll,v.price])),...Object.fromEntries(Object.entries(INDUSTRY_ITEMS).map(([k,[,p]])=>[k,p])),...Object.fromEntries(Object.entries(BANDAGES).map(([k,v])=>[k,v.price]))};
// Raw baseline reflects renewable abundance, extraction effort and rarity.
const RAW_TRADE_PRICE=Object.freeze({
 dirt:1,water:1,wood:2,stone:2,fiber:2,seed:2,sand:1,clay:2,grain:2,
 bark:2,ash:1,meat:5,hide:5,ore:7,crystal:12,arrows:3,bolts:4,gold:1
});
const NORMAL_TRADE_PRICES=new Map();
function baselineTradePrice(k,active=new Set()){
 if(NORMAL_TRADE_PRICES.has(k))return NORMAL_TRADE_PRICES.get(k);
 if(Object.hasOwn(RAW_TRADE_PRICE,k))return RAW_TRADE_PRICE[k];
 if(Object.hasOwn(INDUSTRY_RAW,k)||active.has(k))return PRICE[k]??1;
 const recipe=INDUSTRY_RECIPES[k],gear=GEAR[k]?.spellMedia?undefined:GEAR[k];
 if(!recipe&&!gear)return Object.hasOwn(PRICE,k)?PRICE[k]:1;
 active.add(k);
 const ingredients=Object.entries(recipe?.inputs??gear.cost).reduce((sum,[part,n])=>sum+baselineTradePrice(part,active)*n,0);
 active.delete(k);
 const price=gear?Math.ceil(ingredients*1.45+({weapon:20,tool:10,armor:18}[gear.slot]??12)):
  Math.max(recipe.price,Math.ceil((ingredients+Math.max(2,recipe.seconds*.4))/recipe.count));
 NORMAL_TRADE_PRICES.set(k,price);return price;
}
export function itemPrice(k,dynamic=false){
 if(dynamic)return baselineTradePrice(k);
 return PRICE[k]??Object.entries(GEAR[k]?.cost??{}).reduce((n,[t,c])=>n+PRICE[t]*c,6);
}
