// Food is a category, not a physical stack. Every transfer keeps its item ID.
export const FOOD_FORAGE_NUTRITION=Object.freeze({blackberry:35,salmonberry:34,huckleberry:38,serviceberry:36,wildGreens:20,woodSorrel:17,forestMushroom:28});
export const FOOD_NUTRITION=Object.freeze({meat:30,driedMeat:30,bread:46,stew:52,cheese:42,farmMeal:54,roastMeat:48,berryPreserve:38,
 driedFruit:36,farmEgg:23,freshMilk:25,grain:14,...FOOD_FORAGE_NUTRITION});
export const DRINK_HYDRATION=Object.freeze({water:36,beer:28,herbalTea:40,berryJuice:38});
export const isDrinkItem=k=>typeof k==='string'&&Object.hasOwn(DRINK_HYDRATION,k);
const foodIngredientSet=new Set(['flour','meal','dough']);
export const LEGACY_FOOD_REPLACEMENT='driedFruit';
export const isEdibleFood=k=>typeof k==='string'&&Object.hasOwn(FOOD_NUTRITION,k);
export const isFoodItem=k=>isEdibleFood(k)||foodIngredientSet.has(k);
export const foodBagQuantity=(bag,k)=>Number.isFinite(bag?.[k])&&bag[k]>0?bag[k]:0;
export function foodAmount(bag,accepts=isEdibleFood){
 let n=0;
 for(const k of Object.keys(bag??{}))if(accepts(k))n+=foodBagQuantity(bag,k);
 return n;
}
export function firstFoodItem(bag,accepts=isEdibleFood){
 return Object.keys(bag??{}).find(k=>accepts(k)&&foodBagQuantity(bag,k)>0)??null;
}
export function migrateLegacyFoodBag(bag){
 if(!bag||!Object.hasOwn(bag,'food'))return false;
 const old=foodBagQuantity(bag,'food');delete bag.food;
 if(old)bag[LEGACY_FOOD_REPLACEMENT]=foodBagQuantity(bag,LEGACY_FOOD_REPLACEMENT)+old;
 return true;
}
// Traverse recognized physical ledgers only. Actor Food meters, forage-node
// yields, trough feed totals and required-food categories are not inventory.
const foodLedgerKeys=new Set(['pack','stock','cargo','purse','householdGoods','basket','reserve','reserves',
 'goods','inventory','consignment','depot','take','give','raw','buy','sell','deposit','withdraw','delivery','supplies']);
const nonInventoryRealmData=new Set(['earth','waters','fineWater','fineEarth','fineSnow','fineSoil','waterFeeds','nodes','roads','roadLinks','footpaths','roadTypes','knownHex','heights','vision','mapFog','shownGround','chunks','familyTree','snowWater','lineOfSight']);
export function migrateLegacyRealmFood(s){
 if(!s||s.namedFoodVersion===1)return false;
 const seen=new Set();const stack=[[s,null]];
 while(stack.length){
  const [v,key]=stack.pop();
  if(!v||typeof v!=='object'||seen.has(v))continue;
  seen.add(v);
  if(key==='husbandryHand'&&v.item==='food')v.item=LEGACY_FOOD_REPLACEMENT;
  if(foodLedgerKeys.has(key)&&typeof v.food==='number'&&migrateLegacyFoodBag(v)){
   // No legacy generic-food lot was eligible to certify a manufactured loaf.
   // Converted rations remain edible or tradeable from a player's inventory.
  }
  if(key==='reserves'||key==='supplies'){
   for(const b of Object.values(v))if(b&&typeof b==='object'&&typeof b.food==='number')migrateLegacyFoodBag(b);
  }
  for(const [k,c] of Object.entries(v))if(c&&typeof c==='object'&&!nonInventoryRealmData.has(k))stack.push([c,k]);
 }
 s.namedFoodVersion=1;return true;
}
