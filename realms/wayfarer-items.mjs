import {wayfarerMesh} from './wayfarer-static.mjs';
const ids=Object.freeze({
 "clay": "loose_clay",
 "coal": "loose_coal",
 "copperOre": "loose_copperOre",
 "fiber": "loose_fiber",
 "goldOre": "loose_goldOre",
 "grain": "loose_grain",
 "hide": "loose_hide",
 "ore": "loose_ore",
 "stone": "loose_stone",
 "arrows": "arrows",
 "bolts": "bolts",
 "driedFruit": "dried_fruit",
 "bark": "tannin_bark",
 "ash": "wood_ash",
 "shepherdCrook": "shepherds_crook",
 "cheese": "farm_cheese",
 "farmMeal": "farm_meal",
 "woolYarn": "wool_yarn",
 "woolCloth": "wool_cloth",
 "compost": "compost",
 "charcoal": "charcoal",
 "ironBloom": "iron_bloom",
 "ironBar": "iron_bar",
 "ironFittings": "iron_fittings",
 "horseshoes": "horseshoes",
 "shears": "hand_shears",
 "lockpick": "lockpick",
 "plank": "sawn_boards",
 "barrel": "barrel",
 "wheel": "cart_wheel",
 "tannin": "tannin_liquor",
 "leather": "leather",
 "strap": "leather_straps",
 "yarn": "spun_yarn",
 "cloth": "woven_cloth",
 "canvas": "canvas",
 "dye": "dyestuff",
 "dyedCloth": "dyed_cloth",
 "fullcloth": "fulled_cloth",
 "brick": "fired_bricks",
 "pot": "earthenware_pot",
 "glass": "glass",
 "bottle": "glass_bottle",
 "flour": "flour",
 "meal": "coarse_meal",
 "dough": "bread_dough",
 "bread": "bread",
 "stew": "pottage",
 "furn_campaignMap": "campaign_relief_map",
 "furn_basket": "wicker_basket",
 "furn_barrel": "coopered_barrel",
 "furn_shelf": "wall_shelf",
 "furn_bowl": "carved_bowl",
 "furn_slate": "writing_slate",
 "furn_desk": "writing_desk",
 "furn_bench": "workshop_table",
 "furn_seatBench": "sitting_bench",
 "furn_chair": "wooden_chair",
 "furn_logs": "stacked_firewood",
 "furn_log": "chopping_log",
 "furn_rack": "tool_rack",
 "furn_mine": "mine_grate",
 "furn_cart": "workshop_trolley",
 "furn_ore": "ore_display",
 "furn_crate": "wooden_crate",
 "furn_sack": "burlap_sack",
 "furn_counter": "shop_counter",
 "furn_scales": "merchant_scales",
 "furn_chest": "wooden_chest",
 "furn_table": "wooden_table",
 "furn_ledger": "ledger",
 "furn_forge": "forge_fixture",
 "furn_anvil": "anvil_fixture",
 "furn_cot": "cot",
 "furn_target": "practice_target",
 "furn_books": "bookcase",
 "furn_lectern": "reading_lectern",
 "furn_crib": "crib",
 "furn_stool": "wooden_stool",
 "furn_brazier": "brazier",
 "furn_kiln": "kiln_fixture",
 "furn_vat": "wooden_vat",
 "furn_loom": "loom_fixture",
 "furn_wheel": "potters_wheel",
 "furn_jar": "clay_jar",
 "furn_millstone": "millstone_fixture",
 "furn_loaf": "display_bread",
 "furn_hearth": "stone_hearth",
 "furn_feedTrough": "livestock_trough",
 "furn_standingTorch": "standing_torch",
 "furn_wallSconce": "wall_torch_sconce",
 "furn_lanternPost": "roadside_lantern_post",
 "furn_handTorch": "hand_torch",
 "furn_lantern": "hand_lantern",
 "furn_yard_warRam": "battering_ram_kit",
 "furn_yard_warCatapult": "catapult_kit",
 "furn_yard_warTrebuchet": "trebuchet_kit",
 "furn_yard_musterBell": "muster_bell_kit",
 "furn_yard_handcart": "handcart",
 "furn_yard_timber": "timber_stack",
 "furn_yard_baskets": "gathering_baskets",
 "furn_yard_cookware": "outdoor_cookware",
 "furn_yard_toolrack": "yard_tool_rack",
 "furn_yard_wares": "market_wares_rack",
 "furn_yard_ceramics": "ceramics_rack",
 "furn_yard_firewood": "firewood_stack",
 "rag": "rag",
 "clothBandage": "cloth_bandage",
 "wrapping": "wrapping",
 "quarterstaff": "quarterstaff",
 "axe": "iron_axe",
 "sword": "longsword",
 "gauntlet": "iron_knuckles",
 "bow": "longbow",
 "crossbow": "crossbow",
 "ballista": "mini_ballista",
 "wand": "willow_wand",
 "spellstaff": "runed_staff",
 "book": "grimoire",
 "armor": "mail_armor",
 "leathers": "ranger_leathers",
 "robes": "runespun_robes",
 "hatchet": "foresters_hatchet",
 "pick": "miners_pick",
 "shovel": "iron_shovel",
 "woodShield": "wooden_shield",
 "part:stave": "staff_shaft",
 "part:wrap": "bound_grip",
 "part:haft": "hardwood_haft",
 "part:axeHead": "axe_head",
 "part:blade": "forged_blade",
 "part:guard": "guard_and_pommel",
 "part:knuckles": "knuckle_plates",
 "part:limb": "bow_limbs",
 "part:string": "bowstring",
 "part:stock": "crossbow_stock",
 "part:latch": "trigger_assembly",
 "part:frame": "ballista_frame",
 "part:windlass": "winding_mechanism",
 "part:focus": "crystal_focus",
 "part:greaterFocus": "runed_crystal_cluster",
 "part:binding": "book_binding",
 "part:leaves": "inscribed_leaves",
 "part:mail": "riveted_mail_panels",
 "part:buckles": "fitted_buckles",
 "part:lining": "padded_lining",
 "part:hide": "supple_hide_panels",
 "part:cloth": "runespun_cloth",
 "part:thread": "enchanted_embroidery",
 "part:pickHead": "miners_pick_head",
 "part:shovelHead": "shovel_blade",
 "rune:ember": "ember_rune",
 "rune:reach": "horizon_rune",
 "rune:ward": "ward_rune",
 "rune:temper": "temper_rune",
 "rune:harvest": "prospector_rune",
 "bucket": "water_bucket",
 "water": "water_bucket",
 "emptyBucket": "empty_bucket",
 "dirtBucket": "dirt_bucket",
 "wetDirtBucket": "wet_dirt_bucket",
 "handTorch": "hand_torch",
 "lantern": "hand_lantern",
 "sack": "sack",
 "bag": "bag",
 "backpack": "backpack",
 "gold": "gold_coins",
 "scrollLance": "aether_lance",
 "scrollCreateHomunculus": "create_homunculus",
 "scrollEmber": "ember_orb",
 "scrollKickSoul": "kick_soul",
 "scrollPossessBody": "possess_body",
 "lessonScroll": "lesson_scroll_named_template",
 "note": "note_post_office_mail",
 "battlePlan": "sealed_battle_plan"
});
export const wayfarerItemId=k=>Object.hasOwn(ids,k)?ids[k]:null;
const grip={
 sword:[.68,-.045], axe:[.84,.13], hatchet:[.77,.105], pick:[.84,.14], shovel:[.56,.39],
 quarterstaff:[.65,.74], spellstaff:[.66,.74], shepherdCrook:[.67,.75], wand:[1,.045],
 bow:[.77,0,'bow'], crossbow:[.73,-.20,'crossbow'], ballista:[.94,-.20,'crossbow'],
 woodShield:[1,.21,'shield'], gauntlet:[.56,.105], book:[.67,0,'book'],
 sack:[.55,.49], bag:[.58,.44], backpack:[.82,.46],
 bucket:[.68,.45], dirtBucket:[.68,.45], wetDirtBucket:[.68,.45], handTorch:[.50,.21], lantern:[.65,.42]
};
// Datum points on the authored handles, riser, stock and shield's rear bars.
// The optional second contact is expressed in the same source coordinates.
const handContacts={
 sword:[[0,0,.018]],axe:[[0,0,.014]],hatchet:[[0,0,.010]],
 pick:[[0,0,.06],[0,0,.36]],shovel:[[0,0,.055],[0,0,.46]],
 quarterstaff:[[.013,0,.75],[.013,0,1.14]],spellstaff:[[.013,0,.61],[.009,0,.98]],
 shepherdCrook:[[.013,0,.65],[.010,0,1.03]],wand:[[0,0,.12]],
 bow:[[0,.10,0],[0,-.101,.005]],crossbow:[[0,-.18,.036],[0,.10,.070]],
 ballista:[[0,-.18,.036],[0,.10,.070]],woodShield:[[0,.068,.21]],
 gauntlet:[[0,0,.141]],book:[[-.086,0,.056]],
 bucket:[[0,0,.473]],dirtBucket:[[0,0,.473]],wetDirtBucket:[[0,0,.473]],
 backpack:[[0,.030,.447]]
};
const backpackPanel=[0,.103,.31];
function equipmentCoordinates(kind,a,b,c,fit){
 const [s,g,axis]=grip[kind];
 if(axis==='crossbow')return fit==='hand'?[-a*s,c*s,b*s]:[a*s,c*s,(g-b)*s];
 if(axis==='book')return [a*s,c*s,-b*s];
 if(axis==='shield')return [a*s,-b*s,(c-g)*s];
 if(axis==='bow')return [b*s,-a*s,c*s];
 return [a*s,b*s,(c-g)*s];
}
export function wayfarerSupportGrip(kind){
 const contacts=handContacts[kind];
 if(!Array.isArray(contacts)||!contacts[1])return null;
 const a=equipmentCoordinates(kind,...contacts[0],'hand'),b=equipmentCoordinates(kind,...contacts[1],'hand');
 return b.map((v,i)=>v-a[i]);
}
const fitted=new Map(), normal=new Map();
function prep(id,kind=null,datum=id,fit=null){
 const key=kind?id+'/'+kind+'/'+(fit??'standard'):id===datum?id:id+'/'+datum,cache=kind?fitted:normal;
 if(cache.has(key))return cache.get(key);
 const m=wayfarerMesh(id);if(!m)return null;
 const p=m.points, out=[], [x0,y0,z0,x1,y1,z1]=(datum===id?m:wayfarerMesh(datum)??m).bounds,cx=(x1+x0)*.5,cy=(y1+y0)*.5,extent=Math.max(x1-x0,y1-y0,z1-z0)||1;
 const contact=fit==='back'&&kind==='backpack'?backpackPanel:fit==='hand'&&Object.hasOwn(handContacts,kind)?handContacts[kind][0]:null;
 const anchor=contact?equipmentCoordinates(kind,...contact,fit):null;
 for(let i=0;i<p.length;i+=3){const a=p[i],b=p[i+1],c=p[i+2];
  const local=kind?equipmentCoordinates(kind,a,b,c,fit):[(a-cx)/extent,(b-cy)/extent,(c-z0)/extent];
  out.push(anchor?local.map((v,j)=>v-anchor[j]):local);
 }
 function material(i,lit){
  const n=m.materials[i]??'';
  if(!lit&&/^(?:hand_torch|hand_lantern)$/.test(id)&&/flame|glow|fire/i.test(n))return null;
  return !lit&&/^(?:hand_torch|hand_lantern)$/.test(id)&&/ember|glass/i.test(n)?'#4a4238':m.palette[i];
 }
 const result={m,out,material};cache.set(key,result);return result;
}
function paint(mesh,q,at,lit,skipMaterial=-1){
 if(!q)return false;
 const {m,out,material}=q,p=out.map(at),f=m.faces;
 const colors=m.palette.map((_,i)=>material(i,lit));
 for(let i=0;i<f.length;i+=4){const ink=colors[f[i+3]];if(ink&&f[i+3]!==skipMaterial)mesh.tri(p[f[i]],p[f[i+1]],p[f[i+2]],ink);}
 return true;
}
export function addWayfarerEquipment(mesh,k,at,{short=false,lit=false,detail=false,opened=false,fit=null,dynamicString=false}={}){
 if(!fit&&(!mesh.wayfarer||!detail)||!Object.hasOwn(grip,k)||k==='book'&&opened)return false;
 const row=prep(ids[k],k,ids[k],fit);
 return paint(mesh,row,short&&k!=='ballista'?([x,y,z])=>at([x,y,z*.77]):at,lit,dynamicString?row?.m.materials.indexOf('Fiber'):-1);
}
// Keep the delivered artist's actual wicker-basket shape when held or airborne.
export function addWayfarerHeldBasket(mesh,at){
 return paint(mesh,prep(ids.furn_basket),([x,y,z])=>at([x*.48,y*.48,z*.48-.19]),false);
}
export function addWayfarerObject(mesh,id,x,y,h,size,yaw=0,flat=false,datum=id){
 if(!mesh.wayfarer||!id||size<=0||!Number.isFinite(x+y+h+size+yaw))return false;
 const q=prep(id,null,datum),c=Math.cos(yaw)*size,s=Math.sin(yaw)*size;
 if(!q)return false;
 const b=q.m.bounds,foot=(b[3]-b[0])*.5/Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]);
 return paint(mesh,q,flat?([u,v,z])=>[x+c*(z-.5)-s*v,y+s*(z-.5)+c*v,h+size*(u+foot)]:
  ([u,v,z])=>[x+c*u-s*v,y+s*u+c*v,h+size*z],false);
}
export function addWayfarerWorkpiece(mesh,id,datum,x,y,h,size,yaw){
 if(!mesh.wayfarer||!Number.isFinite(x+y+h+size+yaw)||size<=0)return false;
 const q=prep(id,null,datum),finished=wayfarerMesh(datum);
 if(!q||!finished)return false;
 const bounds=finished.bounds,range=[0,1,2].map(i=>bounds[i+3]-bounds[i]);
 // Put the longest axis along the bench and the thinnest axis against it.
 const [length,width,up]=[0,1,2].sort((a,b)=>range[b]-range[a]);
 const sign=(length+1)%3===width?1:-1;
 const base=Math.min(...q.out.map(v=>v[up]));
 const center=[0,0,range[2]/(2*Math.max(...range))];
 const c=Math.cos(yaw)*size,s=Math.sin(yaw)*size;
 return paint(mesh,q,v=>{
  const u=v[length]-center[length],w=(v[width]-center[width])*sign;
  return [x+c*u-s*w,y+s*u+c*w,h+(v[up]-base)*size];
 },false);
}
const long=new Set(['axe','sword','bow','hatchet','pick','shovel','quarterstaff','spellstaff','shepherdCrook','wand','handTorch','furn_handTorch']);
export function addWayfarerDrop(mesh,o,h,yaw){
 if(!mesh.wayfarer||o.reserved||o.corpse||o.iceBlock)return false;
 const row=o.modularDrop,packed=Object.keys(o.pack??{}).filter(k=>o.pack[k]>0);
 const key=row?.type==='part'?'part:'+row.value?.kind:row?.type==='rune'?'rune:'+row.key:row?.value?.kind??o.carryPack?.kind??(packed.length===1?packed[0]:null);
 return addWayfarerObject(mesh,wayfarerItemId(key),o.x,o.y,h,long.has(key)?.61:o.carryPack?.kind==='backpack'?.59:.42,yaw,long.has(key));
}
