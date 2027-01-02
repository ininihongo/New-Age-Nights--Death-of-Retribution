import {isDrinkItem} from './food-items.mjs';
import {WOODLAND_CRAFTS} from './industry.mjs';
import {learnedSubclassAbility} from './subclass-runtime.mjs';
import {gearCommonPartInputs,gearFinePartInputs} from './gear.mjs';
import {isFoodItem} from './food-items.mjs';
import {livestockHandItem,livestockFeedItem} from './husbandry.mjs';
import {elementalBookAction,elementalLegacyBookAction} from './elemental-ui.mjs';
import {moveInventoryGridStack,inventoryItemFootprint} from './inventory-grid.mjs';
import {previewAttributes,previewButton,drawObjectPreview} from './object-studio.mjs';
import {FURNITURE_ITEMS,PORTABLE_LIGHTS,lightingItem} from './architecture.mjs';
import {BANDAGES,GEAR,REALM_SPELLS,WOOD_SHIELD_COST,display} from './rules.mjs';
import {bandagesInstant,bandageHealing} from './special-tree.mjs';
import {realmCost} from './world.mjs';
import {INDUSTRY_FOOD,REALM_FORAGE,canHandcraftFurniture,industryRecipe,handFurnitureCost,recipeStationName,INDUSTRY_RECIPES} from './industry.mjs';
import {GEAR_PARTS,GEAR_RUNES,GEAR_RARITIES,gearStats,realmWeaponMountOptions,gearPartInputs,gearPartStation,gearPartStationName} from './gear.mjs';
export const rpgEsc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const own=(o,k)=>Object.hasOwn(o,k);
export const rpgButton=(label,act,props={},primary=false)=>'<button type="button"'+(primary?' class="prim"':'')+' data-act="'+act+'"'+Object.entries(props).map(([k,v])=>' data-'+k+'="'+rpgEsc(v)+'"').join('')+'>'+rpgEsc(label)+'</button>';
export function rpgQuantity(action,item,available,label,props={}){
 if(!Number.isSafeInteger(available)||available<1)return '';
 const title=label+' '+display(item),id=Object.entries({op:action,item,label,...props});
 const key=id.map(([k,v])=>k+'='+v).join('&');
 const data=id.map(([k,v])=>' data-'+k+'="'+rpgEsc(v)+'"').join('');
 const button=(caption,quantity,aria)=>'<button type="button" data-act="quantityTransfer"'+data+
  ' data-quantity="'+quantity+'" aria-label="'+rpgEsc(aria)+'" title="'+rpgEsc(aria)+'">'+caption+'</button>';
 return '<div class="inventory-quantity" role="group" aria-label="'+rpgEsc(title)+'"><span class="inventory-quantity-label">'+rpgEsc(label)+'</span>'+
  button('1','one',title+' (one)')+button('Half','half',title+' (half the stack)')+button('Stack','stack',title+' (whole stack)')+
  '<input type="number" inputmode="numeric" min="1" max="'+Math.min(999,available)+'" step="1" placeholder="###" aria-label="'+rpgEsc(title+' quantity')+'" data-transfer-amount data-quantity-key="'+rpgEsc(key)+'">'+
  button('Go','custom',title+' (entered quantity)')+'</div>';
}
const glyphs={
 pack:'M5 8h14v13H5z M8 8V6a4 4 0 0 1 8 0v2 M5 12l7 4 7-4 M12 14v4',
 food:'M4 13h16a8 8 0 0 1-16 0Z M7 10c0-2 2-2 2-4m3 4c0-2 2-2 2-4m3 4c0-2 2-2 2-4',
 kit:'M4 20l5-5m-3-2 5 5M9 16l10-9 1-3-3 1-9 10',
 armor:'M12 3c2 2 4 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6c4 0 6-1 8-3z M12 8v9m-4-5h8',
 part:'M12 3l8 5v8l-8 5-8-5V8l8-5zm-8 5 8 5 8-5m-8 5v8',
 rune:'M12 3 5 12l7 9 7-9-7-9zm0 4v10m-4-5h8',
 scroll:'M6 20V6c0-2 2-3 4-3h9v4h-3v13H6zm0 0c-2 0-3-1-3-3h13m-7-7h4m-4 3h4',
 coin:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 4 4 5-4 5-4-5 4-5z',
 journal:'M12 7C8 4 5 4 3 5v14c3-1 6-1 9 2 3-3 6-3 9-2V5c-2-1-5-1-9 2zm0 0v14',
 build:'M3 21V10l9-7 9 7v11H3zm5 0v-7h8v7',
};
export const rpgGlyph=(name,cls='rpg-glyph')=>'<svg class="'+cls+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+(glyphs[name]??glyphs.pack)+'"/></svg>';
const abc=(a,b)=>String(a).localeCompare(String(b),'en',{sensitivity:'base',numeric:true});
export const rpgByName=(a,b)=>abc(a.name,b.name);
export const rpgCategories=options=>Object.fromEntries(Object.entries(options).sort((a,b)=>abc(a[1],b[1])));
export const rpgTabs=(options,active,act,label)=>'<nav class="loot-tabs rpg-tabs" aria-label="'+rpgEsc(label)+'">'+Object.entries(options).map(([id,name])=>
 '<button type="button" data-act="'+act+'" data-kind="'+id+'" aria-pressed="'+String(id===active)+'">'+rpgEsc(name)+'</button>').join('')+'</nav>';
const rpgQty=n=>Number.isFinite(n)?Math.round(n*10)/10:0;
const grades=['','Plain','Fine','Superior','Masterwork','Legendary'];
const scrolls=Object.fromEntries(Object.entries(REALM_SPELLS).map(([k,v])=>[v.scroll,k]));
const spellMediaTabs={spellScroll:'scroll',spellCard:'card',spellDeck:'deck',parchmentRoll:'parchment'};
const spellMediaNames={spellScroll:'Spell scroll',spellCard:'Spell card',spellDeck:'Spell deck',parchmentRoll:'Parchment roll'};
const foods=k=>isDrinkItem(k)||own(INDUSTRY_FOOD,k);
const materialGroup=k=>lightingItem(k)?'lighting':own(FURNITURE_ITEMS,k)?'furniture':isDrinkItem(k)?'water':isFoodItem(k)?'provisions':(own(scrolls,k)||['paper','blankSpellCard','spellDeck','parchmentRoll','spellScroll','spellCard'].includes(k))?'scrolls':(['arrows','bolts','seed','gold','lockpick'].includes(k)||own(BANDAGES,k))?'field':'materials';
const materialNames={provisions:'Food',water:'Drinks',field:'Field supplies',materials:'Materials',scrolls:'Scrolls',furniture:'Furniture',lighting:'Lighting'};
const equipmentNames={armor:'Armor',packs:'Packs',offhand:'Shields',tool:'Tools',weapon:'Weapons'};
const rarityName=rank=>GEAR_RARITIES[rank]??'Common';
const stat=(k,v)=>[k,String(v)];
const itemIcon=k=>GEAR[k]?.slot==='armor'?'armor':'kit';
const inventoryMountActions=(kind,gear=null,already=null)=>realmWeaponMountOptions(kind).filter(slot=>slot!==already)
 .map(slot=>rpgButton('Equip on '+slot,'backWeapon',{mode:'equip',slot,item:kind,...(gear?{gear}:{})}));
