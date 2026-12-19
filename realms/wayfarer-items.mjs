import {wayfarerMesh} from './wayfarer-static.mjs';
const ids=Object.freeze({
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
const fitted=new Map(), normal=new Map();
function prep(id,kind=null){
 const key=kind?id+'/'+kind:id,cache=kind?fitted:normal;
 if(cache.has(key))return cache.get(key);
 const m=wayfarerMesh(id);if(!m)return null;
 const p=m.points, out=[], [x0,y0,z0,x1,y1,z1]=m.bounds,cx=(x1+x0)*.5,cy=(y1+y0)*.5,extent=Math.max(x1-x0,y1-y0,z1-z0)||1;
 const [s,g,axis]=grip[kind]??[1,0];
 for(let i=0;i<p.length;i+=3){const a=p[i],b=p[i+1],c=p[i+2];
  out.push(!kind?[(a-cx)/extent,(b-cy)/extent,(c-z0)/extent]:axis==='crossbow'?[a*s,c*s,(g-b)*s]:axis==='book'?[a*s,c*s,-b*s]:axis==='shield'?[a*s,-b*s,(c-g)*s]:axis==='bow'?[b*s,-a*s,c*s]:[a*s,b*s,(c-g)*s]);
 }
 function material(i,lit){
  const n=m.materials[i]??'';
  if(!lit&&/^(?:hand_torch|hand_lantern)$/.test(id)&&/flame|glow|fire/i.test(n))return null;
  return !lit&&/^(?:hand_torch|hand_lantern)$/.test(id)&&/ember|glass/i.test(n)?'#4a4238':m.palette[i];
 }
 const result={m,out,material};cache.set(key,result);return result;
}
function paint(mesh,q,at,lit){
 if(!q)return false;
 const {m,out,material}=q,p=out.map(at),f=m.faces;
 const colors=m.palette.map((_,i)=>material(i,lit));
 for(let i=0;i<f.length;i+=4){const ink=colors[f[i+3]];if(ink)mesh.tri(p[f[i]],p[f[i+1]],p[f[i+2]],ink);}
 return true;
}
export function addWayfarerEquipment(mesh,k,at,{short=false,lit=false,detail=false,opened=false}={}){
 if(!mesh.wayfarer||!detail||!Object.hasOwn(grip,k)||k==='book'&&opened)return false;
 const row=prep(ids[k],k);
 return paint(mesh,row,short?([x,y,z])=>at([x,y,z*.77]):at,lit);
}
export function addWayfarerObject(mesh,id,x,y,h,size,yaw=0,flat=false){
 if(!mesh.wayfarer||!id||size<=0||!Number.isFinite(x+y+h+size+yaw))return false;
 const q=prep(id),c=Math.cos(yaw)*size,s=Math.sin(yaw)*size;
 if(!q)return false;
 const b=q.m.bounds,foot=(b[3]-b[0])*.5/Math.max(b[3]-b[0],b[4]-b[1],b[5]-b[2]);
 return paint(mesh,q,flat?([u,v,z])=>[x+c*(z-.5)-s*v,y+s*(z-.5)+c*v,h+size*(u+foot)]:
  ([u,v,z])=>[x+c*u-s*v,y+s*u+c*v,h+size*z],false);
}
const long=new Set(['axe','sword','bow','hatchet','pick','shovel','quarterstaff','spellstaff','shepherdCrook','wand','handTorch','furn_handTorch']);
export function addWayfarerDrop(mesh,o,h,yaw){
 if(!mesh.wayfarer||o.reserved||o.corpse||o.iceBlock)return false;
 const row=o.modularDrop,packed=Object.keys(o.pack??{}).filter(k=>o.pack[k]>0);
 const key=row?.type==='part'?'part:'+row.value?.kind:row?.type==='rune'?'rune:'+row.key:row?.value?.kind??o.carryPack?.kind??(packed.length===1?packed[0]:null);
 return addWayfarerObject(mesh,wayfarerItemId(key),o.x,o.y,h,long.has(key)?.61:o.carryPack?.kind==='backpack'?.59:.42,yaw,long.has(key));
}
