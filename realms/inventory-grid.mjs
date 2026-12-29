import {CLASS_PROPS} from './subclass-props.mjs';
// Portable inventories retain authoritative quantities and optional placement
// hints. Space and independent weight limits still come from their item profiles.
const GRID_SIZES=Object.freeze({
 pockets:Object.freeze({width:4,height:4}),
 sack:Object.freeze({width:5,height:5}),
 bag:Object.freeze({width:6,height:6}),
 backpack:Object.freeze({width:8,height:7})
});
const gridShape=(w,h,stack)=>Object.freeze({w,h,stack});
const GRID_EMPTY=gridShape(0,0,0),GRID_SMALL=gridShape(1,1,12);
const GRID_UNKNOWN_GEAR=gridShape(1,2,1),GRID_UNKNOWN_FURNITURE=gridShape(2,2,1);
const GRID_SCROLL=gridShape(1,1,8),GRID_RUNE=gridShape(1,1,8);
const GRID_PART_SMALL=gridShape(1,1,1),GRID_PART_MEDIUM=gridShape(1,2,1),GRID_PART_LONG=gridShape(1,3,1),GRID_PART_LARGE=gridShape(2,2,1);
const GRID_PARTS=Object.freeze({
 stave:GRID_PART_LONG,haft:GRID_PART_LONG,limb:GRID_PART_LONG,windlass:GRID_PART_LONG,
 blade:GRID_PART_MEDIUM,axeHead:GRID_PART_MEDIUM,pickHead:GRID_PART_MEDIUM,shovelHead:GRID_PART_MEDIUM,
 stock:GRID_PART_MEDIUM,greaterFocus:GRID_PART_MEDIUM,lining:GRID_PART_MEDIUM,hide:GRID_PART_MEDIUM,
 mail:GRID_PART_LARGE,frame:GRID_PART_LARGE
});
const GRID_ITEM_SHAPES=Object.create(null);
function gridGroup(w,h,stack,names){
 const value=gridShape(w,h,stack);
 for(const name of names.split(' '))GRID_ITEM_SHAPES[name]=value;
}
gridGroup(1,1,30,'fiber seed sand ash yarn woodShavings straw blankSpellCard');
gridGroup(1,1,12,'wetPaperSheet dryPaperSheet paper driedMeat');
gridGroup(1,1,1,'spellDeck spellCard spellScroll');
gridGroup(1,2,1,'parchmentRoll');
gridGroup(1,1,24,'arrows bolts grain');
gridGroup(1,1,12,'fernFrond moss wildflower leafLitter sedgeReed wildGreens woodSorrel forestMushroom driedFruit blackberry salmonberry huckleberry serviceberry bark crystal diamond charcoal flour meal');
gridGroup(1,1,10,'dirt wetDirt snow clay quartz feldspar calcite coal mica amphibole pyroxene olivine garnet');
gridGroup(1,1,8,'cloth dyedCloth fullcloth leather strap canvas lockpick rag clothBandage wrapping dough bread stew dye');
gridGroup(1,1,6,'stone ore goldOre silverOre copperOre ironOre zincOre granite basalt gabbro peridotite ice ironFittings horseshoes');
gridGroup(1,1,4,'book spellbook wand bottle glass pot tannin ironBar');
gridGroup(1,1,1,'battlePlan furn_ledger furn_slate furn_jar furn_loaf furn_bowl');
gridGroup(1,2,8,'water beer herbalTea berryJuice wort');
gridGroup(1,1,8,'malt roastMeat berryPreserve');
gridGroup(1,2,5,'meat');
gridGroup(1,2,4,'brick ironBloom');
gridGroup(1,2,1,'axe sword mace club hammer dagger gauntlet hatchet sickle shortbow furn_handTorch furn_wallSconce furn_lantern furn_books');
gridGroup(1,3,3,'wood plank');
gridGroup(1,3,1,'quarterstaff shepherdCrook spear polearm longbow bow greatsword greatclub spellstaff staff halberd pike pick shovel furn_log furn_standingTorch furn_lanternPost');
gridGroup(2,2,4,'hide');
gridGroup(2,2,1,'woodShield shield robes sack bag pack furn_sack furn_basket furn_crate furn_stool furn_chair furn_ore furn_target furn_scales furn_brazier furn_barrel barrel wheel furn_yard_baskets furn_yard_wares furn_yard_cookware furn_yard_ceramics');
gridGroup(2,3,1,'armor leathers crossbow backpack furn_dryingRack furn_cuttingBench furn_researchBench furn_bench furn_seatBench furn_logs furn_rack furn_shelf furn_counter furn_cot furn_chest furn_crib furn_desk furn_lectern furn_table furn_anvil furn_vat furn_loom furn_wheel furn_campaignMap furn_yard_toolrack furn_yard_firewood');
gridGroup(3,3,1,'ballista furn_mine furn_cart furn_forge furn_kiln furn_hearth furn_millstone furn_yard_handcart furn_yard_timber furn_yard_warRam furn_yard_warCatapult furn_yard_warTrebuchet furn_yard_musterBell');
for(const [k,o] of Object.entries(CLASS_PROPS))GRID_ITEM_SHAPES[k]=gridShape(o.grid?.[0]??1,o.grid?.[1]??1,o.stack);
Object.freeze(GRID_ITEM_SHAPES);

