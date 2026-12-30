import {CLASS_PROPS} from './subclass-props.mjs';
import {FOOD_NUTRITION} from './food-items.mjs';
import {buildingWorkRate} from './building-levels.mjs';
import {GEOLOGY_GOODS} from './voxel-materials.mjs';
import {FURNITURE_ITEMS,isWorkshopFurniture} from './architecture.mjs';
// Stock components shared by factories, stores, market baskets and wagon trade.
export const REALM_FORAGE={
 blackberry:['Blackberries',3,35],salmonberry:['Salmonberries',3,34],
 huckleberry:['Huckleberries',4,38],serviceberry:['Serviceberries',3,36],wildGreens:['Wild greens',2,20],woodSorrel:['Wood sorrel',2,17],forestMushroom:['Forest mushrooms',4,28]
};
export const INDUSTRY_RAW={
 ...GEOLOGY_GOODS,
 woodShavings:['Wood shavings',1],
 fernFrond:['Fern fronds',1],moss:['Moss',1],wildflower:['Wildflowers',2],leafLitter:['Leaf litter',1],sedgeReed:['Sedge reeds',2],
 classVenomSalve:['Graft healing salve',12],classBrokenSpokeClub:['Broken wheel-spoke club',2],
 snow:['Snow',1],ice:['Ice',2],
 ...Object.fromEntries(Object.entries(REALM_FORAGE).map(([k,[name,price]])=>[k,[name,price]])),
 driedFruit:['Dried fruit',3],meat:['Meat',4],sand:['Sand',1],clay:['Clay',2],hide:['Raw hide',4],feather:['Feathers',2],manure:['Manure',1],grain:['Grain',2],bark:['Tannin bark',2],ash:['Wood ash',1]
};
export const INDUSTRY_STATIONS={
 bloomery:'Bloomery',joinery:'Joinery',tannery:'Tannery',loomhouse:'Loomhouse',dyehouse:'Dyehouse',
 pottery:'Potter’s kiln',glassworks:'Glassworks',gristmill:'Gristmill',bakehouse:'Bakehouse kitchen',farmstead:'Farmstead',tavern:'Tavern kitchen & brewery'
};
// Small field conversions use the same inventory spending and output path as other hand crafts.
export const WOODLAND_CRAFTS=Object.freeze({
 reedFiber:{name:'Strip sedge reeds',item:'fiber',count:2,inputs:{sedgeReed:2},description:'Strip and dry the tough reeds into usable fiber.'},
 fernCompost:{name:'Prepare fern compost',item:'compost',count:1,inputs:{fernFrond:2,leafLitter:2},description:'Mix fern fronds with fallen leaves for garden compost.'},
 mossCompost:{name:'Prepare moss compost',item:'compost',count:1,inputs:{moss:2,leafLitter:2},description:'Mix moss and fallen leaves into moisture-retaining compost.'},
 flowerDye:{name:'Crush flower pigment',item:'dye',count:1,inputs:{wildflower:2,water:1,ash:1},description:'Crush the petals with water and ash into dyestuff for woven cloth.'}
});
const industrialRecipes=[
 ...Object.values(CLASS_PROPS).filter(o=>o.recipe).map(o=>o.recipe),
 ['shepherdCrook',"Shepherd’s crook",8,'workshop','Carve a shepherd’s crook',{wood:3},1,5],
 ['cheese','Farm cheese',9,'farmstead','Press cheese',{freshMilk:2,cloth:1},2,12],
 ['farmMeal','Farm meal',8,'bakehouse','Cook a farm meal',{farmEgg:1,meat:1,wood:1},2,11],
 ['woolYarn','Wool yarn',5,'loomhouse','Spin fleece',{rawWool:2},3,8],
 ['woolCloth','Wool cloth',11,'loomhouse','Weave wool cloth',{woolYarn:3},2,12],
 ['compost','Compost',3,'farmstead','Mix and mature compost',{manure:2,fiber:1},2,17],
 ['ash','Wood ash',1,'bloomery','Burn a small ash batch',{wood:2},2,7],
 ['bark','Tannin bark',2,'joinery','Strip tanning bark',{wood:2},2,7],
 ['charcoal','Charcoal',3,'bloomery','Charcoal clamp',{wood:3},5,12],
 ['ironBloom','Iron bloom',11,'bloomery','Smelt an iron bloom',{ore:3,charcoal:2},2,18],
 ['ironBar','Iron bar',16,'smith','Hammer iron bars',{ironBloom:2,charcoal:1},2,12],
 ['ironFittings','Iron fittings',19,'smith','Forge fittings',{ironBar:2,charcoal:1},2,10],
 ['horseshoes','Horseshoes',12,'smith','Forge horseshoes',{ironBar:1,charcoal:1},2,8],
 ['shears','Hand shears',11,'smith','Forge livestock shears',{ironBar:1,wood:1},1,8],
 ['lockpick','Lockpick',15,'smith','Forge lockpicks',{ore:2,charcoal:1},2,14],
 ['plank','Sawn boards',2,'joinery','Saw boards',{wood:3},4,7],
 ['wetPaperSheet','Wet paper sheet',3,'joinery','Pulp wood shavings with water',{woodShavings:1,water:1},1,6],
 ['dryPaperSheet','Dry paper sheet',4,'dryingRack','Dry a paper sheet',{wetPaperSheet:1},1,12],
 ['paper','Paper',2,'cuttingBench','Cut a dried sheet into paper',{dryPaperSheet:1},4,4],
 ['blankSpellCard','Blank spell card',1,'cuttingBench','Cut paper into cards',{paper:1},4,3],
 ['driedMeat','Dried meat',5,'dryingRack','Dry meat',{meat:2},2,15],
 ['straw','Straw',2,'dryingRack','Dry fiber into straw',{fiber:3},3,10],
 ['spellDeck','Spell deck',7,'cuttingBench','Make an empty spell deck',{plank:1,fiber:1},1,5],
 ['parchmentRoll','Roll of parchment',9,'researchBench','Make a parchment roll',{paper:2,wood:1},1,6],
 ['barrel','Barrel',10,'joinery','Cooper a barrel',{plank:3,ironFittings:1},2,12],
 ['wheel','Cart wheel',13,'joinery','Build wheels',{plank:4,ironFittings:1},2,13],
 ['boatHull','Boat hull section',9,'joinery','Shape and caulk a hull section',{plank:4,fiber:2},1,9],
 ['boatBench','Boat bench',3,'joinery','Make a boat bench',{plank:1},1,4],
 ['boatOars','Pair of oars',5,'joinery','Carve a pair of oars',{wood:1,plank:1},1,6],
 ['tannin','Tannin liquor',4,'tannery','Steep tanning liquor',{bark:2,water:1},2,7],
 ['leather','Leather',8,'tannery','Tan hides',{hide:2,tannin:2,water:1},2,14],
 ['strap','Leather straps',4,'tannery','Cut leather straps',{leather:2},4,7],
 ['yarn','Spun yarn',3,'loomhouse','Spin fiber',{fiber:3},3,7],
 ['cloth','Woven cloth',7,'loomhouse','Weave cloth',{yarn:4},2,12],
 ['canvas','Canvas',9,'loomhouse','Weave heavy canvas',{yarn:5},2,12],
 ['dye','Dyestuff',3,'dyehouse','Render an ash-and-berry dye',{blackberry:1,ash:1,water:1},2,8],
 ['dyedCloth','Dyed cloth',9,'dyehouse','Dye woven cloth',{cloth:2,dye:2,water:1},2,10],
 ['fullcloth','Fulled cloth',11,'dyehouse','Full woven cloth',{cloth:2,water:2,ash:1},2,10],
 ['brick','Fired bricks',3,'pottery','Fire clay bricks',{clay:3,wood:1},3,12],
 ['pot','Earthenware pot',7,'pottery','Throw and fire pots',{clay:3,charcoal:1},2,13],
 ['glass','Glass',7,'glassworks','Melt glass batch',{sand:3,ash:2,charcoal:1},2,15],
 ['bottle','Glass bottle',10,'glassworks','Blow bottles',{glass:2,charcoal:1},2,12],
 ['flour','Flour',3,'gristmill','Grind grain',{grain:3},3,8],
 ['meal','Coarse meal',2,'gristmill','Mill coarse meal',{grain:2},3,6],
 ['dough','Bread dough',3,'bakehouse','Mix and knead dough',{flour:2,water:1},3,6],
 ['bread','Bread',5,'bakehouse','Bake bread',{dough:3,wood:1},3,13],
 ['stew','Pottage',6,'bakehouse','Simmer pottage',{meal:2,meat:1,water:2,wood:1},3,10],
 ['grain','Grain',2,'farmstead','Sow, water, and reap grain',{grain:1,water:2},5,65],
 ['malt','Malted grain',4,'tavern','Steep grain, germinate and dry the malt',{grain:3,water:1,wood:1},3,28],
 ['wort','Sweet wort',5,'tavern','Mash malt and boil the wort',{malt:3,water:4,wood:1},4,16],
 ['beer','Beer (ale)',8,'tavern','Ferment the cooled wort in a covered barrel',{wort:4},4,100],
 ['herbalTea','Herbal infusion',5,'bakehouse','Steep wild herbs in hot water',{woodSorrel:1,water:2,wood:1},2,6],
 ['berryJuice','Berry juice',6,'bakehouse','Press and strain berries',{blackberry:2,water:1},2,7],
 ['roastMeat','Roast meat',7,'bakehouse','Roast meat over the hearth',{meat:2,wood:1},2,10],
 ['berryPreserve','Berry preserve',7,'bakehouse','Slow-cook berries into preserves',{serviceberry:3,wood:1},2,12],
 ...Object.values(FURNITURE_ITEMS).map(o=>[o.item,o.name,o.price,'joinery','Make '+o.name.toLowerCase(),o.cost,1,5])
];
export const INDUSTRY_RECIPES=Object.fromEntries(industrialRecipes.map(([item,name,price,station,label,inputs,count,seconds])=>[item,{item,name,price,station,label,inputs,count,seconds}]));
export const INDUSTRY_ITEMS={...INDUSTRY_RAW,...Object.fromEntries(industrialRecipes.map(([key,name,price])=>[key,[name,price]]))};
const industrialOwn=(o,k)=>Object.hasOwn(o,k);
const industrialLookup=(o,k)=>typeof k==='string'&&industrialOwn(o,k)?o[k]:undefined;
const industrialQty=(pack,k)=>industrialOwn(pack,k)&&Number.isSafeInteger(pack[k])&&pack[k]>0?pack[k]:0;
const industrialSet=(pack,k,n)=>{if(n)pack[k]=n;else delete pack[k];};
const industrialOk=message=>({ok:true,message}),industrialBad=message=>({ok:false,message});
const industrialCanPay=(pack,cost)=>Object.entries(cost).every(([k,n])=>industrialQty(pack,k)>=n);
const industrialCanAdd=(pack,k,n)=>Number.isSafeInteger(industrialQty(pack,k)+n);
const industrialPay=(pack,cost)=>{for(const [k,n] of Object.entries(cost))industrialSet(pack,k,industrialQty(pack,k)-n);};

