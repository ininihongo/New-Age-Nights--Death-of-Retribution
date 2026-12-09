import {previewAttributes,previewButton} from './object-studio.mjs';
import {FURNITURE_ITEMS,PORTABLE_LIGHTS,lightingItem} from './architecture.mjs';
import {BANDAGES,GEAR,REALM_SPELLS,display} from './rules.mjs';
import {bandagesInstant,bandageHealing} from './special-tree.mjs';
import {INDUSTRY_FOOD,REALM_FORAGE,canHandcraftFurniture,industryRecipe} from './industry.mjs';
import {GEAR_PARTS,GEAR_RUNES,GEAR_RARITIES,gearStats,realmWeaponMountOptions} from './gear.mjs';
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
export const rpgTabs=(options,active,act,label)=>'<nav class="loot-tabs rpg-tabs" aria-label="'+rpgEsc(label)+'">'+Object.entries(options).map(([id,name])=>
 '<button type="button" data-act="'+act+'" data-kind="'+id+'" aria-pressed="'+String(id===active)+'">'+rpgEsc(name)+'</button>').join('')+'</nav>';
const rpgQty=n=>Number.isFinite(n)?Math.round(n*10)/10:0;
const grades=['','Plain','Fine','Superior','Masterwork','Legendary'];
const scrolls=Object.fromEntries(Object.entries(REALM_SPELLS).map(([k,v])=>[v.scroll,k]));
const foods=k=>k==='food'||k==='water'||own(INDUSTRY_FOOD,k);
const materialGroup=k=>lightingItem(k)?'lighting':own(FURNITURE_ITEMS,k)?'furniture':foods(k)||own(REALM_FORAGE,k)?'provisions':own(scrolls,k)?'scrolls':(['arrows','bolts','seed','gold','lockpick'].includes(k)||own(BANDAGES,k))?'field':'materials';
const materialNames={provisions:'Provisions',field:'Field supplies',materials:'Materials',scrolls:'Scrolls',furniture:'Furniture',lighting:'Lighting'};
const rarityName=rank=>GEAR_RARITIES[rank]??'Common';
const stat=(k,v)=>[k,String(v)];
const itemIcon=k=>GEAR[k]?.slot==='armor'?'armor':'kit';
const inventoryMountActions=(kind,gear=null,already=null)=>realmWeaponMountOptions(kind).filter(slot=>slot!==already)
 .map(slot=>rpgButton('Equip on '+slot,'backWeapon',{mode:'equip',slot,item:kind,...(gear?{gear}:{})}));