// Original 16 × 16 cell sprites. Solid low-resolution pixels remain sharp
// at any UI scale, while the popup uses the existing full item geometry.
const pixelSprites={
 wood:'..############..|.+oooooooo+++++.|.+ooooooooo+**+.|.###oooooooo++#.|....##########..|................'
 ,stone:'.....######.....|...##+*****##...|..#++oooo****#..|.#++oooooooo+##.|.#+ooooooooo+#+.|..##++oo++###...|....#######.....'
 ,fiber:'..#......##.....|...#...#++#.....|..##o.+o##......|..#++o#..+##....|...#o++##o+##...|.###oooooo##....|..#++#ooo##.....|.##.######......'
 ,water:'......####......|......#++#......|.....#++++#.....|....#++oo++#....|...#++oooo++#...|...#*+oooo++#...|...#**++++**#...|....########....'
 ,food:'.....######.....|...##++**++##...|..#++#o##o#++#..|.##+#oooooo+#o#.|.#ooooo++ooooo#.|.#***+++++****#.|..############..'
 ,shield:'..############..|..#**#++++#**#..|..#+++oooo+++#..|..#++oo**oo++#..|...#+o****o+#...|....#++oo++#....|.....######.....'
 ,armor:'...###....###...|..#++######++#..|.#+++++oo+++++#.|.##++++oo++++##.|...#++oooo++#...|...#++++o+++#...|...##########...'
 ,weapon:'.........###....|.......##+*#....|.....##++*#.....|...##++*##......|..#++*##........|.##o##..........|.#oo#...........|..##............'
 ,tool:'.....########...|...###*****#....|.....#o+####....|....#++#........|...#++#.........|..#+o#..........|..###...........'
 ,bottle:'......####......|......#**#......|.....######.....|....#++**++#....|....#+oooo+#....|....#++oo++#....|....########....'
 ,torch:'........####....|.......#++**#...|......#++***#...|......#++**#....|.....#####......|....#oo#........|...#oo#.........|...###..........'
 ,cloth:'..############..|..#+oooooo+**#..|..#+ooooo+**##..|..#++ooo+**#....|...#####**#.....|......####......'
 ,pack:'......####......|.....#++++#.....|...##########...|...#++oooo++#...|..#+++oooo+++#..|..#oo######oo#..|..#o+**oooo+o#..|...##########...'
 ,paper:'...##########...|..#*++++++++#...|..####++#+++#...|.....#++#+++#...|.....#+##+++#...|...###########..|...#*********#..|...###########..'
 ,gem:'......####......|....##+**+##....|...#+++**+++#...|..#++**#o*+++#..|...#+++#++++#...|....##+**+##....|......####......'
 ,coin:'.....######.....|...##**++++##...|..#*+###+*+++#..|..#*+#++#++++#..|..#++###+++++#..|...##++++++##...|.....######.....'
 ,chest:'...##########...|..#++++++++++#..|..#+ooo#ooo++#..|..############..|..#oooo**oooo#..|..#++++**++++#..|..############..'
 ,bench:'..############..|..#++ooo**+++#..|..############..|...#++#..#++#...|...#++#..#++#...|...####..####...'
 ,building:'......####......|....##++++##....|...#++++++++#...|..############..|...#+o+##+o+#...|...#+++##+++#...|...##########...'
 ,leaf:'........#####...|......##++**#...|....##++*+++#...|...#+++*+oo#....|...#++*oo##.....|..#+*####.......|..###...........'
 ,ammo:'...........###..|.........##++#..|.......##++##...|.....##++##.....|...##++##.......|..#*+##.........|..###...........'
 ,key:'.........#####..|........#++#++#.|........#++#++#.|.....###++####..|....#+++##......|..##++##........|..#####.........'
 ,part:'....########....|..##+**oo+++##..|..#++#o##o#++#..|..#ooo#++#ooo#..|..#++#o##o#++#..|..##++ooo+++##..|....########....'
 ,book:'...#####........|..#+++++###.....|..#++**++++###..|..#++**oo++**#..|..#++++o+++**#..|..##########+#..|..........####..'
};
const pixelInk={wood:['#764532','#bc7646','#ebba72'],stone:['#53636a','#8698a0','#d1c5ac'],fiber:['#55733c','#9dbb60','#e9d98c'],water:['#27558d','#478cc0','#92e6ef'],food:['#925339','#d28b4e','#f6d684'],shield:['#686e81','#a0b1c0','#f1d68d'],armor:['#526477','#91adbf','#e1e7ea'],weapon:['#52637d','#99b2d1','#f4e1a0'],tool:['#99633e','#9a9ea1','#f3d178'],bottle:['#416363','#6aa785','#f3b99a'],torch:['#a95b3c','#e38239','#ffda6a'],cloth:['#75677d','#ab90ac','#f6d5bb'],pack:['#8a5634','#c78950','#ffd695'],paper:['#c59462','#e5bb85','#fff0bf'],gem:['#6850a8','#ab85d7','#fde0fd'],coin:['#ad7036','#e6b049','#ffef9c'],chest:['#855839','#b69b55','#f3cf75'],bench:['#7d5540','#b08149','#e4b875'],building:['#73543f','#bd8556','#fad4a3'],leaf:['#476645','#7da669','#d7df96'],ammo:['#98754b','#bfad78','#f2d79b'],key:['#8d7547','#c2a765','#ffde86'],part:['#575f72','#939eae','#d5c3a8'],book:['#6e5578','#ab77a1','#e2c58e']};
const pixelKind=(token,icon)=>{
 const k=String(token??'').split(':').at(-1);
 if(/^build:/.test(token))return 'building';
 if(/woodshield|shield/i.test(k))return 'shield';
 if(/torch|lantern|sconce|light/i.test(k))return 'torch';
 if(/(^ice$|water|^snow$)/i.test(k))return 'water';
 if(/(^wood$|timber|log|plank|bark|stave)/i.test(k))return 'wood';
 if(/(food|berry|bread|stew|dough|meat|grain|apple)/i.test(k))return 'food';
 if(/(fiber|yarn|thread|string)/i.test(k))return 'fiber';
 if(/(leather|robe|cuirass|armor)/i.test(k))return 'armor';
 if(/(cloth|rug|bandage|wrap|linen|rag|canvas|hide)/i.test(k))return 'cloth';
 if(/(sack|backpack|flour|meal|^bag$)/i.test(k))return 'pack';
 if(/(hatchet|hammer|shovel|pickaxe|^pick$)/i.test(k))return 'tool';
 if(/(spear|sword|quarterstaff|club|axe|^bow$|crossbow|blade|staff)/i.test(k))return 'weapon';
 if(/(seed|leaf|leaves|flower)/i.test(k))return 'leaf';
 if(/(gold|coins?)/i.test(k))return 'coin';
 if(/(arrow|bolt)/i.test(k))return 'ammo';
 if(/(lockpick|key)/i.test(k))return 'key';
 if(/(crystal|ore|quartz|gem|glass|diamond|rune)/i.test(k))return 'gem';
 if(/(dirt|clay|ore|stone|coal|granite|brick|iron|mortar|sand)/i.test(k))return 'stone';
 if(/(scroll|battlePlan|paper|parchment|spellCard|blankSpellCard)/i.test(k))return 'paper';
 if(k==='spellDeck')return 'book';
 if(/(book|journal)/i.test(k))return 'book';
 if(/(furn_bench|furn_seatBench|furn_stool|furn_chair|workbench|table)/i.test(k))return 'bench';
 if(/(furn_|cart|chest|crate|rack)/i.test(k))return 'chest';
 if(/(pot|bottle|dye)/i.test(k))return 'bottle';
 return ({armor:'armor',kit:'weapon',part:'part',rune:'gem',scroll:'paper',coin:'coin',journal:'book',build:'building',food:'food'})[icon]??'pack';
};
const pixelCache=new Map();
function pixelIcon(token,icon){
 const kind=pixelKind(token,icon),identity=token??kind;if(pixelCache.has(identity))return pixelCache.get(identity);
 const mark=[...identity].reduce((h,x)=>(Math.imul(h,16777619)^x.charCodeAt(0))>>>0,2166136261);
 const sprite=pixelSprites[kind].split('|'),c=pixelInk[kind],glyph=['#251b16',...c],symbols='#+o*';
 const parts=glyph.map((fill,i)=>{let d='';for(let y=0;y<sprite.length;y++){
  const row=sprite[y];for(let x=0;x<row.length;){if(row[x]!==symbols[i]){x++;continue;}let j=x+1;
   while(j<row.length&&row[j]===symbols[i])j++;d+='M'+x+' '+(y+Math.floor((16-sprite.length)/2))+'h'+(j-x)+'v1h-'+(j-x)+'z';x=j;
  }}return '<path fill="'+fill+'" d="'+d+'"/>';}).join('');
 const svg='<svg class="pixel-item-icon" aria-hidden="true" viewBox="0 0 16 16" shape-rendering="crispEdges">'+parts+(token?'<path d="M0 14h4v2H0z" fill="hsl('+(mark%360)+' 68% 67%)"/><path d="M4 14h2v2H4z" fill="hsl('+((mark>>>11)%360)+' 54% 52%)"/>':'')+'</svg>';
 if(pixelCache.size>640)pixelCache.clear();pixelCache.set(identity,svg);return svg;
};

const catalogPortrait=(token,w,h)=>'<span class="catalog-portrait"><canvas width="'+w+'" height="'+h+'" data-catalog-preview="'+rpgEsc(token)+'" aria-hidden="true" hidden></canvas><small class="catalog-preview-status">Loading preview…</small></span>';
// Passive redraws reuse painted portraits without rotating every catalog card.
// The canvas belongs to the panel; the small cached images never touch saves.
const portraitCache=new Map(),paintedCatalog=new WeakSet();
export function paintCatalogPreviews(root){
 for(const canvas of root.querySelectorAll('[data-catalog-preview]')){
  if(paintedCatalog.has(canvas))continue;
  paintedCatalog.add(canvas);
  const token=canvas.dataset.catalogPreview,key=token+'/'+canvas.width+'/'+canvas.height;
  let model=portraitCache.get(key);
  if(model===undefined){
   model=root.ownerDocument.createElement('canvas');
   model.width=canvas.width;model.height=canvas.height;
   if(!drawObjectPreview(model,token))model=null;
   if(portraitCache.size>=84)portraitCache.delete(portraitCache.keys().next().value);
   portraitCache.set(key,model);
  }
  const ctx=model&&canvas.getContext('2d'),status=canvas.nextElementSibling;
  if(ctx){
   ctx.drawImage(model,0,0);
   canvas.hidden=false;
   status.hidden=true;
  }else if(!status.classList.contains('loot-fallback-icon'))status.textContent='Preview unavailable';
 }
}
const catalogData=(act,props)=>' data-act="'+rpgEsc(act)+'"'+Object.entries(props).map(([k,v])=>' data-'+k+'="'+rpgEsc(v)+'"').join('');
const positiveCosts=cost=>Object.entries(cost??{}).filter(([,n])=>Number.isFinite(n)&&n>0).sort((a,b)=>abc(display(a[0]),display(b[0])));
const costIcon=(key,n)=>'<span class="catalog-material" title="'+rpgEsc(n+' '+display(key))+'">'+pixelIcon('item:'+key,'pack')+
 '<span>'+rpgEsc(n+' '+display(key))+'</span></span>';
export function renderRpgBuild(entries,category){
 return '<section class="build-catalog" aria-label="Structures"><div class="build-card-grid" data-panel-scroll="build-grid:'+rpgEsc(category)+'">'+entries.map(entry=>{
  const materials=positiveCosts(entry.cost);
  const cost=entry.free?'Free Play':materials.length?materials.map(([k,n])=>costIcon(k,n)).join(''):entry.labor?'Labor only':'No materials';
  const meta=(entry.perSection?'<span class="catalog-meta">Per section</span>':'')+
   (entry.labor&&!entry.free?'<span class="catalog-meta">'+rpgEsc(entry.labor+' s labor')+'</span>':'');
  const {action}=entry,tag=action?'button':'article';
  const spoken=[entry.purpose,entry.unavailable,entry.free?'Free Play, no materials or labor':materials.length?materials.map(([k,n])=>n+' '+display(k)).join(', '):'No materials',entry.perSection?'Per section':'',entry.labor&&!entry.free?entry.labor+' seconds of labor':''].filter(Boolean).join('. ');
  return '<'+tag+' class="build-catalog-card" data-construction-card="'+rpgEsc(entry.id)+'" aria-description="'+rpgEsc(spoken)+'"'+
   (action?' type="button" aria-label="'+rpgEsc(action.label)+'"'+catalogData(action.act,action.props):' aria-label="'+rpgEsc(entry.name)+'"')+'>'+
   '<span class="build-card-title">'+rpgEsc(entry.name)+'</span>'+
   catalogPortrait('build:'+entry.id,228,158)+
   '<span class="build-card-use">'+rpgEsc(entry.purpose)+'</span>'+
   (entry.unavailable?'<span class="build-card-locked">'+rpgEsc(entry.unavailable)+'</span>':'')+
   '<span class="build-card-cost" aria-label="'+(entry.free?'No materials or labor':'Cost')+'">'+meta+cost+'</span></'+tag+'>';
 }).join('')+'</div></section>';
}

