import {specialBuff} from './special-tree.mjs';
import {previewButton} from './object-studio.mjs';
import {activeIndustryBatch,savedIndustryRecipe,industryRecipes,industryBatchSeconds,LOCKPICK_SKILL_TEXT,lockpickCraftReady} from './industry.mjs';

export function industryPane(s,p,b,{button,esc,display,available=p.pack??{}}){
 const q=activeIndustryBatch(p),plans=industryRecipes(b.type,s),commission=s.stationCraftingVersion===1?p.fabricationOrder:null;
 if(!plans.length)return '';
 let out='<h3>Workshop batches</h3>';
 if(p.inside!==b.id||Math.round(p.houseHeight??0)!==0)return out+'<p>Walk inside on the ground floor to work here.</p>';
 if(b.type==='smith'&&commission){
  const c=commission,here=c.forge===b.id;
  out+='<div class="row"><span><strong>'+esc(c.count+' × '+display(c.item))+'</strong><small>'+
   esc(!(s.buildings[c.forge]?.hp>0)?'The commissioning forge is lost.':!here?'Collect at the forge where you ordered it.':c.done?'Commission ready to collect':'The blacksmith is working through the queue.')+
   '</small></span>'+(!(s.buildings[c.forge]?.hp>0)?button('Recover commission',{act:'industry',mode:'recoverCommission'}):
    here&&c.done?button('Collect finished order',{act:'industry',id:b.id,mode:'collectCommission'}):'')+'</div>';
 }
 if(q){
  const recipe=savedIndustryRecipe(q,s);
  if(!(s.buildings[q.station]?.hp>0))return out+'<p>Your previous workshop is ruined.</p>'+button(q.freePlay===true?'Close work order':'Recover ingredients',{act:'industry',mode:'recover'});
  if(q.station!==b.id)return out+'<p>Collect your earlier batch at the '+esc(display(s.buildings[q.station].type).toLowerCase())+' before starting a new one.</p>';
  if(s.time>=q.ready)return out+'<p>'+esc(recipe?.name??'Batch')+' is ready.</p>'+button('Collect batch',{act:'industry',mode:'claim',id:b.id});
  return out+'<p>'+esc(recipe?.name??'Batch')+' in progress · '+Math.ceil(q.ready-s.time)+' seconds left. You can leave and return.</p>';
 }
 out+=s.freePlay===true?'<p class="dim">No ingredients (Free Play). The station and batch time still apply.</p>':'<p class="dim">A batch uses the listed goods from your inventory or reachable loose materials. Bring raw hides and grain from farm markets; dig sand or clay from suitable ground.</p>';
 if(b.type==='farmstead'&&s.freePlay!==true)out+='<p class="dim">Reserve a grain from your previous harvest for seed.</p>';
 const smith=b.type==='smith'&&s.stationCraftingVersion===1?Object.values(s.people??{}).filter(n=>n.job===b.id&&n.flag===b.flag&&n.settled&&n.hp>0&&!n.party&&!n.unit):[];
 if(b.type==='smith'&&s.stationCraftingVersion===1)out+='<p class="dim">Use the forge yourself or leave the same materials with an assigned blacksmith.</p>';
 return out+'<div class="loot-grid">'+plans.map(r=>'<article class="loot-card" data-tip-kind="recipe" data-tip-id="'+esc(r.item)+'">'+previewButton('item:'+r.item,r.name)+'<small>Batch: '+esc(r.count+' × '+r.name)+'</small><small>'+
  esc((s.freePlay===true?'No ingredients (Free Play)':Object.entries(r.inputs).map(([k,n])=>n+' '+display(k)+' ('+(available[k]??0)+' available)').join(' · '))+' · '+Number(industryBatchSeconds(r,b,specialBuff(p,'joinery')).toFixed(1))+' s')+'</small>'+
  (r.item==='lockpick'?'<small>'+esc(LOCKPICK_SKILL_TEXT)+'</small>':'')+
  (r.item!=='lockpick'||lockpickCraftReady(p)?button(r.label,{act:'industry',id:b.id,mode:'start',item:r.item}):'')+
  (!commission&&smith.some(n=>r.item!=='lockpick'||lockpickCraftReady(n))?' '+button('Commission '+r.name,{act:'industry',id:b.id,mode:'commission',item:r.item}):'')+'</article>').join('')+'</div>';
}
