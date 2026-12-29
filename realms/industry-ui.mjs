import {specialBuff} from './special-tree.mjs';
import {previewButton} from './object-studio.mjs';
import {activeIndustryBatch,savedIndustryRecipe,industryRecipes,industryBatchSeconds,LOCKPICK_SKILL_TEXT,lockpickCraftReady,industryOutputLabel} from './industry.mjs';

export function industryPane(s,p,b,{button,esc,display,available=p.pack??{},context={}}){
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
  if(s.time>=q.ready)return out+'<p>'+esc(recipe?industryOutputLabel(recipe,display):'Batch')+' is ready.</p>'+button('Collect batch',{act:'industry',mode:'claim',id:b.id});
  return out+'<p>'+esc(recipe?.name??'Batch')+' in progress · '+Math.ceil(q.ready-s.time)+' seconds left. You can leave and return.</p>';
 }
 out+=s.freePlay===true?'<p class="dim">No ingredients (Free Play). The station and batch time still apply.</p>':'<p class="dim">A batch uses the listed goods from your inventory or reachable loose materials. Bring raw hides and grain from farm markets; dig sand or clay from suitable ground.</p>';
 if(b.type==='farmstead'&&s.freePlay!==true)out+='<p class="dim">Reserve a grain from your previous harvest for seed.</p>';
 const smith=b.type==='smith'&&s.stationCraftingVersion===1?Object.values(s.people??{}).filter(n=>n.job===b.id&&n.flag===b.flag&&n.settled&&n.hp>0&&!n.party&&!n.unit):[];
 if(b.type==='smith'&&s.stationCraftingVersion===1)out+='<p class="dim">Use the forge yourself or leave the same materials with an assigned blacksmith.</p>';
 const free=s.freePlay===true;
 const rows=plans.map(r=>{
  const materials=free?[]:Object.entries(r.inputs).filter(([,n])=>n>0);
  const short=materials.filter(([k,n])=>(available[k]??0)<n),skilled=r.item!=='lockpick'||lockpickCraftReady(p),ready=skilled&&!short.length;
  const start=button(r.label,{act:'industry',id:b.id,mode:'start',item:r.item});
  const hire=!commission&&smith.some(n=>r.item!=='lockpick'||lockpickCraftReady(n));
  return {r,materials,short,skilled,ready,start,hire};
 }).sort((a,b)=>Number(b.ready)-Number(a.ready)||a.r.name.localeCompare(b.r.name));
 return out+craftWorkshopRows(rows,{button,esc,display,available,free,b,s,p,context});
}
function craftWorkshopRows(rows,{button,esc,display,available,free,b,s,p,context}){
 const query=String(context.workshopSearch??'').slice(0,90),only=!!context.workshopOnly;
 const searchText=r=>[r.name,r.label,...Object.keys(r.inputs).map(display)].join(' ').toLocaleLowerCase();
 const isShown=(r,ready)=>(!only||ready)&&query.toLocaleLowerCase().trim().split(/\s+/).every(term=>searchText(r).includes(term));
 const count=rows.filter(({r,ready})=>isShown(r,ready)).length;
 return '<section class="craft-workshop-filter" data-craft-workshop><div class="recipe-filters"><label>Search this workshop<input type="search" data-workshop-search maxlength="90" value="'+esc(query)+'" placeholder="Product or ingredient"></label><label class="craftable-filter"><input type="checkbox" data-workshop-only'+(only?' checked':'')+'> Ready here only</label></div><p class="dim" data-workshop-count>'+count+' / '+rows.length+' recipes</p><div class="craft-workbench-grid">'+rows.map(({r,materials,short,skilled,ready,start,hire})=>
  '<article class="craft-workbench-card"'+(isShown(r,ready)?'':' hidden')+' data-workshop-recipe="'+esc(searchText(r))+'" data-workshop-ready-now="'+String(ready)+'" data-tip-kind="recipe" data-tip-id="'+esc(r.item)+'">'+
  '<header>'+previewButton('item:'+r.item,r.name)+'<span class="recipe-status" data-state="'+(ready?'ready':'missing')+'">'+(ready?'Ready':!skilled?'Skill required':'Materials missing')+'</span></header>'+
  '<div class="craft-workbench-meta"><b>Makes ×'+r.count+(r.byproducts?' + '+esc(Object.entries(r.byproducts).map(([k,n])=>n+' '+display(k)).join(', ')):'')+'</b><small>'+Number(industryBatchSeconds(r,b,specialBuff(p,'joinery'))).toFixed(1)+' s</small></div>'+
  (free?'<p class="dim">No ingredients (Free Play)</p>':'<ul class="recipe-requirements">'+materials.map(([k,n])=>'<li '+((available[k]??0)<n?'data-material-short':'')+'><span>'+esc(n+' '+display(k))+'</span><small>'+esc((available[k]??0)+' in reach'+((available[k]??0)<n?' · '+(n-(available[k]??0))+' missing':' ✓'))+'</small></li>').join('')+'</ul>')+
  (r.item==='lockpick'?'<small>'+esc(LOCKPICK_SKILL_TEXT)+'</small>':'')+
  '<div class="recipe-actionbar">'+(ready?start:start.replace('<button ','<button disabled '))+
  (hire?(short.length?button('Commission '+r.name,{act:'industry',id:b.id,mode:'commission',item:r.item}).replace('<button ','<button disabled '):button('Commission '+r.name,{act:'industry',id:b.id,mode:'commission',item:r.item})):'')+'</div></article>').join('')+'</div></section>';
}
