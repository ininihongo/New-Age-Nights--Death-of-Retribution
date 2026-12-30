import {CLASS_PROPS} from './subclass-props.mjs';
// Carry weights are authored per whole item. Values are hundredths of one
// weight unit, so capacity checks never depend on decimal rounding.
const CARRY_MASS=Object.freeze({
 ...Object.fromEntries(Object.entries(CLASS_PROPS).map(([k,o])=>[k,o.mass])),
 gold:0,farmEgg:12,rawWool:18,freshMilk:38,feather:5,manure:40,compost:35,cheese:22,farmMeal:37,woolYarn:20,woolCloth:36,wood:500,stone:250,dirt:100,wetDirt:132,ore:300,crystal:35,fiber:10,driedFruit:50,water:65,emptyBucket:35,seed:5,arrows:5,bolts:8,
 fernFrond:8,moss:10,wildflower:6,leafLitter:8,sedgeReed:14,wildGreens:12,woodSorrel:8,forestMushroom:15,
 snow:25,ice:100,blackberry:12,salmonberry:12,huckleberry:10,serviceberry:10,meat:70,
 sand:110,clay:125,hide:100,grain:40,malt:40,wort:65,beer:65,herbalTea:65,berryJuice:65,roastMeat:45,berryPreserve:40,bark:35,ash:15,
 quartz:65,feldspar:125,calcite:125,coal:110,goldOre:375,silverOre:325,copperOre:275,zincOre:225,
 granite:250,basalt:275,gabbro:300,mica:35,amphibole:165,pyroxene:150,peridotite:240,olivine:80,garnet:30,diamond:8,
 charcoal:45,ironBloom:230,ironBar:180,ironFittings:95,horseshoes:75,lockpick:12,
 woodShavings:25,wetPaperSheet:45,dryPaperSheet:12,paper:3,blankSpellCard:1,spellCard:1,spellScroll:4,spellDeck:35,parchmentRoll:120,driedMeat:45,straw:5,
 boatHull:600,boatBench:250,boatOars:190,plank:195,barrel:700,wheel:550,tannin:60,leather:55,strap:15,yarn:15,cloth:25,canvas:45,
 dye:25,dyedCloth:30,fullcloth:35,brick:155,pot:90,glass:80,bottle:35,flour:35,meal:40,dough:55,bread:55,stew:85,
 rag:12,clothBandage:22,wrapping:55,
 quarterstaff:220,axe:200,sword:185,gauntlet:65,bow:115,crossbow:325,ballista:1250,
 wand:35,spellstaff:350,book:150,armor:950,leathers:430,robes:175,shepherdCrook:110,hatchet:125,pick:275,shovel:210,woodShield:340,
 sack:45,bag:80,backpack:125,pack:70,battlePlan:10,gear:100,rune:20,
 furn_campaignMap:450,furn_basket:65,furn_barrel:700,furn_shelf:450,furn_bowl:40,furn_slate:115,furn_desk:1350,
 furn_dryingRack:500,furn_cuttingBench:650,furn_researchBench:750,furn_bench:750,furn_seatBench:830,furn_chair:550,furn_logs:950,furn_log:480,furn_rack:600,furn_mine:850,furn_cart:1400,furn_ore:500,
 furn_crate:350,furn_sack:55,furn_counter:1350,furn_scales:200,furn_chest:1100,furn_table:1150,furn_ledger:60,
 furn_forge:2650,furn_anvil:3200,furn_cot:950,furn_target:600,furn_books:1250,furn_lectern:550,furn_crib:850,
 furn_stool:350,furn_brazier:700,furn_kiln:2800,furn_vat:1400,furn_loom:1400,furn_wheel:900,furn_jar:95,
 furn_millstone:3400,furn_loaf:55,furn_hearth:1800,furn_standingTorch:440,furn_wallSconce:120,
 furn_lanternPost:950,furn_handTorch:55,furn_lantern:140,
 furn_yard_warRam:2900,furn_yard_warCatapult:3800,furn_yard_warTrebuchet:4900,furn_yard_musterBell:1050,
 furn_yard_handcart:1350,furn_yard_timber:950,furn_yard_baskets:160,furn_yard_cookware:400,furn_yard_toolrack:850,
 furn_yard_wares:700,furn_yard_ceramics:850,furn_yard_firewood:350
});
const PART_MASS=Object.freeze({
 stave:165,wrap:15,haft:65,axeHead:110,blade:110,guard:50,knuckles:55,limb:70,string:12,
 stock:100,latch:50,frame:850,windlass:300,focus:20,greaterFocus:105,binding:65,leaves:45,
 mail:760,buckles:55,lining:105,hide:300,cloth:75,thread:22,pickHead:145,shovelHead:130
});
export const cargoUsesMass=s=>s?.cargoMassVersion===1;
export const itemMassTicks=item=>Object.hasOwn(CARRY_MASS,item)?CARRY_MASS[item]:
 typeof item==='string'&&item.startsWith('part:')?(Object.hasOwn(PART_MASS,item.slice(5))?PART_MASS[item.slice(5)]:60):
 typeof item==='string'&&item.startsWith('scroll')?10:100;
export const itemMass=item=>itemMassTicks(item)/100;
export const formatMass=n=>Number.isFinite(n)?String(Math.round(n*100)/100):'—';
export function cargoUnits(s,item){
 return cargoUsesMass(s)?itemMassTicks(item):item==='gold'?0:100;
}
export function itemBagUnits(s,bag){
 let units=0;
 for(const [item,n] of Object.entries(bag??{}))if(Number.isFinite(n)&&n>0)units+=n*cargoUnits(s,item);
 return units;
}
export const itemBagWeight=(s,bag)=>itemBagUnits(s,bag)/100;
export function cargoQuantity(s,item,freeWeight){
 const per=cargoUnits(s,item);
 if(!per||freeWeight===Infinity)return Infinity;
 return Number.isFinite(freeWeight)?Math.max(0,Math.floor(Math.round(freeWeight*100)/per)):0;
}