function itemText(item,section){
 return '<div class="rpg-kicker">'+rpgEsc(item.label??'')+'</div><h3>'+rpgEsc(item.name)+'</h3>'+
  (item.marked?'<p class="rpg-equipped">✓ '+rpgEsc(item.markLabel??'Equipped')+'</p>':'')+
  (item.info?.length?'<dl class="rpg-stats">'+item.info.map(([k,v])=>'<div><dt>'+rpgEsc(k)+'</dt><dd>'+rpgEsc(v)+'</dd></div>').join('')+'</dl>':'')+
  (item.desc?'<p class="dim">'+rpgEsc(item.desc)+'</p>':'')+(item.extra??'')+
  (item.actions?.some(Boolean)?'<div class="rpg-actions" data-popup-actions>'+item.actions.join('')+'</div>':'');
}
function itemTemplate(item,section,key,cap=null){
 const sized=Number.isInteger(cap)&&cap>0;
 const details=sized?{...item,info:[['Selected stack',cap],...(item.info??[])]}:item;
 return '<template data-item-popup-content="'+rpgEsc(key)+'">'+
  (sized?'<div data-grid-stack-size="'+cap+'">'+itemText(details,section)+'</div>':itemText(details,section))+'</template>';
}
const itemKey=k=>/^(gear|part|rune|pack|paper):/.test(k)?k:'stack:'+k;
const storageKindCaption={pockets:'Pockets',sack:'Sack',bag:'Bag',backpack:'Backpack'};
const pos=(name,n)=>'--grid-'+name+':'+n+';';
const gridRowAttrs=c=>' data-inventory-grid-row="'+rpgEsc(JSON.stringify([c.item,c.stackIndex,c.x??-1,c.y??-1,c.w,c.h,c.n,c.rotation??0]))+'"';
const inventoryMenuAttrs=section=>section==='inventory'||section==='inventoryAccessory'||section.startsWith('inventory-')||(section.startsWith('physicalPack')||section.startsWith('corpseLoot')||section.startsWith('bucketInventory'))?' data-inventory-item aria-description="Click for information; right-click or hold for actions."':'';
const lootIcon=(token,icon,objectIcons)=>objectIcons&&token?'<canvas class="loot-model-icon" width="62" height="62" data-catalog-preview="'+rpgEsc(token)+'" aria-hidden="true" hidden></canvas><span class="loot-fallback-icon">'+pixelIcon(token,icon)+'</span>':pixelIcon(token,icon);
function pixelCell(item,section,index,c=null,normal=false,editable=false,objectIcons=false){
 const stamp=section+':'+item.id+':'+(normal?c.stackIndex:index),amount=item.deckCount??c?.n??item.n??0,preview=item.object??null;
 const hand=section==='inventory'&&item.handDrag?' data-hand-drag="'+rpgEsc(JSON.stringify(item.handDrag))+'"':'';
 const coords=normal?' style="'+pos('x',c.x+1)+pos('y',c.y+1)+pos('w',c.w)+pos('h',c.h)+'"':'';
 return '<button type="button" class="pixel-cell'+(normal?' pixel-cell-placed':'')+'" data-item-popup="'+rpgEsc(stamp)+'" data-act="rpgFocus" data-section="'+section+'" data-id="'+rpgEsc(item.id)+'" aria-label="'+rpgEsc(item.name+(item.deckCount!=null?' · '+amount+' cards remaining':amount>1?' × '+amount:''))+'"'+
  (preview?previewAttributes(preview,item.name):'')+coords+hand+inventoryMenuAttrs(section)+(editable&&c?gridRowAttrs(c)+(normal?' aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown"':''):'')+'>' +lootIcon(preview,item.icon,objectIcons)+
  (amount>1||item.deckCount!=null?'<span class="pixel-stack" aria-hidden="true">'+amount+'</span>':'')+(item.marked?'<span class="pixel-equipped" aria-hidden="true">✓</span>':'')+'</button>'+itemTemplate(item,section,stamp,c?.n);
}
export function renderInventoryAccessory(item){return pixelCell(item,'inventoryAccessory',0);}
export function renderInventoryGrid(grid,allItems,section='inventory',{filter=null,unpacked=false,transfer=null,objectIcons=false,caption=null,counter=null}={}){
 if(!grid)return '';
 const grouped=new Map(allItems.map(v=>[v.id,v])),stackedCards=new Set([...grid.entries,...grid.overflow].flatMap(r=>(r.cardIds??[]).slice(1).map(id=>'gear:'+id))),match=item=>!filter||filter.has(item.id),used=new Set(),dragStacks=grid.editable||transfer;
 const lookup=entry=>{const key=entry.key??itemKey(entry.item);return grouped.get(key)??(unpacked?{id:key,object:'item:'+entry.item,name:display(entry.item),icon:'pack',label:'Stored item',info:[['Quantity',entry.n]]}:null);};
 const toCell=(entry,i)=>{const item=lookup(entry);if(item)used.add(item.id);
  return item&&match(item)?pixelCell(item,section,i,entry,true,dragStacks,objectIcons):'<span'+(grid.editable?gridRowAttrs(entry):'')+' aria-hidden="true" class="pixel-cell pixel-cell-placed pixel-cell-muted" style="'+pos('x',entry.x+1)+pos('y',entry.y+1)+pos('w',entry.w)+pos('h',entry.h)+'"></span>';
 };
 const ordered=entries=>[...entries].sort((a,b)=>abc(lookup(a)?.name??a.item,lookup(b)?.name??b.item)||a.stackIndex-b.stackIndex);
 const rows=ordered(grid.entries).map(toCell).join('');
 const overflow=ordered(grid.overflow).flatMap((e,i)=>{const item=lookup(e);if(item)used.add(item.id);return item&&match(item)?[pixelCell(item,section,'overflow-'+i,e,false,dragStacks,objectIcons)]:[];}).join('');
 const extras=allItems.filter(item=>!used.has(item.id)&&!stackedCards.has(item.id)&&match(item)).sort(rpgByName);
 const extra=extras.length?'<section class="pixel-carry-extra"><h3>Equipped &amp; separate items</h3><div class="pixel-cell-strip">'+extras.map((item,i)=>pixelCell(item,section,'extra-'+i)).join('')+'</div></section>':'';
 return '<section class="pixel-carry" data-inventory-shell><div class="pixel-carry-cap"><strong>'+rpgEsc(caption??storageKindCaption[grid.kind]??storageKindCaption.pockets)+'</strong><span>'+rpgEsc(counter??(grid.used+' / '+grid.total+' spaces'))+'</span></div><div class="pixel-grid-scroll" data-panel-scroll="pixel-gear:'+rpgEsc(grid.container??section)+'">'+
  '<div class="pixel-bag-grid" role="group" aria-label="'+rpgEsc(grid.width+' by '+grid.height+' inventory grid')+'"'+(dragStacks?' data-inventory-container="'+rpgEsc(grid.container)+'" data-grid-width="'+grid.width+'" data-grid-height="'+grid.height+'"':'')+
  (!grid.editable?' data-grid-reorder-disabled':'')+(transfer?' data-inventory-transfer="'+rpgEsc(transfer.side)+'" data-inventory-peer="'+rpgEsc(transfer.peer)+'"':'')+' style="'+pos('cols',grid.width)+pos('rows',grid.height)+'">'+rows+'</div></div>'+
  (overflow?'<section class="pixel-carry-extra pixel-overflow"><h3>Overflow</h3><p class="dim">These saved items are still yours. Clear room or move them to another container.</p><div class="pixel-cell-strip">'+overflow+'</div></section>':'')+extra+'</section>';
}