export const INDUSTRY_FOOD=FOOD_NUTRITION;
export const LOCKPICK_SKILL_TEXT='Requires Perception 5, or Perception 3 and 6 crafted trigger assemblies.';
export function lockpickCraftReady(p){
 const perception=p.stats?.perception??1,practice=p.gearSkills?.latch??0;
 return perception>=5||perception>=3&&practice>=6;
}
export const activeIndustryBatch=p=>p.industryBatch??null;
// This is a release migration, not a generation toggle: existing realms keep
// their stock and batches. New orders start using the current plans.
export function enableStationCrafting(s){
 if(!s||s.stationCraftingVersion===1)return false;
 s.stationCraftingVersion=1;return true;
}
const handFurnitureKinds=new Set(['bench','basket','bowl','slate','logs','log','ledger','target','brazier','hearth','standingTorch','handTorch','timber','baskets','cookware','firewood']);

const manufacturedFurnitureInputs={
 campaignMap:{plank:2,fiber:1},barrel:{plank:3,ironFittings:1},
 shelf:{plank:3,ironFittings:1},desk:{plank:4,ironFittings:1},
 rack:{plank:2,ironFittings:1},mine:{plank:2,ironFittings:1},cart:{plank:3,wheel:2,ironFittings:1},
 ore:{ore:2,plank:1},crate:{plank:2,ironFittings:1},sack:{cloth:2,fiber:1},
 counter:{plank:4,ironFittings:1},scales:{plank:1,ironFittings:2},
 chest:{plank:3,ironFittings:2},table:{plank:4,ironFittings:1},
 forge:{brick:4,ironFittings:2},anvil:{ironBar:3},cot:{plank:3,cloth:2},
 books:{plank:3,ironFittings:1},lectern:{plank:3,ironFittings:1},
 crib:{plank:3,cloth:1,ironFittings:1},stool:{plank:2,wood:1},
 kiln:{brick:4,clay:2},vat:{plank:4,ironFittings:1},loom:{plank:4,yarn:2},
 wheel:{plank:2,ironFittings:1},jar:{pot:1},millstone:{stone:4,ironFittings:1},
 loaf:{bread:1},wallSconce:{wood:1,ironFittings:1,fiber:1},
 lanternPost:{plank:4,ironFittings:2,glass:1},lantern:{wood:1,ironFittings:2,glass:1},
 handcart:{plank:3,wheel:2,ironFittings:1},toolrack:{plank:2,ironFittings:1},
 wares:{plank:2,cloth:1},ceramics:{plank:1,pot:2}
};
const industry185=Object.fromEntries(Object.values(INDUSTRY_RECIPES).map(r=>{
 const def=FURNITURE_ITEMS[r.item];
 if(def&&!handFurnitureKinds.has(def.kind))return [r.item,{...r,station:'smith',
  inputs:manufacturedFurnitureInputs[def.kind]??r.inputs,seconds:Math.max(9,r.seconds)}];
 if(r.item==='barrel'||r.item==='wheel')return [r.item,{...r,station:'smith'}];
 return [r.item,r];
}));
industry185.bolts={item:'bolts',name:'Bolts',label:'Assemble bolts',station:'smith',inputs:{ironFittings:1,wood:1},count:8,seconds:6};
// Route new carpentry to the furnishing; paid blacksmith batches retain their saved recipe and station.
const workshopItems=Object.values(FURNITURE_ITEMS).filter(o=>isWorkshopFurniture(o.kind));
const industry186={...industry185,...Object.fromEntries(workshopItems.map(o=>{
 const old=industry185[o.item]; return [o.item,{...old,station:'workshop',
  inputs:manufacturedFurnitureInputs[o.kind]??o.cost,seconds:Math.max(7,old.seconds)}];
}))};
// Workbench work assembles finished wood, cloth, hardware and pottery;
// it does not make iron fittings, fire the ceramics or smelt the metal.
const smithFurniture=new Set(['mine','cart','scales','forge','anvil','wallSconce','lanternPost','lantern',
 'handcart','warRam','warCatapult','warTrebuchet','musterBell']);
