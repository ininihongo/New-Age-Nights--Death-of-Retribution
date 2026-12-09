// Plan the whole recipe before touching any inventory. Only loose sources
// supplied by the realm's reach/ownership checks can participate.
const craftCount=(items,key)=>Object.hasOwn(items??{},key)&&Number.isFinite(items[key])?Math.max(0,items[key]):0;
export function planGroundCraft(cost,carried,piles){
 const wants=Object.entries(cost??{}).filter(([,n])=>Number.isFinite(n)&&n>0);
 const plan=[],ordered=wants.some(([k,n])=>craftCount(carried,k)<n)?piles():[];
 let freed=0;
 for(const [item,total] of wants){
  let left=total;
  const worn=Math.min(left,craftCount(carried,item));
  if(worn){plan.push({pile:null,item,qty:worn});left-=worn;if(item!=='gold')freed+=worn;}
  if(left&&item!=='gold')for(const pile of ordered){
   const qty=Math.min(left,craftCount(pile.pack,item));
   if(!qty)continue;
   plan.push({pile,item,qty});left-=qty;
   if(left<=1e-8)break;
  }
  // A recipe may use a scaled cost; never let numeric dust reject
  // mathematically equivalent stacks or grant an incomplete recipe.
  if(left>1e-8)return null;
 }
 return {plan,freed};
}

export function groundCraftAvailability(carried,piles,onlyGround){
 const totals=Object.create(null);
 const add=(item,qty)=>{if(Number.isFinite(qty)&&qty>0)totals[item]=(totals[item]??0)+qty;};
 if(!onlyGround)for(const [item,qty] of Object.entries(carried??{}))add(item,qty);
 for(const pile of piles)for(const [item,qty] of Object.entries(pile.pack))if(item!=='gold')add(item,qty);
 return totals;
}