// Pointer handling is delegated to the character window so item actions,
// live container replacements and mouse/touch all share the same behavior.
export function mountInventoryDrag(root,{canMove,hideDetails,rearrange,dropIntoWorld,dropWornIntoWorld,equipIntoSlot,equipmentSource,transferBetween,externalTransfer,quickTransfer,isWorldTarget,onError}){
 const doc=root.ownerDocument,win=doc.defaultView;
 const cellSelector='[data-inventory-grid-row]',equipmentSelector='[data-equipment-slot]';
 const pointerSource=cellSelector+',button[data-id^="pack:"],button[data-equip-drag],[data-equipment-drag-cell]';
 let drag=null,busy=false,skipClickUntil=0;
 const find=(node,sel)=>node?.closest?.(sel)??null;
 const reorders=grid=>grid&&!grid.hasAttribute('data-grid-reorder-disabled');
 const dropGrid=node=>find(node,'[data-inventory-transfer]')??find(node,'[data-personal-container]')?.querySelector('[data-inventory-transfer=inline]');
 const targetOnScreen=node=>{
  const {left,top,width,height}=node.getBoundingClientRect(),x=left+width*.5,y=top+Math.min(height*.5,18);
  return x>=0&&x<win.innerWidth&&y>=0&&y<win.innerHeight&&node.contains(doc.elementFromPoint(x,y));
 };
 const styleTarget=(old,next,attr)=>{if(old!==next){old?.removeAttribute(attr);next?.setAttribute(attr,'');}return next;};
 const cell=node=>{
  const [item,stackIndex,x,y,w,h,n,rotation]=JSON.parse(node.dataset.inventoryGridRow);
  return {item,stackIndex,x,y,w,h,n,rotation};
 };
 const layout=grid=>({width:Number(grid.dataset.gridWidth),height:Number(grid.dataset.gridHeight),
  entries:[...grid.querySelectorAll(cellSelector)].map(cell)});
 const current=()=>drag?.node?.isConnected&&(!drag.grid||drag.grid.isConnected)&&canMove(drag.node);
 const peerFor=(top,step)=>{
  const grid=dropGrid(top),origin=step.grid;
  if(!grid||grid===origin||!step.source||!transferBetween)return null;
  const a=origin?.dataset.inventoryTransfer,b=grid.dataset.inventoryTransfer;
  const ownId=origin?.dataset.inventoryPeer,peer=grid.dataset.inventoryPeer;
  if(a==='inline'&&b==='inline')return ownId!==peer?grid:null;
  return ownId===peer&&(a==='take'&&b==='store'||a==='store'&&b==='take')?grid:null;
 };
 const storageFor=(top,step)=>{
  const grid=dropGrid(top);
  return step.wornCell&&grid?.dataset.inventoryTransfer==='inline'?grid:null;
 };
 const slotFor=(top,step)=>{
  const hit=step.equipment&&find(top,equipmentSelector);
  return hit&&hit.dataset.equipmentSlot!==step.equipment.slot?hit:null;
 };
 const pointerCell=(grid,x,y)=>{
  const r=grid.getBoundingClientRect(),style=win.getComputedStyle(grid);
  const left=r.left+parseFloat(style.borderLeftWidth),top=r.top+parseFloat(style.borderTopWidth);
  const width=r.width-parseFloat(style.borderLeftWidth)-parseFloat(style.borderRightWidth);
  const height=r.height-parseFloat(style.borderTopWidth)-parseFloat(style.borderBottomWidth);
  return [Math.floor((x-left)*Number(grid.dataset.gridWidth)/width),Math.floor((y-top)*Number(grid.dataset.gridHeight)/height)];
 };
 function cleanup(){
  if(!drag)return;
  const old=drag;drag=null;
  (old.wornCell??old.node).removeAttribute('data-grid-moving');
  old.grid?.removeAttribute('data-inventory-dragging');
  old.target?.removeAttribute('data-hand-hover');
  old.transfer?.removeAttribute('data-pack-hover');
  old.ground?.removeAttribute('data-hand-ground-hover');
  old.preview?.remove();old.ghost?.remove();old.tray?.remove();
  if(root.hasPointerCapture?.(old.id))root.releasePointerCapture(old.id);
 }
 function request(source,x,y){
  return {item:source.item,index:source.stackIndex,fromX:source.x,fromY:source.y,amount:source.n,x,y};
 }
 async function send(grid,source,x,y,e){
  if(busy||!canMove(grid)||!grid.isConnected||!reorders(grid))return;
  const move=request(source,x,y),plan=moveInventoryGridStack(layout(grid),move);
  if(!plan.ok){onError(plan.message,e);return;}
  if(plan.same)return;
  busy=true;
  try{await rearrange(grid.dataset.inventoryContainer,move,e,grid);}
  finally{busy=false;}
 }
 function paint(e){
  const top=doc.elementFromPoint(e.clientX,e.clientY),target=slotFor(top,drag);
  drag.external=externalTransfer?.(top,drag)??null;
  drag.target=styleTarget(drag.target,drag.external?null:target,'data-hand-hover');
  const pad=find(top,'[data-hand-ground-drop]');
  drag.ground=styleTarget(drag.ground,drag.handDrop&&pad&&drag.tray?.contains(pad)?pad:null,'data-hand-ground-hover');
  const transfer=drag.external?.node??storageFor(top,drag)??peerFor(top,drag);
  drag.transfer=styleTarget(drag.transfer,transfer,'data-pack-hover');
  const inGrid=reorders(drag.grid)&&find(top,'[data-inventory-container]')===drag.grid;
  const {source,preview}=drag;
  drag.ghost.hidden=inGrid;
  drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-50%)';
  drag.ghost.toggleAttribute('data-can-drop',!!target||!!transfer||!!drag.ground||isWorldTarget(top)&&(!!drag.handDrop||!!source&&reorders(drag.grid)));
  if(!source)return;
  const [u,v]=pointerCell(drag.grid,e.clientX,e.clientY),x=u-drag.offsetX,y=v-drag.offsetY;
  drag.x=x;drag.y=y;
  const out=source.x<0||!inGrid||x<0||y<0||x+source.w>drag.width||y+source.h>drag.height;
  preview.hidden=out;
  if(out)return;
  preview.style.gridColumn=(x+1)+' / span '+source.w;
  preview.style.gridRow=(y+1)+' / span '+source.h;
  preview.toggleAttribute('data-grid-invalid',!moveInventoryGridStack(layout(drag.grid),request(source,x,y)).ok);
 }
 function dragTray(step){
  const tray=doc.createElement('div');tray.className='hand-drop-tray equipment-drop-tray';tray.setAttribute('aria-hidden','true');
  if(step.handDrop&&step.pointerType==='touch'){
   const ground=doc.createElement('span');ground.dataset.handGroundDrop='';ground.textContent='Drop on ground';tray.append(ground);
  }
  const bucket=step.node.closest('[data-bucket-owner]')?.dataset.bucketOwner;
  if(bucket){
   const to=doc.createElement('span');to.dataset.bucketOwner=bucket==='player'?'stock':'player';to.dataset.bucketProxy='';
   to.textContent=bucket==='player'?'To this storage':'To your inventory';tray.append(to);doc.body.append(tray);step.tray=tray;return;
  }
  const side=step.node.closest('[data-loot-owner]')?.dataset.lootOwner;
  if(side){
   const to=doc.createElement('span');to.dataset.lootOwner=side==='player'?'corpse':'player';to.textContent=side==='player'?'To remains':'To your inventory';
   tray.append(to);doc.body.append(tray);step.tray=tray;return;
  }
  const slot=step.equipment?.slot;
  if(step.equipment)for(const target of root.querySelectorAll('.paper-doll-grid '+equipmentSelector)){
   if(target.dataset.equipmentSlot===slot||step.pointerType!=='touch'&&targetOnScreen(target))continue;
   const cell=doc.createElement('span');cell.dataset.equipmentSlot=target.dataset.equipmentSlot;
   cell.textContent=target.dataset.slotLabel??target.dataset.equipmentSlot;tray.append(cell);
  }
  if(step.source||step.wornCell)for(const other of root.querySelectorAll('[data-inventory-transfer]')){
   if(other===step.grid||!(peerFor(other,step)||storageFor(other,step))||step.pointerType!=='touch'&&targetOnScreen(other))continue;
   const target=doc.createElement('span');
   target.dataset.inventoryTransfer=other.dataset.inventoryTransfer;target.dataset.inventoryPeer=other.dataset.inventoryPeer;
   target.textContent='To '+(other.closest('[data-inventory-shell]')?.querySelector('.pixel-carry-cap strong')?.textContent??'other inventory');
   tray.append(target);
  }
  if(tray.childElementCount){doc.body.append(tray);step.tray=tray;}
 }
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||busy||drag||!canMove(e.target,!!e.shiftKey))return;
  if(e.shiftKey){
   if(quick(e))skipClickUntil=win.performance.now()+450;
   return;
  }
  const wornCell=find(e.target,'[data-equipment-drag-cell]');
  const node=wornCell?.querySelector('button.pixel-worn')??find(e.target,'button'+cellSelector+',button[data-id^="pack:"],button[data-equip-drag]');
  if(!node||node.disabled)return;
  const grid=node.matches(cellSelector)?find(node,'[data-inventory-container]')??find(node,'[data-inventory-shell]')?.querySelector('[data-inventory-container]'):null;
  const source=grid?cell(node):null,[x,y]=grid?pointerCell(grid,e.clientX,e.clientY):[0,0];
  let handDrop=null;try{if(wornCell)handDrop=JSON.parse(node.dataset.handDrop??'null');}catch{}
  const equipment=wornCell?{...handDrop,slot:wornCell.dataset.equipmentSlot}:equipmentSource?.(grid,source,node);
  if(!grid&&!equipment)return;
  skipClickUntil=0;
  drag={id:e.pointerId,node,wornCell,grid,source,equipment,handDrop,width:Number(grid?.dataset.gridWidth),height:Number(grid?.dataset.gridHeight),
   pointerType:e.pointerType,startX:e.clientX,startY:e.clientY,offsetX:source?Math.max(0,Math.min(source.w-1,x-source.x)):0,offsetY:source?Math.max(0,Math.min(source.h-1,y-source.y)):0};
 },true);
 win.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!current()){cleanup();return;}
  if(!drag.preview){
   if(Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5)return;
   drag.preview=doc.createElement('span');drag.preview.className='pixel-grid-drop-target';drag.preview.setAttribute('aria-hidden','true');
   drag.grid?.append(drag.preview);(drag.wornCell??drag.node).setAttribute('data-grid-moving','');
   drag.ghost=doc.createElement('span');drag.ghost.className='pixel-grid-drag-ghost';drag.ghost.setAttribute('aria-hidden','true');
   const graphic=drag.node.querySelector('.pixel-item-icon,.rpg-glyph');
   if(graphic)drag.ghost.append(graphic.cloneNode(true));
   else drag.ghost.textContent='?';
   doc.body.append(drag.ghost);
   dragTray(drag);
   drag.grid?.setAttribute('data-inventory-dragging','');
   hideDetails();
   try{root.setPointerCapture?.(drag.id);}catch{}
  }
  e.preventDefault();paint(e);
 },{capture:true,passive:false});
 function perform(fn){
  if(busy)return;
  busy=true;
  void Promise.resolve().then(fn).finally(()=>{busy=false;}).catch(()=>{});
 }
 win.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const step=drag,commit=step.preview&&current(),at=doc.elementFromPoint(e.clientX,e.clientY);
  if(commit){e.preventDefault();paint(e);skipClickUntil=win.performance.now()+450;}
  cleanup();
  if(!commit)return;
  if(step.external){perform(()=>step.external.run(e));return;}
  if(step.target){const target={slot:step.target.dataset.equipmentSlot};perform(()=>equipIntoSlot(target,step.equipment,e,step.node));return;}
  if(step.transfer&&step.wornCell){
   const target={container:step.transfer.dataset.inventoryPeer};
   perform(()=>equipIntoSlot(target,step.equipment,e,step.node));return;
  }
  if(step.handDrop&&dropWornIntoWorld&&(step.ground||isWorldTarget(at))){perform(()=>dropWornIntoWorld(step.handDrop,e,step.node));return;}
  if(!step.source)return;
  if(step.transfer){
   const {inventoryTransfer,inventoryPeer}=step.grid.dataset;
   perform(()=>transferBetween(inventoryTransfer,inventoryPeer,step.source,e,step.transfer.dataset.inventoryPeer,step.node));return;
  }
  if(find(at,'[data-inventory-container]')===step.grid){if(step.source.x>=0)void send(step.grid,step.source,step.x,step.y,e);return;}
  if(reorders(step.grid)&&isWorldTarget(at))perform(()=>dropIntoWorld(step.grid.dataset.inventoryContainer,request(step.source,0,0),e,step.node));
 },true);
 win.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.id)cleanup();},true);
 win.addEventListener('blur',cleanup);
 doc.addEventListener('keydown',e=>{
  if(drag?.preview&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cleanup();return;}
  if(!canMove(e.target)||!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat)return;
  const shift={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!shift)return;
  const node=find(e.target,'button'+cellSelector),grid=find(node,'[data-inventory-container]');
  if(!reorders(grid))return;
  e.preventDefault();e.stopImmediatePropagation();hideDetails();
  const source=cell(node);void send(grid,source,source.x+shift[0],source.y+shift[1],e);
 },true);
 root.addEventListener('dragstart',e=>{if(find(e.target,pointerSource))e.preventDefault();},true);
 root.addEventListener('click',e=>{
  if(e.detail&&win.performance.now()<=skipClickUntil&&(e.shiftKey||e.target===root||find(e.target,'[data-inventory-shell],'+equipmentSelector+','+pointerSource))){
   skipClickUntil=0;e.preventDefault();e.stopImmediatePropagation();return;
  }
  if(!e.detail)quick(e);
 },true);
 function quick(e){
  if(!e.shiftKey||e.altKey||e.metaKey||e.ctrlKey||!canMove(e.target,true))return;
  const node=find(e.target,'button'+cellSelector),grid=node?find(node,'[data-inventory-container]')??find(node,'[data-inventory-shell]')?.querySelector('[data-inventory-container]'):null;
  const stock=find(e.target,'[data-quick-stock],[data-section="storage"][data-id]');
  if(!stock&&(!node||!grid||node.disabled))return;
  const step=stock?{node:stock,stock}:{node,grid,source:cell(node)};
  const custom=quickTransfer?.(step);
  const run=custom;
  if(!run)return;
  e.preventDefault();e.stopImmediatePropagation();hideDetails();perform(()=>run(e));return true;
 }
 return {active:()=>!!drag?.preview,pending:()=>!!drag};
}