const currentIndustries={...industry186,barrel:INDUSTRY_RECIPES.barrel,wheel:INDUSTRY_RECIPES.wheel};
for(const def of Object.values(FURNITURE_ITEMS)){
 const r=industry186[def.item];
 if(smithFurniture.has(def.kind)||r.station==='workshop')continue;
 const station=handFurnitureKinds.has(def.kind)||['sack','ore','loaf'].includes(def.kind)?'hand':
  def.kind==='barrel'?'joinery':def.kind==='jar'?'pottery':'workshop';
 currentIndustries[def.item]={...r,station};
}
// Production fixtures must be constructible before the goods they make.
// Retain v3 for existing paid orders; never reinterpret a prior batch.
const progressionFixtureRecipes={
 furn_forge:{station:'workshop',inputs:{stone:4,ore:2}},
 furn_anvil:{station:'workshop',inputs:{stone:3,ore:3}},
 furn_kiln:{station:'workshop',inputs:{stone:4,clay:2}},
 furn_loom:{station:'workshop',inputs:{plank:4,fiber:2}},
 furn_vat:{station:'workshop',inputs:{plank:4,fiber:1}},
 furn_wheel:{station:'workshop',inputs:{plank:2,wood:1}},
 furn_millstone:{station:'workshop',inputs:{stone:4,wood:1}}
};
const industryV4={...currentIndustries,...Object.fromEntries(Object.entries(progressionFixtureRecipes).map(([item,change])=>[item,{...currentIndustries[item],...change}]))};
// Preserve version 4 paid saw orders; only new orders produce a shavings coproduct.
const industryV5={...industryV4,plank:{...industryV4.plank,byproducts:{woodShavings:2}}};
export function industryOutputs(r){return r?{[r.item]:r.count,...(r.byproducts??{})}:{};}
export const industryOutputLabel=(r,display=k=>INDUSTRY_ITEMS[k]?.[0]??k)=>Object.entries(industryOutputs(r)).map(([k,n])=>n+' '+display(k)).join(' + ');
export const canHandcraftFurniture=(s,def)=>!!def&&
 (s?.stationCraftingVersion!==1||industryRecipe(def.item,s)?.station==='hand');