export function inventoryGridSize(kind='pockets'){
 return Object.hasOwn(GRID_SIZES,kind)?GRID_SIZES[kind]:GRID_SIZES.pockets;
}
export function inventoryItemFootprint(item){
 if(typeof item!=='string'||!item)return GRID_EMPTY;
 if(item==='gold')return GRID_EMPTY;
 if(item.startsWith('gear:')){
  const kind=item.split(':',3)[1],profile=GRID_ITEM_SHAPES[kind];
  return profile?.stack===1?profile:profile?gridShape(profile.w,profile.h,1):GRID_UNKNOWN_GEAR;
 }
 if(item.startsWith('part:')){
  const kind=item.split(':',3)[1];
  return Object.hasOwn(GRID_PARTS,kind)?GRID_PARTS[kind]:GRID_PART_SMALL;
 }
 if(item.startsWith('rune:')||item==='rune')return GRID_RUNE;
 if(item.startsWith('scroll'))return GRID_SCROLL;
 return GRID_ITEM_SHAPES[item]??(item.startsWith('furn_')?GRID_UNKNOWN_FURNITURE:GRID_SMALL);
}

const gridCount=n=>Number.isSafeInteger(n)&&n>0?n:0;
function gridProfile(item,footprint){
 const value=footprint(item);
 if(value&&Number.isInteger(value.w)&&value.w>=1&&value.w<=3&&Number.isInteger(value.h)&&value.h>=1&&value.h<=3&&
    Number.isSafeInteger(value.stack)&&value.stack>0&&value.stack<=10000)return value;
 return inventoryItemFootprint(item);
}
const gridWordOrder=(a,b)=>a===b?0:a<b?-1:1;
function gridFree(cells,width,x,y,w,h){
 for(let row=y;row<y+h;row++)for(let at=row*width+x,stop=at+w;at<stop;at++)if(cells[at])return false;
 return true;
}
function gridLocate(cells,width,height,w,h){
 // First open row-major anchor, preferring the item's natural orientation.
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(cells[y*width+x])continue;
  if(x+w<=width&&y+h<=height&&gridFree(cells,width,x,y,w,h))return {x,y,w,h};
  if(w!==h&&x+h<=width&&y+w<=height&&gridFree(cells,width,x,y,h,w))return {x,y,w:h,h:w};
 }
 return null;
}

/** The physical contents stay authoritative; these are only placement hints. */
export function cleanInventoryGridPins(source){
 const pins=[],seen=new Map();
 if(!Array.isArray(source))return pins;
 for(const pin of source.slice(0,56)){
  if(!Array.isArray(pin)||pin.length!==5)continue;
  const [item,index,x,y,rotation]=pin;
  if(typeof item!=='string'||!item||item.length>128||
    ![index,x,y].every(Number.isSafeInteger)||index<0||index>=56||x<0||x>=8||y<0||y>=7||
    !(rotation===0||rotation===1))continue;
  let set=seen.get(item);if(!set)seen.set(item,set=new Set());
  if(set.has(index))continue;set.add(index);
  pins.push([item,index,x,y,rotation]);
 }
 return pins;
}

function gridFill(cells,width,{x,y,w,h}){
 for(let row=y;row<y+h;row++)cells.fill(1,row*width+x,row*width+x+w);
}

const gridOverlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const gridInside=(r,width,height)=>Number.isSafeInteger(r.x)&&Number.isSafeInteger(r.y)&&r.x>=0&&r.y>=0&&r.x+r.w<=width&&r.y+r.h<=height;