export function packEntries(p,tab,filter='all',healingPower=1){
 const result=[];
 const equipped=new Set(Object.values(p.gearEquipped??{}));
 const put=(entry)=>result.push(entry);
 if(tab==='supplies'||tab==='equipment')for(const [k,n] of Object.entries(p.pack??{})){
  const g=own(GEAR,k)?GEAR[k]:null;
  if(!(n>0)||(tab==='equipment')!==!!g)continue;
  const learned=own(scrolls,k)&&p.learnedSpells?.includes(scrolls[k]);
  const group=g?(g.slot==='armor'?'Armor':g.slot==='offhand'?'Shield':g.slot==='tool'?'Tool':'Weapon'):materialGroup(k);
  if(!g&&filter!=='all'&&filter!==group)continue;
  const furniture=FURNITURE_ITEMS[k],bandage=own(BANDAGES,k)?BANDAGES[k]:null,actions=[];
  const light=furniture?.portableOnly?PORTABLE_LIGHTS[furniture.kind]:null;
  if(light){
   const equipped=p.portableLight?.kind===furniture.kind;
   actions.push(rpgButton(equipped&&p.portableLight.mode==='hand'?'Keep in hand':'Hold in hand','portableLight',{item:k,mode:'hand'}),
    rpgButton(equipped&&p.portableLight.mode==='belt'?'Keep on belt':'Attach to belt','portableLight',{item:k,mode:'belt'}));
   if(equipped)actions.push(rpgButton('Extinguish & stow','portableLight',{item:k,mode:'stow'}));
  }else if(furniture)actions.push(rpgButton('Place','furnitureStart',{item:k},true));
  if(k==='water')actions.push(rpgButton(p.earthHands==='bucket'?'Stow bucket':'Equip water bucket','earthHands',{mode:p.earthHands==='bucket'?'stow':'bucket'}));
  if(k==='dirt'||k==='wetDirt'){
   const selected=p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt');
   actions.push(rpgButton(selected?'Stow bucket':k==='wetDirt'?'Equip wet dirt bucket':'Equip dirt bucket','earthHands',{mode:selected?'stow':'dirtBucket',material:k}));
  }
  if(k==='hatchet'||k==='pick'||k==='shovel')actions.push(rpgButton(p.earthHands===k?'Stow tool':'Hold in hand','earthHands',{mode:p.earthHands===k?'stow':k}));
  if(foods(k))actions.push(rpgButton(k==='water'?'Drink':'Eat','eat',{item:k},true));
  if(g)actions.push(k==='ballista'?rpgButton('Deploy','deploy',{},true):g.slot!=='tool'?
   (p[g.slot]===k&&!p.gearEquipped?.[g.slot]?rpgButton('Unequip','gearUnequip',{slot:g.slot}):rpgButton('Equip','equip',{item:k},true)):'');
  if(g?.slot==='weapon')actions.push(...inventoryMountActions(k));
  if(bandage)actions.push(rpgButton('Apply to yourself','bandageHeal',{item:k},true));
  if(own(REALM_FORAGE,k))actions.push(rpgButton('Pack as provisions','packForage',{item:k},true));
  if(own(scrolls,k)&&!learned)actions.push(rpgButton('Learn spell','learnSpell',{spell:scrolls[k]},true));
  actions.push(rpgQuantity('drop',k,n,'Drop'));
  const info=[stat('In pack',n)];
  if(bandage){
   info.push(stat('Healing',bandageHealing(p,k,healingPower)+' HP '+(bandagesInstant(p)?'immediately':'over '+bandage.seconds+' s')));
   info.push(stat('Stabilization',bandage.stabilize===null?'None':bandage.stabilize?'3 s standing still':'Immediate'));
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
  put({id:'stack:'+k,object:'item:'+k,name:display(k),icon:g?itemIcon(k):group==='provisions'?'food':group==='scrolls'?'scroll':'pack',
   label:g?group:materialNames[group],tag:'×'+n,marked:(k==='water'?p.earthHands==='bucket':k==='dirt'||k==='wetDirt'?p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt'):p.earthHands===k)||!!g&&((g.slot==='weapon'&&p.weapon===k&&!p.gearEquipped?.weapon)||(g.slot==='armor'&&p.armor===k&&!p.gearEquipped?.armor)||(g.slot==='offhand'&&p.offhand===k)),
   info,desc:own(scrolls,k)?learned?'You already know this spell.':REALM_SPELLS[scrolls[k]].description:
    light?'Hold in your off hand for full light, or attach to your belt for a smaller radius. Uses one '+display(light.fuel).toLowerCase()+' when lit.':
    furniture?furniture.wallOnly?'Place beside a substantial wall in a building you have claimed. The sconce aligns itself.':
     (furniture.roadsideOnly?'Place beside a road on clear ground. ':furniture.outdoorOnly?'Place outdoors on clear ground. ':'Place outdoors or in a building you have claimed. ')+'Hold R to rotate, or Shift+R to turn the other way.':
    own(REALM_FORAGE,k)?'Pack this forage into provisions you can eat.':g?.slot==='tool'?'Used automatically for suitable work while carried.':'',actions});
 }
 if(tab==='supplies'&&(filter==='all'||filter==='materials'))for(const k of ['dirt','wetDirt'])if(!p.pack?.[k]&&p.excavationCarry?.[k]>0){
  const selected=p.earthHands==='dirtBucket'&&Boolean(p.wetSoilBucket)===(k==='wetDirt'),n=(p.excavationCarry[k]/10).toFixed(1);
  put({id:'stack:'+k,object:'item:'+k,name:display(k),icon:'pack',label:'Materials',tag:n,marked:selected,
   info:[stat('In pack',n),stat('Bucket pour','0.1 '+(k==='wetDirt'?'wet dirt':'dirt')+' · once per second')],
   actions:[rpgButton(selected?'Stow bucket':k==='wetDirt'?'Equip wet dirt bucket':'Equip dirt bucket','earthHands',{mode:selected?'stow':'dirtBucket',material:k})]});
 }
 if(tab==='equipment')for(const g of Object.values(p.gearItems??{})){
  const def=GEAR[g.kind],v=gearStats(g)??{},slot=def?.slot??'weapon',marked=equipped.has(g.id);
  const parts=Object.values(g.parts??{}).filter(x=>x&&typeof x==='object');
  const mount=p.gearEquipped?.backWeapon===g.id?'back':p.gearEquipped?.hipWeapon===g.id?'hip':null;
  const actions=g.kind==='ballista'?[rpgButton('Deploy','deploy',{gear:g.id},true)]:mount?
   [rpgButton('Draw','backWeapon',{mode:'draw',slot:mount,item:g.kind},true),
    rpgButton('Unequip from '+mount,'backWeapon',{mode:'remove',slot:mount,item:g.kind})]:
   [marked?rpgButton('Unequip','gearUnequip',{slot:slot==='tool'?g.kind:slot}):rpgButton('Equip','gearEquip',{gear:g.id},true)];
  if(slot==='weapon')actions.push(...inventoryMountActions(g.kind,g.id,mount));
  const info=[stat(slot==='armor'?'Defense':slot==='tool'&&g.kind!=='ballista'?'Tool bonus':'Damage',rpgQty(slot==='armor'?v.defense:slot==='tool'&&g.kind!=='ballista'?v.yield:v.damage)),
   stat('Durability',rpgQty(g.durability)+' / '+rpgQty(v.maxDurability??g.maxDurability)),
   stat('Rune slots',(g.sockets??[]).map(k=>k?GEAR_RUNES[k]?.name??display(k):'Empty').join(' · ')||'None')];
  put({id:'gear:'+g.id,object:'item:'+g.kind,name:def?.name??display(g.kind),icon:itemIcon(g.kind),label:'Assembled '+slot,tag:rarityName(g.rarity),rarity:g.rarity,marked,...(mount?{markLabel:'Equipped on '+mount}:{}),
   info,actions,extra:parts.length?'<details class="rpg-components"><summary>Components · '+parts.length+'</summary><ul>'+parts.map(v=>'<li>'+rpgEsc((GEAR_PARTS[v.kind]?.name??display(v.kind))+' · '+rarityName(v.rarity))+'</li>').join('')+'</ul></details>':''});
 }
 if(tab==='parts')for(const part of Object.values(p.gearParts??{}))put({id:'part:'+part.id,object:'part:'+part.kind,name:GEAR_PARTS[part.kind]?.name??display(part.kind),
  icon:'part',label:'Crafted component',tag:rarityName(part.rarity),rarity:part.rarity,info:[stat('Power',rpgQty(part.potency)),stat('Durability',rpgQty(part.durability))],
  desc:'Use this component when assembling gear at a forge.'});
 if(tab==='runes')for(const [k,n] of Object.entries(p.gearRunes??{}))if(n>0&&own(GEAR_RUNES,k))put({id:'rune:'+k,object:'rune:'+k,name:GEAR_RUNES[k].name,icon:'rune',label:'Socket rune',tag:'×'+n,
  info:[stat('In pack',n)],desc:GEAR_RUNES[k].description||'Fit this rune to compatible equipment at a forge.'});
 return result.sort((a,b)=>Number(!!b.marked)-Number(!!a.marked)||a.name.localeCompare(b.name)||(b.rarity??0)-(a.rarity??0));
}
export function renderRpgDossier(entries,selected,{section,empty='Nothing recorded yet.',name='Entries',art=true}){
 if(!entries.length)return '<p class="empty-inventory">'+rpgEsc(empty)+'</p>';
 const item=entries.find(v=>v.id===selected)??entries[0];
 return '<div class="rpg-dossier"><div class="rpg-list" role="group" aria-label="'+rpgEsc(name)+'">'+entries.map(v=>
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
export function renderRpgPack(p,state){
 const tabs={supplies:'Supplies',equipment:'Equipment',parts:'Components',runes:'Runes'};
 const t=own(tabs,state.packTab)?state.packTab:'supplies',filter=state.packFilter??'all';
 const items=packEntries(p,t,filter,state.bandageHealingPower??1);
 const scraps=Object.entries(p.excavationCarry??{}).filter(([,n])=>Number.isInteger(n)&&n>0&&n<10);
 const samples=t==='supplies'&&scraps.length?'<p class="dim">Partial excavation loads: '+scraps.map(([k,n])=>rpgEsc(display(k)+' '+(n/10).toFixed(1))).join(' · ')+'. Whole units go into your pack.</p>':'';
 return '<div class="rpg-inventory-bar">'+rpgTabs(tabs,t,'gearPackTab','Inventory sections')+'<span class="rpg-balance">'+rpgGlyph('coin')+' '+rpgEsc(p.pack?.gold??0)+' <small>gold</small></span></div>'+
  (t==='supplies'?rpgTabs({all:'All',...materialNames},filter,'packFilter','Supply types'):'')+
  samples+renderRpgDossier(items,state.rpgFocus?.inventory,{section:'inventory',empty:filter==='all'?'Nothing in this part of your pack.':'No '+(materialNames[filter]??'matching supplies').toLowerCase()+' in your pack.',name:'Inventory items'})+
  (t==='supplies'?'<details class="rpg-fieldcraft"><summary>Fieldcraft</summary><div class="rpg-actions">'+('<div class="object-inline-recipe">'+previewButton('item:arrows','Arrows')+rpgButton('Make 8 arrows','ammo',{item:'arrows'})+'</div>')+(state.stationCraftingVersion===1?'<small>Bolts require a blacksmith.</small>':('<div class="object-inline-recipe">'+previewButton('item:bolts','Bolts')+rpgButton('Make 8 bolts','ammo',{item:'bolts'})+'</div>'))+('<div class="object-inline-recipe">'+previewButton('item:seed','Tree seed')+rpgButton('Plant tree seed','plant')+'</div>')+(state.handsVersion?('<div class="object-inline-recipe">'+previewButton('item:woodShield','Wooden shield')+rpgButton('Craft wooden shield · 3 Wood, 1 Fiber','shieldCraft')+'</div>'):'')+'</div></details>'+medicineCraftPane(p,state)+furnitureCraftPane(p,state):'');
}

function medicineCraftPane(p,state){
 return '<details class="rpg-fieldcraft" data-craft-bandages'+(state.bandageCraftOpen?' open':'')+'><summary>Craft bandages</summary>'+
  Object.entries(BANDAGES).map(([item,def])=>{
   const cost=Object.entries(def.cost),enough=cost.every(([k,n])=>((state.craftInventory??p.pack)?.[k]??0)>=n);
   return '<div class="row object-recipe"><span>'+previewButton('item:'+item,def.name)+'<small>'+cost.map(([k,n])=>rpgEsc(n+' '+display(k))).join(' · ')+'</small></span>'+
    (enough?rpgButton('Craft','bandageCraft',{item}):'<button type="button" disabled>Craft</button>')+'</div>';
  }).join('')+'</details>';
}

function furnitureCraftPane(p,state){
 return '<details class="rpg-fieldcraft" data-craft-furniture'+(state.furnitureCraftOpen?' open':'')+'><summary>'+(state.packFilter==='lighting'?'Craft lights':'Craft furniture &amp; town props')+'</summary>'+
  Object.entries(FURNITURE_ITEMS).filter(([item,def])=>def.cost&&def.name&&(state.packFilter!=='lighting'||lightingItem(item))).map(([item,def])=>{
   const hand=canHandcraftFurniture(state,def),recipe=industryRecipe(item,state),cost=Object.entries(hand?def.cost:recipe.inputs),enough=cost.every(([k,n])=>((state.craftInventory??p.pack)?.[k]??0)>=n);
   return '<div class="row object-recipe"><span>'+previewButton('item:'+item,def.name)+'<small>'+cost.map(([k,n])=>rpgEsc(n+' '+display(k))).join(' · ')+'</small></span>'+
    (!hand?'<small>Blacksmith only</small>':enough?rpgButton('Craft','furnitureCraft',{item}):'<button type="button" disabled>Craft</button>')+'</div>';
  }).join('')+'</details>';
}