export function handFurnitureCost(s,def){
 return s?.stationCraftingVersion===1?industryRecipe(def.item,s)?.inputs??def.cost:def.cost;
}
export function recipeStationName(station){
 return station==='hand'?'By hand':station==='smith'?'Blacksmith forge':station==='workshop'?'Workshop Table':
  ({dryingRack:'Drying rack',cuttingBench:'Cutting bench',researchBench:'Research bench'})[station]??industrialLookup(INDUSTRY_STATIONS,station)??'Workshop';
}
const tavernKitchenItems=new Set(['herbalTea','berryJuice','roastMeat','berryPreserve','stew','farmMeal','bread']);
export function industryRecipeAtStation(k,s,station){
 const r=industryRecipe(k,s);if(!r)return undefined;
 return r.station===station?r:station==='workshop'&&['boatHull','boatBench','boatOars'].includes(k)?{...r,station}:station==='tavern'&&tavernKitchenItems.has(k)?{...r,station}:undefined;
}
export function industryRecipe(k,s){
 if(['cheese','farmMeal','woolYarn','woolCloth','compost'].includes(k)&&s?.husbandry?.version!==1)return undefined;
 return adjustedIndustryRecipe(industrialLookup(s?.stationCraftingVersion===1?industryV5:INDUSTRY_RECIPES,k),s);
}
function adjustedIndustryRecipe(r,s){
 // Options are sanitized by world state; do not import world here: rules
 // initializes its item index from this module before world can load.
 if(r?.item!=='bolts')return r;
 const value=k=>Number.isFinite(s?.options?.[k])?s.options[k]:null;
 const scale=value('gearCost')??1;
 const inputs=scale===1?r.inputs:Object.fromEntries(Object.entries(r.inputs)
  .map(([k,n])=>[k,Math.round(n*scale)]).filter(([,n])=>n>0));
 return {...r,count:value('ammoYield')??8,inputs};
}
function industryStationIndex(recipes){
 const result=new Map();
 for(const r of Object.values(recipes)){
  if(!result.has(r.station))result.set(r.station,[]);
  result.get(r.station).push(r);
 }
 return result;
}
const previousIndustryByStation=industryStationIndex(INDUSTRY_RECIPES),currentIndustryByStation=industryStationIndex(industryV5);
const industryNoRecipes=Object.freeze([]);
export const industryRecipes=(station,s)=>{
 const modern=s?.stationCraftingVersion===1;
 const candidates=(modern?currentIndustryByStation:previousIndustryByStation).get(station)??industryNoRecipes;
 const list=s?.husbandry?.version===1?candidates:candidates.filter(r=>!['cheese','farmMeal','woolYarn','woolCloth','compost'].includes(r.item));
 return station==='tavern'?[...list,...[...tavernKitchenItems].map(k=>industryRecipeAtStation(k,s,station)).filter(Boolean)]:modern&&station==='smith'?list.map(r=>r.item==='bolts'?industryRecipe(r.item,s):r):list;
};
export const savedIndustryRecipe=(q,s)=>{
 const version=q?.recipeVersion??0;
 // Never re-route an already paid batch because a recipe moved.
 const catalogue=version>=5?industryV5:version>=4?industryV4:version>=3?currentIndustries:version===2?industry186:version===1?industry185:INDUSTRY_RECIPES;
 const r=adjustedIndustryRecipe(industrialLookup(catalogue,q?.item),s);
 return r?{...r,...(q.recipeInputs?{inputs:q.recipeInputs,count:q.recipeCount}:{}),...(q.recipeStation==='tavern'&&tavernKitchenItems.has(r.item)?{station:'tavern'}:{})}:r;
};
export const industryJobSnapshot=(s,r)=>s.stationCraftingVersion===1?
 {recipeVersion:industryV5[r.item]!==industryV4[r.item]?5:industryV4[r.item]!==currentIndustries[r.item]?4:currentIndustries[r.item]!==industry186[r.item]?3:r.station==='workshop'?2:1,
  ...(r.station==='tavern'&&tavernKitchenItems.has(r.item)?{recipeStation:'tavern'}:{}),...(r.item==='bolts'?{recipeInputs:{...r.inputs},recipeCount:r.count}:{})}:r.station==='tavern'&&tavernKitchenItems.has(r.item)?{recipeStation:'tavern'}:{};