/** A deterministic projection; placed stacks may be moved without changing quantities. */
export function packInventoryGrid(kind,bag,footprint=inventoryItemFootprint,placements=null,displaySize=null){
 const {width,height}=displaySize??inventoryGridSize(kind),total=width*height,entries=[],overflow=[];
 const cells=new Uint8Array(total),items=[];
 let used=0;
 for(const [item,qty] of Object.entries(bag??{})){
  const n=gridCount(qty),{w,h,stack}=gridProfile(item,footprint);
  if(n>0&&stack>0)items.push({item,n,w,h,stack});
 }
 items.sort((a,b)=>b.w*b.h-a.w*a.h||Math.max(b.w,b.h)-Math.max(a.w,a.h)||gridWordOrder(a.item,b.item));
 const byItem=new Map(items.map(entry=>[entry.item,entry])),pinned=new Map(),pinnedQuantity=new Map();
 for(const [item,stackIndex,x,y,rotation] of cleanInventoryGridPins(placements)){
  const data=byItem.get(item);if(!data)continue;
  const n=Math.min(data.stack,data.n-stackIndex*data.stack);
  const rect={x,y,w:rotation?data.h:data.w,h:rotation?data.w:data.h};
  if(n<=0||!gridInside(rect,width,height)||!gridFree(cells,width,x,y,rect.w,rect.h))continue;
  let indexes=pinned.get(item);if(!indexes)pinned.set(item,indexes=new Set());
  indexes.add(stackIndex);pinnedQuantity.set(item,(pinnedQuantity.get(item)??0)+n);
  entries.push({item,n,...rect,stackIndex,rotation});
  gridFill(cells,width,rect);used+=rect.w*rect.h;
 }
 for(const {item,w,h,stack,n} of items){
  const area=w*h;
  let left=n-(pinnedQuantity.get(item)??0),stackIndex=0;
  while(left>0){
   if(pinned.get(item)?.has(stackIndex)){stackIndex++;continue;}
   const rect=area<=total-used?gridLocate(cells,width,height,w,h):null;
   if(!rect){
    // An entire unplaced remainder is one row, even in old oversized saves.
    overflow.push({item,n:left,stackIndex,w,h});
    break;
   }
   const amount=Math.min(left,stack,n-stackIndex*stack);
   entries.push({item,n:amount,...rect,stackIndex,rotation:rect.w!==w?1:0});
   gridFill(cells,width,rect);
   used+=area;left-=amount;stackIndex++;
  }
 }
 return {width,height,entries,overflow,used,total};
}

/** Plan a same-container move; swap with one occupied stack if both fit. */
export function moveInventoryGridStack(grid,request){
 const {item,index,fromX,fromY,amount,x,y}=request??{};
 if(typeof item!=='string'||item.length>128||![index,fromX,fromY,amount,x,y].every(Number.isSafeInteger))
  return {ok:false,message:'Choose an item and a space in this inventory.'};
 const source=grid.entries.find(e=>e.item===item&&e.stackIndex===index);
 if(!source||source.x!==fromX||source.y!==fromY||source.n!==amount)
  return {ok:false,message:'That stack has changed. Pick it up again.'};
 if(x===fromX&&y===fromY)return {ok:true,same:true};
 const target={...source,x,y};
 if(!gridInside(target,grid.width,grid.height))return {ok:false,message:'That item does not fit inside the inventory.'};
 const other=grid.entries.filter(e=>e!==source&&gridOverlap(e,target));
 if(other.length>1)return {ok:false,message:'That space overlaps more than one item.'};
 const swapped=other[0]?{...other[0],x:fromX,y:fromY}:null;
 if(swapped&&(!gridInside(swapped,grid.width,grid.height)||gridOverlap(swapped,target)||
   grid.entries.some(e=>e!==source&&e!==other[0]&&gridOverlap(e,swapped))))
  return {ok:false,message:'Both items need to fit before they can swap.'};
 const entries=grid.entries.map(e=>e===source?target:e===other[0]?swapped:e);
 return {ok:true,entries,pins:entries.map(e=>[e.item,e.stackIndex,e.x,e.y,e.rotation??0])};
}

/** Largest request that fits the exact automatic packing rule. */
export function inventoryGridAddable(kind,bag,item,quantity,footprint=inventoryItemFootprint,placements=null){
 const wanted=quantity===Infinity?Infinity:gridCount(quantity);
 if(!wanted||typeof item!=='string'||!item)return 0;
 const {w,h,stack}=gridProfile(item,footprint);
 if(!stack)return item==='gold'?wanted:0;
 const start=packInventoryGrid(kind,bag,footprint,placements);
 if(start.overflow.length)return 0; // Unload the legacy surplus before adding grid cargo.
 const old=Object.hasOwn(bag??{},item)?gridCount(bag[item]):0;
 const openStacks=Math.floor((start.total-start.used)/(w*h));
 const partial=(stack-old%stack)%stack;
 let take=Math.min(wanted,openStacks*stack+partial);
 if(take<=partial)return take;
 // Packing is heuristic (not an unbounded puzzle solver): trying the last
 // quantity for each stack count is reliable even when a rotated fit changes.
 const trial={...bag};
 while(take>partial){
  Object.defineProperty(trial,item,{value:old+take,writable:true,enumerable:true,configurable:true});
  if(!packInventoryGrid(kind,trial,footprint,placements).overflow.length)return take;
  take=Math.ceil((take-partial)/stack-1)*stack+partial;
 }
 return Math.min(wanted,partial);
}