export function portableLightMenu(p,k,time=0){
 const def=FURNITURE_ITEMS[k],fuel=def?.portableOnly?PORTABLE_LIGHTS[def.kind]:null;
 if(!fuel)return null;
 const equipped=p.portableLight?.kind===def.kind,lit=equipped&&p.portableLight.litUntil>time;
 const held=equipped&&p.portableLight.mode==='hand',belt=equipped&&p.portableLight.mode==='belt';
 const act=(label,mode)=>rpgButton(label,'portableLight',{item:k,mode});
 const actions=[act(held?'Keep in hand':'Hold in hand','hand'),act(belt?'Keep on belt':'Attach to belt','belt')];
 const torch=def.kind==='handTorch';
 if(equipped&&torch&&!lit)actions.unshift(act('Light torch','light'));
 if(equipped)actions.push(act(lit?'Extinguish & stow':torch?'Stow torch':'Stow lantern','stow'));
 return {actions,equipped,lit,status:equipped?(lit?'Lit':'Unlit'):'Not equipped',description:torch?
  'Hold or attach the torch without fuel. Lighting an equipped torch uses one Wood. A lit torch shines farther in hand.':
  'Hold in your off hand for full light, or attach to your belt for a smaller radius. Uses one '+display(fuel.fuel).toLowerCase()+' when lit.'};
}
export function packEntries(p,tab,filter='all',healingPower=1,realmTime=0){
 const result=[];
 const equipped=new Set(Object.values(p.gearEquipped??{}));
 const put=(entry)=>result.push(entry);
 if(tab==='supplies'||tab==='equipment')for(const [k,n] of Object.entries(p.pack??{})){
  const g=own(GEAR,k)?GEAR[k]:null;
  if(!(n>0)||(tab==='equipment')!==!!g)continue;
  const learned=own(scrolls,k)&&p.learnedSpells?.includes(scrolls[k]);
  const group=g?(g.slot==='armor'?'Armor':g.slot==='offhand'?'Shield':g.slot==='tool'?'Tool':'Weapon'):materialGroup(k);
  if(filter!=='all'&&filter!==(g?g.slot:group))continue;
  const furniture=FURNITURE_ITEMS[k],bandage=own(BANDAGES,k)?BANDAGES[k]:null,actions=[];
  const light=portableLightMenu(p,k,realmTime);
  if(light)actions.push(...light.actions);
  else if(furniture)actions.push(rpgButton('Place','furnitureStart',{item:k},true));
  if(k==='water')actions.push(rpgButton(p.earthHands==='bucket'?'Stow bucket':'Equip water bucket','earthHands',{mode:p.earthHands==='bucket'?'stow':'bucket'}));
  if(k==='dirt'||k==='wetDirt'){
   const selected=p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt');
   actions.push(rpgButton(selected?'Stow bucket':k==='wetDirt'?'Equip wet dirt bucket':'Equip dirt bucket','earthHands',{mode:selected?'stow':'dirtBucket',material:k}));
  }
  if(k==='hatchet'||k==='pick'||k==='shovel'||k==='shepherdCrook')actions.push(rpgButton(p.earthHands===k?'Stow tool':k==='shepherdCrook'?'Hold in both hands':'Hold in hand','earthHands',{mode:p.earthHands===k?'stow':k}));
  if(foods(k))actions.push(rpgButton(isDrinkItem(k)?'Drink':'Eat','eat',{item:k},true));
  if(k==='book')actions.unshift(elementalLegacyBookAction());
  if(k==='paper'||k==='blankSpellCard'||k==='spellDeck'||k==='parchmentRoll')actions.unshift(
   rpgButton(k==='paper'?'Write scroll':k==='blankSpellCard'?'Write spell card':'Prepare '+spellMediaNames[k],'spellMediaOpen',{kind:k==='paper'?'scroll':k==='blankSpellCard'?'card':spellMediaTabs[k]},true));
  const plainSide=p.auxWeapon===k&&!p.gearEquipped?.auxWeapon?'auxWeapon':g?.slot;
  if(g&&!['spellScroll','spellCard','spellDeck','parchmentRoll'].includes(k))actions.push(k==='ballista'?rpgButton('Deploy','deploy',{},true):g.slot!=='tool'?
   (p[plainSide]===k&&!p.gearEquipped?.[plainSide]?rpgButton('Unequip','gearUnequip',{slot:plainSide}):rpgButton('Equip','equip',{item:k},true)):'');
  if(g?.slot==='weapon'&&!Object.hasOwn(spellMediaTabs,k))actions.push(...inventoryMountActions(k));
  if(bandage)actions.push(rpgButton('Apply to yourself','bandageHeal',{item:k},true));
  if(own(scrolls,k)&&!learned)actions.push(rpgButton('Learn spell','learnSpell',{spell:scrolls[k]},true));
  actions.push(rpgQuantity('drop',k,n,'Drop'));
  const info=[stat('In pack',n)];
  if(light?.equipped)info.push(stat('Flame',light.status));
  if(bandage){
   info.push(stat('Healing',bandageHealing(p,k,healingPower)+' HP '+(bandagesInstant(p)?'immediately':'over '+bandage.seconds+' s')));
   info.push(stat('Downed allies',bandage.stabilize===null?'Cannot stabilize':bandage.stabilize?'Back up after 3 s standing still':'Back up immediately'));
  }
  if(k==='water')info.push(stat('Bucket pour','10 water · once per second'));
  if(k==='dirt'||k==='wetDirt')info.push(stat('Bucket pour','0.1 '+(k==='wetDirt'?'wet dirt':'dirt')+' · once per second'));
  if(g){
   info.push(stat('Quality',grades[p.quality?.[k]??1]??'Plain'));
   if(g.damage)info.push(stat('Base damage',g.damage));
   if(g.defense)info.push(stat('Base defense',g.defense));
   if(['quarterstaff','spear','bow','crossbow','greatclub','greatsword'].includes(k))info.push(stat('Grip','Two hands'));
   if(g.slot==='offhand')info.push(stat('Grip','Off hand'));
   if(g.ammo)info.push(stat('Ammunition',display(g.ammo)));
  }
  put({id:'stack:'+k,...(g?.slot==='weapon'&&k!=='ballista'?{handDrag:{source:'stack',item:k}}:{}),object:'item:'+k,name:furniture?.name??display(k),icon:g?itemIcon(k):group==='provisions'?'food':group==='scrolls'?'scroll':'pack',
   group:g?g.slot:group,label:g?group:materialNames[group],tag:'×'+n,marked:(k==='water'?p.earthHands==='bucket':k==='dirt'||k==='wetDirt'?p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt'):p.earthHands===k)||!!g&&((g.slot==='weapon'&&(p.weapon===k&&!p.gearEquipped?.weapon||p.auxWeapon===k&&!p.gearEquipped?.auxWeapon))||(g.slot==='armor'&&p.armor===k&&!p.gearEquipped?.armor)||(g.slot==='offhand'&&p.offhand===k)),
   info,desc:own(scrolls,k)?learned?'You already know this spell.':REALM_SPELLS[scrolls[k]].description:
    light?light.description:
    furniture?furniture.wallOnly?'Place beside a substantial wall in a building you have claimed. The sconce aligns itself.':
     (furniture.roadsideOnly?'Place beside a road on clear ground. ':furniture.outdoorOnly?'Place outdoors on clear ground. ':'Place outdoors or in a building you have claimed. ')+'Hold R to rotate, or Shift+R to turn the other way.':
    own(REALM_FORAGE,k)?'Eat this fruit or store it as food.':g?.slot==='tool'?'Used automatically for suitable work while carried.':'',actions});
 }
 if(tab==='supplies'&&(filter==='all'||filter==='materials'))for(const k of ['dirt','wetDirt'])if(!p.pack?.[k]&&p.excavationCarry?.[k]>0){
  const selected=p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt'),n=(p.excavationCarry[k]/10).toFixed(1);
  put({id:'stack:'+k,object:'item:'+k,name:display(k),icon:'pack',label:'Materials',tag:n,marked:selected,
   info:[stat('In pack',n),stat('Bucket pour','0.1 '+(k==='wetDirt'?'wet dirt':'dirt')+' · once per second')],
   actions:[rpgButton(selected?'Stow bucket':k==='wetDirt'?'Equip wet dirt bucket':'Equip dirt bucket','earthHands',{mode:selected?'stow':'dirtBucket',material:k})]});
 }
 const canInspect=tab==='equipment'&&Object.keys(p.gearItems??{}).length>0&&!!learnedSubclassAbility(p,'cls-reliquary-appraiser-01',['A'],'spell');
 if(tab==='equipment')for(const g of Object.values(p.gearItems??{})){
  if(filter!=='all'&&filter!==(GEAR[g.kind]?.slot??'weapon'))continue;
  if(Object.hasOwn(spellMediaTabs,g.kind)){
   // Spell cards and scrolls have individual inscriptions. Preserve the item's
   // actual name in the grid, and open the validated media interface to equip.
   const name=g.name??spellMediaNames[g.kind],kind=spellMediaTabs[g.kind];
   put({id:'gear:'+g.id,object:'item:'+g.kind,name,icon:'scroll',label:spellMediaNames[g.kind],tag:equipped.has(g.id)?'Equipped':'',marked:equipped.has(g.id),
     ...(g.kind==='spellDeck'?{deckCount:Math.max(0,(g.spellMedia?.cards?.length??0)-(p.spellMediaDraw?.deckId===g.id?(p.spellMediaDraw.held?.filter(id=>g.spellMedia.cards.some(r=>r.id===id)).length??0):0))}:{}),
    info:[stat('Medium',spellMediaNames[g.kind]),...(g.kind==='spellDeck'?[stat('Unspent cards',g.spellMedia?.cards?.length??0)]:[])],actions:[rpgButton('Manage spell media','spellMediaOpen',{kind,id:g.id},true)]});
   continue;
  }
  const def=GEAR[g.kind],v=gearStats(g)??{},slot=def?.slot??'weapon',marked=equipped.has(g.id);
  const parts=Object.values(g.parts??{}).filter(x=>x&&typeof x==='object');
  const mount=p.gearEquipped?.backWeapon===g.id?'back':p.gearEquipped?.hipWeapon===g.id?'hip':null;
  const actions=g.kind==='ballista'?[rpgButton('Deploy','deploy',{gear:g.id},true)]:mount?
   [rpgButton('Draw','backWeapon',{mode:'draw',slot:mount,item:g.kind},true),
    rpgButton('Unequip from '+mount,'backWeapon',{mode:'remove',slot:mount,item:g.kind})]:
   [marked?rpgButton('Unequip','gearUnequip',{slot:slot==='tool'?g.kind:p.gearEquipped?.auxWeapon===g.id?'auxWeapon':slot}):rpgButton('Equip','gearEquip',{gear:g.id},true)];
  if(canInspect)actions.push(rpgButton('Inspect instantly','classInspect',{gear:g.id}));
  if(g.kind==='book')actions.unshift(elementalBookAction(g.id));
  if(slot==='weapon')actions.push(...inventoryMountActions(g.kind,g.id,mount));
  const info=[stat(slot==='armor'?'Defense':slot==='tool'&&g.kind!=='ballista'?'Tool bonus':'Damage',rpgQty(slot==='armor'?v.defense:slot==='tool'&&g.kind!=='ballista'?v.yield:v.damage)),
   stat('Durability',rpgQty(g.durability)+' / '+rpgQty(v.maxDurability??g.maxDurability)),
   stat('Rune slots',(g.sockets??[]).map(k=>k?GEAR_RUNES[k]?.name??display(k):'Empty').join(' · ')||'None'),...(g.curseKnown===true&&g.curse==='wightBrand'?[stat('Curse','Wight brand · 20% lower equipment effectiveness')]:[])];
  put({id:'gear:'+g.id,...(slot==='weapon'&&g.kind!=='ballista'&&!mount?{handDrag:{source:'gear',item:g.kind,gear:g.id}}:{}),object:'item:'+g.kind,name:def?.name??display(g.kind),icon:itemIcon(g.kind),label:'Assembled '+slot,tag:rarityName(g.rarity),rarity:g.rarity,marked,...(mount?{markLabel:'Equipped on '+mount}:{}),
   info,actions,extra:parts.length?'<details class="rpg-components"><summary>Components · '+parts.length+'</summary><ul>'+parts.map(v=>'<li>'+rpgEsc((GEAR_PARTS[v.kind]?.name??display(v.kind))+' · '+rarityName(v.rarity))+'</li>').join('')+'</ul></details>':''});
 }
 if(tab==='parts')for(const part of Object.values(p.gearParts??{}))put({id:'part:'+part.id,object:'part:'+part.kind,name:GEAR_PARTS[part.kind]?.name??display(part.kind),
  icon:'part',label:'Crafted component',tag:rarityName(part.rarity),rarity:part.rarity,info:[stat('Power',rpgQty(part.potency)),stat('Durability',rpgQty(part.durability))],
  desc:'Use this component when assembling gear at a forge.'});
 if(tab==='runes')for(const [k,n] of Object.entries(p.gearRunes??{}))if(n>0&&own(GEAR_RUNES,k))put({id:'rune:'+k,object:'rune:'+k,name:GEAR_RUNES[k].name,icon:'rune',label:'Socket rune',tag:'×'+n,
  info:[stat('In pack',n)],desc:GEAR_RUNES[k].description||'Fit this rune to compatible equipment at a forge.'});
 return result.sort((a,b)=>rpgByName(a,b)||(b.rarity??0)-(a.rarity??0));
}
export function renderRpgDossier(entries,selected,{section,empty='Nothing recorded yet.',name='Entries',art=true,buckets=false,floating=false,iconsOnly=false}){
 if(!entries.length)return '<p class="empty-inventory">'+rpgEsc(empty)+'</p>';
 if(floating)return '<div class="rpg-list pixel-catalog'+(iconsOnly?' pixel-icon-catalog':'')+'" role="group" aria-label="'+rpgEsc(name)+'">'+entries.map((v,i)=>{
  const key=section+':'+v.id+':'+i,preview=v.object??(section==='build'?'build:'+v.id:null);
  return '<button type="button" class="rpg-entry pixel-catalog-entry" data-act="rpgFocus" data-section="'+section+'" data-id="'+rpgEsc(v.id)+'" data-item-popup="'+rpgEsc(key)+'" aria-label="'+rpgEsc(v.name)+'"'+
   (preview?previewAttributes(preview,v.name):'')+inventoryMenuAttrs(section)+'>'+(v.graphic??pixelIcon(preview,v.icon))+(iconsOnly?'':'<span><b>'+rpgEsc(v.name)+'</b><small>'+rpgEsc(v.label??'')+'</small></span>'+(v.tag?'<span class="rpg-entry-tag">'+rpgEsc(v.tag)+'</span>':''))+'</button>'+itemTemplate(v,section,key);
 }).join('')+'</div>';
 const item=entries.find(v=>v.id===selected)??entries[0];
 return '<div class="rpg-dossier'+(buckets?' inventory-buckets':'')+'"><div class="rpg-list" role="group" aria-label="'+rpgEsc(name)+'">'+entries.map(v=>
  '<button type="button" class="rpg-entry" data-act="rpgFocus" data-section="'+section+'" data-id="'+rpgEsc(v.id)+'" aria-current="'+String(v===item)+'"'+
  ((v.object||section==='build'||section==='forgeParts')?previewAttributes(v.object??(section==='build'?'build:':'part:')+v.id,v.name):'')+'>'+rpgGlyph(v.icon??'journal')+
  '<span><b>'+rpgEsc(v.name)+'</b><small>'+rpgEsc(v.label??'')+'</small></span>'+
  (v.marked?'<span class="rpg-equipped" aria-hidden="true">◆</span>':'')+
  (v.tag?'<span class="rpg-entry-tag"'+(v.rarity!=null?' data-rarity="'+Number(v.rarity)+'"':'')+'>'+rpgEsc(v.tag)+'</span>':'')+'</button>').join('')+
  '</div><section class="rpg-detail" data-tip-kind="'+rpgEsc(section)+'" data-tip-id="'+rpgEsc(item.id)+'" aria-label="Selected entry details">'+(art&&!item.object&&!['build','forgeParts'].includes(section)?'<div class="rpg-sigil">'+rpgGlyph(item.icon??'journal')+'</div>':'')+
  '<div class="rpg-kicker">'+rpgEsc(item.label??'')+'</div><h3>'+rpgEsc(item.name)+'</h3>'+
  (item.marked?'<p class="rpg-equipped">◆ '+rpgEsc(item.markLabel??'Equipped')+'</p>':'')+
  (item.info?.length?'<dl class="rpg-stats">'+item.info.map(([k,v])=>'<div><dt>'+rpgEsc(k)+'</dt><dd>'+rpgEsc(v)+'</dd></div>').join('')+'</dl>':'')+
  (item.desc?'<p class="dim">'+rpgEsc(item.desc)+'</p>':'')+(item.extra??'')+
  (item.actions?.filter(Boolean).length?'<div class="rpg-actions">'+item.actions.join('')+'</div>':'')+'</section></div>';
}
// Every slot shows its live load. The original action handlers still own equips and transfers.
export function renderPaperDoll(name,slots,controls,{scope='equipped',objectIcons=false}={}){
 const slot=({key,label,item,icon='kit',kind=null,actions=[],handDrag=null,handDrop=null,info=[]})=>{
  const stamp=scope+':'+key,object=kind?kind.startsWith('part:')||kind.startsWith('rune:')?kind:'item:'+kind:null;
  const thumb=item?'<button type="button" class="pixel-worn" data-inventory-item aria-description="Click for information; right-click or hold for actions." aria-label="'+rpgEsc(label+': '+item)+'" data-item-popup="'+rpgEsc(stamp)+'"'+
   (object?previewAttributes(object,item):'')+(handDrag?' data-hand-drag="'+rpgEsc(JSON.stringify(handDrag))+'"':'')+(handDrop?' data-hand-drop="'+rpgEsc(JSON.stringify(handDrop))+'"':'')+'>' +lootIcon(object,icon,objectIcons)+'</button>'+itemTemplate({name:item,info,label:'Equipped · '+label,actions},'equipment',stamp):rpgGlyph(icon);
  return '<li data-slot="'+rpgEsc(key)+'" data-equipment-slot="'+rpgEsc(key)+'" data-slot-label="'+rpgEsc(label)+'"'+(key==='left'||key==='right'?' data-hand-side="'+(key==='left'?'off':'main')+'"':key==='back'?' data-weapon-mount="back"':'')+
   (item?' data-equipment-drag-cell':'')+' data-equipped="'+String(!!item)+'" aria-label="'+rpgEsc(label+': '+(item||'Empty'))+'">'+thumb+'<small>'+rpgEsc(label)+'</small>'+(!item?'<span class="pixel-empty-slot">Empty</span>':'')+'</li>';
 };
 return '<section class="paper-doll" aria-label="Character and equipment"><section class="paper-doll-stage"><div class="paper-doll-caption"><span class="rpg-kicker">Equipment</span><strong>'+rpgEsc(name||'Wayfarer')+'</strong></div>'+
  '<div class="paper-doll-grid"><ul>'+slots.slice(0,4).map(slot).join('')+'</ul><canvas data-paper-avatar width="204" height="270" aria-hidden="true"></canvas><ul>'+slots.slice(4).map(slot).join('')+'</ul></div></section>'+
  '<div class="paper-doll-controls">'+controls+'</div></section>';
}
export function renderRpgPack(p,state){
 const tabs={all:'All items',supplies:'Supplies',equipment:'Equipment',parts:'Components',runes:'Runes'};
 const t=!state.lootView&&own(tabs,state.packTab)?state.packTab:'all';
 const categories=t==='supplies'?materialNames:t==='equipment'?equipmentNames:null;
 const filter=categories&&own(categories,state.packFilter)?state.packFilter:'all';
 const types=['supplies','equipment','parts','runes'],power=state.bandageHealingPower??1,time=state.realmTime??0;
 const contents=(actor,extras,decorate=v=>v)=>{
  const all=types.flatMap(k=>packEntries(actor,k,'all',power,time)).concat(extras??[]);
  const items=t==='all'?[...all].sort(rpgByName):packEntries(actor,t,filter,power,time).concat((extras??[]).filter(e=>e.tab===t&&(filter==='all'||e.group===filter))).sort(rpgByName);
  return {all:all.map(decorate),items:items.map(decorate),shown:t==='all'?null:new Set(items.map(e=>e.id))};
 };
 const scraps=Object.entries(p.excavationCarry??{}).filter(([,n])=>Number.isInteger(n)&&n>0&&n<10);
 const samples=t==='supplies'&&scraps.length?'<p class="dim">Partial excavation loads: '+scraps.map(([k,n])=>rpgEsc(display(k)+' '+(n/10).toFixed(1))).join(' · ')+'. Whole units go into your pack.</p>':'';
 const header='<div class="rpg-inventory-bar">'+rpgTabs(rpgCategories(tabs),t,'gearPackTab','Inventory sections')+'<span class="rpg-balance">'+rpgGlyph('coin')+' '+rpgEsc(p.pack?.gold??0)+' <small>gold</small></span></div>'+
  (categories?rpgTabs({all:'All',...rpgCategories(categories)},filter,'packFilter',t==='equipment'?'Equipment types':'Supply types'):'')+samples;
 if(state.containers?.length){
  const render=row=>{
   const {all,shown}=contents(row.actor,row.extraEntries,e=>{
    if(e.id?.startsWith('stack:')){
     const k=e.id.slice(6),n=row.actor.pack?.[k]??0;
     const transfer=row.peers.map(q=>rpgQuantity('carryPack',k,n,'Move to '+q.name,{mode:'take',id:row.id,other:q.id})).filter(Boolean);
     const physical=k==='wood'&&n>0?[rpgButton('Carry logs by hand','carryPack',{mode:'liftLogs',id:row.id})]:livestockHandItem(k)?(k==='water'?
      [rpgButton('Hold one Water in left hand','holdAnimalItem',{container:row.id,item:k,slot:'left'})]:
      livestockFeedItem(k)?['right','left'].flatMap(slot=>[rpgButton('Hold stack in '+slot+' hand','holdAnimalItem',{container:row.id,item:k,slot}),
       ...(n>1?[rpgQuantity('holdAnimalItem',k,Math.min(n,inventoryItemFootprint(k).stack),'Hold in '+slot+' hand',{container:row.id,slot,available:Math.min(n,inventoryItemFootprint(k).stack)})]:[])]):
      [rpgButton('Hold one in right hand','holdAnimalItem',{container:row.id,item:k,slot:'right'}),
       rpgButton('Hold one in left hand','holdAnimalItem',{container:row.id,item:k,slot:'left'})]):[];
     return {...e,...(!row.active?{handDrag:null,marked:false}:null),actions:[...physical,...(row.active?e.actions??[]:[]),...transfer]};
    }
    const unique=/^(gear|pack):(.+)$/.exec(e.id??'');
    if(!unique)return e;
    const [_,kind,id]=unique;
    return {...e,...(!row.active?{handDrag:null}:null),actions:[
     ...(row.active||kind==='pack'?e.actions??[]:[]),...row.peers.map(q=>rpgButton('Move to '+q.name,'moveEquipmentToInventory',{source:row.id,target:q.id,[kind]:id}))
    ]};
   });
   return '<section class="character-inventory-container" aria-label="'+rpgEsc(row.name)+' inventory" data-personal-container="'+rpgEsc(row.id)+'">'+
    '<header class="character-container-heading"><strong>'+rpgEsc(row.name)+'</strong><small>'+rpgEsc(row.detail+(row.active?' · Receives gathered items':''))+'</small><span>'+rpgEsc(row.mass)+'</span></header>'+
    renderInventoryGrid(row.grid,all,row.active?'inventory':'inventory-'+row.id,{filter:shown,objectIcons:state.objectIcons,transfer:{side:'inline',peer:row.id}})+'</section>';
  };
  return (state.lootView?'':header)+'<div class="character-inventory-stock" aria-label="Personal inventories">'+state.containers.map(render).join('')+'</div>';
 }
 const {all,items,shown}=contents(p,state.extraEntries);
 return (state.lootView?'':header)+(state.grid?renderInventoryGrid(state.grid,all,'inventory',{filter:shown,objectIcons:state.objectIcons}):renderRpgDossier(items,state.rpgFocus?.inventory,{section:'inventory',empty:filter==='all'?'Nothing in this part of your pack.':'No '+(categories?.[filter]??'matching items').toLowerCase()+' in your pack.',name:'Inventory items',buckets:true,floating:true,iconsOnly:true}));
}


const disabledCraft=(label='Craft')=>'<button type="button" disabled>'+rpgEsc(label)+'</button>';
export function renderRpgCraft(p,state,packRecipes=[]){
 const supplies=state.craftInventory??p.pack??{};
 const groups=[
  ['ammunition','Ammunition',[]],['bandages','Bandages',[]],['components','Equipment components',[]],['furniture','Furniture & decor',[]],['gardening','Gardening',[]],['woodland','Woodland materials',[]],
  ['lighting','Lighting',[]],['packs','Packs & cloth',packRecipes],['shields','Shields',[]],['siege','Siege & camp gear',[]],
  ['storage','Storage & hauling',[]],['products','Workshop products',[]],['workstations','Workstations',[]]
 ];
 const find=id=>groups.find(g=>g[0]===id)[2];
 const recipe=(item,name,cost,{label='Make',act=null,props={},desc='',locked='',stationName='',stationKind='',yieldCount=0,object='item:'+item}={})=>{
  const free=state.freePlay===true&&act!=='plant';
  const short=(free?[]:Object.entries(cost)).filter(([k,n])=>(supplies[k]??0)<n).map(([k,n])=>[k,n-(supplies[k]??0)]);
  return {id:item,name,object,icon:item.startsWith('part:')?'part':'pack',station:stationName||'By hand',stationKind:stationKind|| (locked?'other':'hand'),locked,yieldCount,
   ingredients:free?{}:cost,free,available:!!act&&!locked&&!short.length,
   desc,actions:act?[short.length||locked?disabledCraft(label):rpgButton(label,act,props,true)]:[]};
 };
 find('ammunition').push(recipe('arrows','Arrows',state.arrowCost??{wood:1,fiber:1}, {act:'ammo',props:{item:'arrows'},label:'Make '+(state.ammoYield??8)+' arrows',yieldCount:state.ammoYield??8}),
  recipe('bolts','Bolts',state.stationCraftingVersion===1?(industryRecipe('bolts',state)?.inputs??{}):state.boltCost??{wood:1,ore:1},
   {act:'ammo',props:{item:'bolts'},label:'Make '+(state.ammoYield??8)+' bolts',locked:state.stationCraftingVersion===1?'Use the blacksmith forge workshop.':'',stationName:state.stationCraftingVersion===1?'Blacksmith forge':'By hand',stationKind:state.stationCraftingVersion===1?'smith':'hand',yieldCount:state.ammoYield??8}));
 for(const [id,r] of Object.entries(WOODLAND_CRAFTS))find('woodland').push(recipe('woodland:'+id,r.name,r.inputs,{act:'woodlandCraft',props:{recipe:id},label:'Make '+r.count+' '+display(r.item),yieldCount:r.count,object:'item:'+r.item,desc:r.description}));
 find('gardening').push(recipe('seed','Tree seed',{seed:1},{act:'plant',label:'Plant tree seed',desc:'Plant a seed to grow a tree.'}));
 if(state.handsVersion)find('shields').push(recipe('woodShield','Wooden shield',WOOD_SHIELD_COST,{act:'shieldCraft',label:'Craft wooden shield'}));
 for(const [item,def] of Object.entries(BANDAGES)){
  const use=def.stabilize===null?'Cannot stabilize a bleeding-out ally.':def.stabilize?'Stabilizes a bleeding-out ally after 3 seconds.':'Stabilizes a bleeding-out ally immediately.';
  find('bandages').push(recipe(item,def.name,def.cost,{act:'bandageCraft',props:{item},label:'Craft',desc:use}));
 }
 if(state.stationCraftingVersion===1)for(const [part,def] of Object.entries(GEAR_PARTS)){
  const cost=realmCost(state,gearCommonPartInputs(state,part),'gearCost');
  const hand=gearPartStation(state,part)==='hand';
  find('components').push(recipe('part:'+part,def.name,cost,hand?{act:'gearPart',props:{part},label:'Craft common component',object:'part:'+part}:
   {locked:'Use the station named below to craft this component.',stationName:gearPartStationName(state,part),object:'part:'+part}));
  const finer=realmCost(state,gearFinePartInputs(state,part),'gearCost');
  find('components').push(recipe('fine-part:'+part,def.name+' (fine textiles)',finer,hand?{act:'gearPart',props:{part,material:'fine'},label:'Craft with yarn and cloth',object:'part:'+part,desc:'Can roll a higher grade based on skill.'}:
   {locked:'Use the station named below to craft this component.',stationName:gearPartStationName(state,part),object:'part:'+part}));
 }
 const siege=new Set(['warRam','warCatapult','warTrebuchet','musterBell']);
 const storage=new Set(['basket','barrel','baskets','cart','chest','crate','handcart','sack','vat']);
 const workstations=new Set(['anvil','bench','forge','kiln','loom','millstone','wheel','dryingRack','cuttingBench','researchBench']);
 for(const [item,def] of Object.entries(FURNITURE_ITEMS)){
  if(!def.cost||!def.name)continue;
  const hand=canHandcraftFurniture(state,def),craft=industryRecipe(item,state),cost=hand?handFurnitureCost(state,def):craft?.inputs??def.cost;
  const g=lightingItem(item)?'lighting':siege.has(def.kind)?'siege':storage.has(def.kind)?'storage':workstations.has(def.kind)?'workstations':'furniture';
  const entry=recipe(item,def.name,cost,{act:'furnitureCraft',props:{item},label:'Craft',locked:hand?'':'Use the station named below to craft this item.',stationName:hand?'By hand':recipeStationName(craft?.station)+(craft?.station==='joinery'?' / Workshop Table':''),stationKind:craft?.station??'hand',yieldCount:craft?.count??1,
   desc:def.kind==='bench'?'Place this and use it nearby to make beds, tables, benches, and other wooden furniture. Cloth and packs can be made by hand.':def.outdoorOnly?'Place outdoors after making it.':''});
  if(state.craftLastItem===item&&p.pack?.[item]>0&&!def.portableOnly)entry.actions.push(rpgButton('Place','furnitureStart',{item},true));
  find(g).push(entry);
 }
 for(const item of Object.keys(INDUSTRY_RECIPES)){
  if(FURNITURE_ITEMS[item])continue;
  const r=industryRecipe(item,state);
  if(r)find('products').push(recipe(item,r.name,r.inputs,{stationName:recipeStationName(r.station)+(r.station==='joinery'?' / Workshop Table':''),stationKind:r.station,yieldCount:r.count,desc:r.byproducts?'Also produces '+Object.entries(r.byproducts).map(([k,n])=>n+' '+display(k)).join(', ')+'. Collect both outputs together.':'',locked:['yarn','cloth','canvas'].includes(item)?'Use a Loomhouse or place and use a Loom fixture to make this batch.':'Use the station named below to make a batch.'}));
 }
 const populated=groups.filter(([, ,items])=>items.length),all=populated.flatMap(([id,label,items])=>
  items.map(entry=>({...entry,key:id+':'+entry.id,group:id,groupLabel:label}))).sort(rpgByName);
 const categories={all:'All categories',...rpgCategories(Object.fromEntries(populated.map(([id,label])=>[id,label])))};
 const stations={all:'Any station',...rpgCategories(Object.fromEntries([...new Set(all.map(v=>v.station??'By hand'))].map(name=>[name,name])))};
 const category=own(categories,state.craftCategory)?state.craftCategory:'all';
 const station=own(stations,state.craftStation)?state.craftStation:'all';
 const query=String(state.craftSearch??'').slice(0,90),search=query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
 const terms=v=>[v.name,v.groupLabel,v.station,...Object.keys(v.ingredients??{}).map(k=>display(k))].join(' ').toLocaleLowerCase();
 const active=all.filter(v=>(category==='all'||v.group===category)&&(station==='all'||v.station===station)&&(!state.craftOnly||v.available)&&
   search.every(term=>terms(v).includes(term))).sort((a,b)=>Number(b.available)-Number(a.available)||rpgByName(a,b));
 const pageSize=10,pageCount=Math.max(1,Math.ceil(active.length/pageSize));
 const selectedIndex=active.findIndex(v=>v.key===state.craftRecipe);
 const page=selectedIndex>=0?Math.floor(selectedIndex/pageSize):Math.min(pageCount-1,Math.max(0,Number.isInteger(state.craftPage)?state.craftPage:0));
 const rows=active.slice(page*pageSize,(page+1)*pageSize),chosen=active[selectedIndex]??rows[0]??null;
 const plan=all.filter(v=>Number.isSafeInteger(state.craftPlan?.[v.key])&&state.craftPlan[v.key]>0)
  .slice(0,20).map(v=>[v,Math.min(99,state.craftPlan[v.key])]);
 const planTotal=new Map();
 for(const [row,qty] of plan)for(const [k,n] of positiveCosts(row.ingredients))planTotal.set(k,(planTotal.get(k)??0)+n*qty);
 const lacking=v=>positiveCosts(v.ingredients).filter(([k,n])=>(supplies[k]??0)<n);
 const status=v=>v.available?['ready','Ready to make']:v.locked?['station','Use '+v.station]:['missing',lacking(v).length?'Materials missing':'Unavailable'];
 const producer=k=>all.find(v=>v.id===k&&!v.key.startsWith('gardening'))??all.find(v=>v.object==='item:'+k&&v.id!=='seed');
 const needs=(cost,where)=>positiveCosts(cost).map(([k,n])=>{
  const have=supplies[k]??0,short=Math.max(0,n-have),source=producer(k);
  return '<li '+(short?'data-material-short':'')+'><span>'+costIcon(k,n)+(source&&source.key!==chosen?.key?
   ' <button type="button" class="recipe-source"'+catalogData('craftFindIngredient',{id:source.key})+' aria-label="'+rpgEsc('Find recipe for '+display(k))+'">Recipe ↗</button>':'')+'</span>'+
   '<small>'+rpgEsc(short?have+' in reach · '+Math.ceil(short)+' missing':have+' in reach ✓')+'</small></li>';
 }).join('');
 const planControl=(name,entry,mode,disabled=false)=>'<button type="button"'+(disabled?' disabled':'')+
  catalogData('craftPlanChange',{id:entry.key,mode})+' aria-label="'+rpgEsc(name)+'">'+(mode==='remove'?'-':'+')+'</button>';
 const options=(items,selected)=>Object.entries(items).map(([id,label])=>'<option value="'+rpgEsc(id)+'"'+(id===selected?' selected':'')+'>'+rpgEsc(label)+'</option>').join('');
 const range=active.length?(page*pageSize+1)+'–'+Math.min((page+1)*pageSize,active.length)+' of '+active.length:'0 results';
 const pagers='<nav class="recipe-pager" aria-label="Recipe pages"><button type="button"'+catalogData('craftPage',{page:page-1})+(page===0?' disabled':'')+'>‹ Prev</button><span>'+range+'</span><button type="button"'+catalogData('craftPage',{page:page+1})+(page+1===pageCount?' disabled':'')+'>Next ›</button></nav>';
 const browser='<section class="recipe-browser" aria-label="Recipe list"><header><h3>Recipe book <small>'+all.length+' recipes</small></h3></header>'+
  '<label for="recipeSearch">Search name, ingredient or station</label><input id="recipeSearch" type="search" maxlength="90" value="'+rpgEsc(query)+'" placeholder="e.g. yarn, wood, Loomhouse">'+
  '<div class="recipe-filters"><label for="recipeCategory"><span>Category</span><select id="recipeCategory" data-craft-category="'+rpgEsc(category)+'">'+options(categories,category)+'</select></label>'+
  '<label for="recipeStation"><span>Station</span><select id="recipeStation">'+options(stations,station)+'</select></label>'+
  '<label class="craftable-filter"><input id="recipeOnly" type="checkbox"'+(state.craftOnly?' checked':'')+'> Ready here only</label></div>'+
  '<div class="recipe-index" role="group" aria-label="Choose a recipe">'+
  rows.map(v=>{const [kind,label]=status(v);return '<button type="button" class="recipe-row"'+catalogData('selectCraftRecipe',{id:v.key})+' aria-pressed="'+String(v===chosen)+'">'+pixelIcon(v.object,v.icon)+
   '<span><strong>'+rpgEsc(v.name)+'</strong><small>'+rpgEsc(v.station)+'</small><small class="recipe-status" data-state="'+kind+'">'+rpgEsc(kind==='station'?'Workshop':label)+'</small></span></button>';}).join('')+
  (!rows.length?'<p class="dim">No recipes match. Try a wider search or filter.</p>':'')+'</div>'+pagers+'</section>';
 const detail=chosen?'<section class="recipe-detail" aria-label="Selected recipe" tabindex="-1">'+
  '<header><div><span class="rpg-kicker">'+rpgEsc(chosen.groupLabel)+'</span><h3>'+rpgEsc(chosen.name)+'</h3></div>'+
  (chosen.yieldCount?'<span class="recipe-yield">Makes ×'+rpgEsc(chosen.yieldCount)+'</span>':'')+'</header>'+
  '<div class="recipe-hero"><figure aria-label="'+rpgEsc(chosen.name+' preview')+'">'+catalogPortrait(chosen.object,272,210)+'</figure>'+
   '<div><span data-state="'+status(chosen)[0]+'" class="recipe-status">'+rpgEsc(status(chosen)[1])+'</span><h4>Station</h4><p>'+rpgEsc(chosen.station??'By hand')+'</p>'+
   (chosen.locked?'<p class="dim">'+rpgEsc(chosen.locked)+'</p>':'')+'</div></div>'+
  (chosen.desc?'<p class="recipe-description">'+rpgEsc(chosen.desc)+'</p>':'')+
  '<h4>Ingredients</h4>'+(positiveCosts(chosen.ingredients).length?'<ul class="recipe-requirements">'+needs(chosen.ingredients,'recipe')+'</ul>':
   '<p class="dim">'+(chosen.free?'No ingredients in Free Play.':'No ingredients listed.')+'</p>')+
  (chosen.info?.filter(([k])=>k!=='Ingredients').length?'<dl class="rpg-stats">'+chosen.info.filter(([k])=>k!=='Ingredients').map(([k,v])=>'<div><dt>'+rpgEsc(k)+'</dt><dd>'+rpgEsc(v)+'</dd></div>').join('')+'</dl>':'')+
  '<div class="recipe-actionbar">'+(chosen.actions??[]).join('')+
   (chosen.locked&&state.craftRoom?.type===chosen.stationKind?rpgButton('Open workshop','view',{id:state.craftRoom.id},true):'')+
  (chosen.id==='seed'?'':'<button type="button" class="recipe-plan-add"'+catalogData('craftPlanChange',{id:chosen.key,mode:'add'})+
   ((!state.craftPlan?.[chosen.key]&&plan.length>=20)||(state.craftPlan?.[chosen.key]??0)>=99?' disabled':'')+'>+ Shopping list</button>')+'</div>'+
  '</section>':'<section class="recipe-detail" aria-label="Selected recipe"><h3>Recipe details</h3><p>Choose a matching recipe to see how to make it.</p></section>';
 const shopping='<aside class="recipe-shopping" aria-label="Shopping list"><details data-craft-shopping'+((state.craftShoppingOpen??!!plan.length)?' open':'')+'><summary>Shopping list <small>'+plan.reduce((n,[,qty])=>n+qty,0)+' planned batches</small></summary>'+
  (plan.length?'<div class="recipe-plan-grid"><div><h4>Planned recipes</h4><ul class="recipe-planned">'+plan.map(([v,n])=>'<li><span>'+rpgEsc(v.name)+'</span><span class="recipe-plan-count">'+
   planControl('Remove one '+v.name,v,'remove')+'<b>'+n+'</b>'+planControl('Add one '+v.name,v,'add',n>=99)+'</span></li>').join('')+'</ul></div>'+
   '<div><h4>Total materials</h4>'+(planTotal.size?'<ul class="recipe-requirements">'+needs(Object.fromEntries(planTotal),'plan')+'</ul>':'<p class="dim">No materials required.</p>')+'</div></div>'+
   '<p class="dim">Planning does not reserve materials.</p><button type="button" data-act="clearCraftPlan">Clear list</button>':'<p class="dim">Choose a recipe and add a batch to plan your ingredients.</p>')+'</details></aside>';
 return '<div class="recipe-workspace"><div class="recipe-layout">'+browser+detail+shopping+'</div></div>';

}