export const industryStation=station=>station==='smith'||industrialOwn(INDUSTRY_STATIONS,station);
export const industryBatchSeconds=(recipe,building,joineryBonus=0)=>recipe.seconds/buildingWorkRate(building)*(1-((recipe.inputs?.wood||recipe.inputs?.plank)?Math.min(.35,Math.max(0,joineryBonus)):0));
export function workshopAction(s,p,b,a,spend=null,joineryBonus=0){
 if(!Number.isInteger(p.role)||p.role<1||p.ghost)return industrialBad('No active workshop visitor.');
 if(a.mode==='recover'){
  const q=activeIndustryBatch(p),r=savedIndustryRecipe(q,s);
  if(!q||!r||s.buildings[q.station]?.hp>0)return industrialBad('There is no retired work order to recover.');
  const inputs=q.freePlay===true?{}:r.inputs;
  if(Object.entries(inputs).some(([k,n])=>!industrialCanAdd(p.pack,k,n)))return industrialBad('Your pack cannot hold the recovered ingredients.');
  for(const [k,n] of Object.entries(inputs))industrialSet(p.pack,k,industrialQty(p.pack,k)+n);
  delete p.industryBatch;
  return industrialOk(q.freePlay===true?'Closed the work order. No ingredients were paid for this batch.':'Recovered the ingredients from the ruined workshop.');
 }
 if(!b||b.hp<=0||!industryStation(b.type)||p.inside!==b.id||Math.round(p.houseHeight??0)!==0||p.houseRamp!=null||p.ghost)return industrialBad('Enter the matching workshop at street level.');
 const q=activeIndustryBatch(p);
 if(a.mode==='claim'){
  if(!q||q.station!==b.id||s.time<q.ready)return industrialBad('Your batch has not finished.');
  const rec=savedIndustryRecipe(q,s);
  if(!rec||rec.station!==b.type||Object.entries(industryOutputs(rec)).some(([k,n])=>!industrialCanAdd(p.pack,k,n)))return industrialBad('Your pack cannot hold this batch.');
  for(const [k,n] of Object.entries(industryOutputs(rec)))industrialSet(p.pack,k,industrialQty(p.pack,k)+n);
  delete p.industryBatch;
  return industrialOk('Collected '+industryOutputLabel(rec)+'.');
 }
 const rec=industryRecipeAtStation(a.item,s,b.type);
 if(a.mode!=='start'||!rec||rec.station!==b.type)return industrialBad('This workshop does not make that product.');
 if(q)return industrialBad('Collect your current batch first.');
 if(rec.item==='lockpick'&&!lockpickCraftReady(p))return industrialBad(LOCKPICK_SKILL_TEXT);
 if(spend){const paid=spend(rec.inputs);if(!paid.ok)return industrialBad(paid.message);}
 else{
  if(!industrialCanPay(p.pack,rec.inputs))return industrialBad('Bring the listed ingredients in your pack.');
  industrialPay(p.pack,rec.inputs);
 }
 p.industryBatch={station:b.id,item:rec.item,...industryJobSnapshot(s,rec),...(s.freePlay===true?{freePlay:true}:{}),duration:industryBatchSeconds(rec,b,joineryBonus),ready:s.time+industryBatchSeconds(rec,b,joineryBonus)};
 return industrialOk(rec.label+' begun. Come back for the finished batch.');
}

// Generated merchants begin with industrialRegional raw supplies. Their manufactured
// goods are made from those stocks using the same industrialRecipes as the player.
const industrialRawStock={
 farm:{grain:35,hide:8,bark:5,clay:4,sand:4,ash:4},
 village:{grain:21,hide:12,bark:15,clay:16,sand:12,ash:8},
 town:{grain:38,hide:18,bark:24,clay:24,sand:24,ash:18},
 city:{grain:60,hide:30,bark:38,clay:42,sand:46,ash:28}
};
const industrialRegional={
 farm:['meal','flour','dough','bread','stew'],
 village:['plank','wetPaperSheet','dryPaperSheet','paper','driedMeat','straw','yarn','cloth','canvas','charcoal','tannin','leather','strap','brick','pot','flour','meal','dough','bread','stew'],
 town:['charcoal','ironBloom','ironBar','ironFittings','horseshoes','plank','wetPaperSheet','dryPaperSheet','paper','blankSpellCard','driedMeat','straw','spellDeck','parchmentRoll','barrel','wheel','tannin','leather','strap','yarn','cloth','canvas','dye','dyedCloth','fullcloth','brick','pot','flour','meal','dough','bread','stew'],
 city:industrialRecipes.map(r=>r[0]).filter(k=>k!=='grain'&&k!=='lockpick'&&!k.startsWith('furn_'))
};
export const industryRawStock=kind=>industrialRawStock[kind]??{};
export function produceMarketGoods(kind,stock,days=1){
 const catalog=industrialRegional[kind]??[];
 // One logical production pass per simulated day, capped against huge gaps.
 for(let i=0;i<Math.min(5,days);i++)for(const key of catalog){
  const r=industryV5[key];
  if(industrialQty(stock,key)>=(kind==='city'?12:kind==='town'?8:5)||!industrialCanPay(stock,r.inputs)||Object.entries(industryOutputs(r)).some(([k,n])=>!industrialCanAdd(stock,k,n)))continue;
  industrialPay(stock,r.inputs);for(const [k,n] of Object.entries(industryOutputs(r)))industrialSet(stock,k,industrialQty(stock,k)+n);
 }
}
