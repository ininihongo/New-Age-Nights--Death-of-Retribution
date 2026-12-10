import {STATS} from './rules.mjs';
import * as progression from './special-tree.mjs';

const {BANDAGE_INSTANT_PERK,bandagesInstant,SPECIAL_MAX,specialBranch,specialRank,ownsSpecial,
 naturalTalents,specialDescription}=progression;
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const glyphs={
 strength:'M3 21l5-5m-2-4l6 6m-4-4L19 3h3v3L11 17',
 perception:'M2 12c4-6 8-7 10-7s6 1 10 7c-4 6-8 7-10 7S6 18 2 12zm13 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
 endurance:'M12 21C9 18 3 14 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 5-6 9-9 12zm-7-9h4l2-3 2 6 2-3h4',
 charisma:'M4 19V6l8-3 8 3v13l-8 3-8-3zm4-7h8m-4-4v8',
 intelligence:'M3 5h5l4 3 4-3h5v13h-5l-4 3-4-3H3zm9 3v13',
 agility:'M3 19l5-7 4 2 3-8 6-1m-4-3l4 3-3 4M3 15l3-4m10 9h5',
 luck:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
 signature:'M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3zm-7 1 2 3m12-3-2 3M5 21l2-3m12 3-2-3',
 joined:'M4 4v4a4 4 0 0 0 4 4h3m9-8v4a4 4 0 0 1-4 4h-3m-1-2v10m-3-3 3 3 3-3',
 path:'M5 18v-5a4 4 0 0 1 4-4h9m-4-4 4 4-4 4',
};
const art=id=>'<svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(glyphs[id]??glyphs.path)+'"/></svg>';
const pad=12;
const outlines={
 strength:{pitch:87,h:92,tilt:[0,0,5,-5,0],root:0,wave:[0,-8,7,-4,10]},
 perception:{pitch:94,h:85,tilt:[-19,7,19,32,11],root:-37,wave:[-10,0,10,19,25]},
 endurance:{pitch:82,h:108,tilt:[0,-4,-12,-6,4],root:0,wave:[-1,5,-7,10,-9]},
 charisma:{pitch:92,h:97,tilt:[15,22,10,-19,-28],root:29,wave:[11,1,-9,1,11]},
 intelligence:{pitch:89,h:95,tilt:[0,15,-23,12,1],root:9,wave:[-12,10,-13,11,-12]},
 agility:{pitch:87,h:88,tilt:[-20,22,-19,28,-14],root:-22,wave:[4,17,-5,10,-13]},
 luck:{pitch:91,h:99,tilt:[22,-18,19,-15,2],root:29,wave:[13,-12,4,-3,17]},
};
const split=rows=>Object.entries(rows).map(([tier,nodes])=>[+tier,nodes]).sort(([a],[b])=>a-b);
const tiersOf=nodes=>{const groups=Object.create(null);for(const n of nodes)(groups[n.tier]??=[]).push(n);return split(groups);};
const noPickStatus=(p,n,counts,bank)=>{
 const owned=ownsSpecial(p,n.id),previous=n.tier===0||counts[n.tier-1]>0;
 return {owned,missing:[],available:!owned&&previous&&bank>0,legacyGated:!previous};
};
const stateFor=(p,n,counts,bank)=>progression.specialNodeState?.(p,n)??noPickStatus(p,n,counts,bank);
const titleState=(state,bank)=>{
 if(state.owned)return 'Learned';
 if(state.missing?.length||state.legacyGated)return 'Prerequisites needed';
 if(!bank)return 'Needs a sub-point';
 return state.available?'Ready to learn':'Locked';
};

export function renderNaturalTalentSummary(p){
 const traits=naturalTalents(p),rows=Object.entries(STATS).filter(([k])=>traits[k]);
 if(!rows.length)return '';
 return '<p class="natural-talent-summary"><strong>Natural talents:</strong> '+rows.map(([k,[label]])=>
  '<span class="talent-affinity '+(traits[k]>0?'positive':'negative')+'">'+label+' '+(traits[k]>0?'+':'')+traits[k]+'%</span>').join(' · ')+'</p>';
}

// Spread siblings around their incoming branches, then keep enough distance
// for each circle's label. The minor vertical staggering is deterministic.
export function specialGraphLayout(nodes,stat='strength'){
 const shape=Object.hasOwn(outlines,stat)?outlines[stat]:outlines.strength,{pitch,h:rankHeight}=shape;
 const rows=tiersOf(nodes),width=Math.max(283,...rows.map(([,row])=>row.length*pitch+pad*2+38));
 const pins=new Map(),root={x:width/2+shape.root,y:34};
 for(const [tier,inRow] of rows){
  const row=inRow.map((n,i)=>{
   const upstream=(n.requires??[]).map(id=>pins.get(id)).filter(Boolean);
   const center=upstream.length?upstream.reduce((v,k)=>v+k.x,0)/upstream.length:root.x;
   return {n,i,center:center+shape.tilt[tier%shape.tilt.length]};
  }).sort((a,b)=>a.center-b.center||(a.n.lane??a.i)-(b.n.lane??b.i)||a.i-b.i);
  const min=pad+pitch/2,max=width-min;
  const points=row.map(({center})=>center);
  for(let i=0;i<points.length;i++)points[i]=Math.max(min,i?points[i-1]+pitch:min,points[i]);
  for(let i=points.length-1;i>=0;i--)points[i]=Math.min(points[i],i<points.length-1?points[i+1]-pitch:max);
  // Recenter rows without committed incoming lanes; branch rows retain their
  // asymmetry and shift less wherever the prerequisites cluster to one side.
  const grouped=(points[0]+points.at(-1))/2,centered=grouped-row.reduce((a,b)=>a+b.center,0)/row.length;
  const shift=Math.max(min-points[0],Math.min(max-points.at(-1),-centered));
  row.forEach(({n,i},j)=>{
   const y=122+tier*rankHeight+shape.wave[(tier+j)%shape.wave.length];
   pins.set(n.id,{n,x:points[j]+shift,y});
  });
 }
 return {pins,root,width,height:(rows.at(-1)?.[0]??0)*rankHeight+195};
}

export function specialGraphView(p,stat,scope={}){
 const {nodes,counts,bank,visibleTier}=specialBranch(p,stat);
 const highest=counts.reduce((last,n,i)=>n?i:last,-1);
 const visible=nodes.filter(n=>n.tier<=(visibleTier??highest+2));
 const allVisible=new Map(visible.map(n=>[n.id,n]));
 const schools=visible.filter(n=>n.focus&&!(n.requires??[]).some(id=>allVisible.get(id)?.focus===n.focus))
  .map(n=>n.focus).filter((name,i,all)=>all.indexOf(name)===i);
 const recent=visible.filter(n=>n.focus&&ownsSpecial(p,n.id)).at(-1);
 const school=schools.includes(scope.school)?scope.school:scope.school===''?'':recent?.focus??'';
 const methods=school?visible.filter(n=>n.focus===school&&n.route===n.id):[];
 const ownMethod=(recent?.focus===school?recent.route:null);
 const route=scope.route===''?'':(methods.find(n=>n.id===scope.route)?.id??ownMethod??(visibleTier>=7?methods[0]?.id:null)??'');
 const member=n=>n.reinforced||!n.focus||(
  (!school||school===n.focus)&&(!route||!n.route||route===n.route)&&
  (school?(route||n.tier<=6):n.tier<=5));
 const shown=visible.filter(member);
 const context=new Set();
 for(const n of shown)for(const id of n.requires??[])if(allVisible.has(id)&&!member(allVisible.get(id)))context.add(id);
 const display=[...shown,...[...context].map(id=>allVisible.get(id))];
 const states=new Map(display.map(n=>[n.id,stateFor(p,n,counts,bank)]));
 return {bank,schools,school,methods,route,allVisible,display,states,context,more:visible.length>display.length};
}

const option=(value,label,current)=>'<option value="'+escape(value)+'"'+(current===value?' selected':'')+'>'+escape(label)+'</option>';
const externalParents=(node,stat)=>(node.requires??[]).map(id=>progression.specialNode(id)).filter(n=>n&&n.stat!==stat);
const isReinforced=(node,stat)=>!!node.reinforced||externalParents(node,stat).length>0;
const labelFor=(node,state,bank)=>node.name+' · Tier '+(node.tier+1)+' · '+titleState(state,bank)+(isReinforced(node,node.stat)?' · Reinforced':'');
const badgeFor=(state,bank)=>state.owned?'✓':state.available?'+':!state.missing?.length&&!state.legacyGated&&!bank?'–':'·';

function detailMarkup(p,stat,node,state,view){
 const note=specialDescription(p,node)+(node.cooldown?' Cooldown: '+node.cooldown+' s.':'');
 const instant=state.owned&&node.id===BANDAGE_INSTANT_PERK?'<label class="special-treatment-toggle"><input type="checkbox" data-treatment-toggle="'+escape(node.id)+'" '+(bandagesInstant(p)?'checked':'')+'> Instant treatment enabled</label>':'';
 const missing=new Set(state.missing??[]),ids=node.requires??[];
 const requirements=ids.map(id=>{
  const required=progression.specialNode(id),known=required?.stat===stat?view.allVisible.has(id):required&&progression.specialNodeState?.(p,required)?.visible;
  const label=known?required.name:'Undiscovered upgrade';
  const cross=required&&required.stat!==stat,track=cross?STATS[required.stat]?.[0]+' · ':'';
  const pretty=escape(track+label)+(missing.has(id)?'':' ✓');
  return cross&&known?'<button class="special-prerequisite-link" type="button" data-act="specialFollow" data-stat="'+escape(required.stat)+
   '" data-kind="'+escape(required.focus)+'" data-route="'+escape(required.route)+'" data-id="'+escape(id)+'">'+pretty+'</button>':'<span>'+pretty+'</span>';
 });
 const need=(ids.length||state.legacyGated)?'<div class="special-prerequisites"><strong>Requires:</strong> '+
  (state.legacyGated?'an upgrade in the previous tier':requirements.join('<span class="special-prerequisite-and"> + </span>'))+
  (ids.length>1?' <small>(all listed)</small>':'')+'</div>':'';
 const skills='<button type="button" data-skill-open>View Skills</button>';
 const rewards=state.owned?node.cooldown?'<div class="special-card-actions"><button type="button" data-act="specialMove" data-id="'+escape(node.id)+'">Use now</button>'+skills+'</div>':
  '<strong class="special-owned">Learned</strong>'+(node.reinforced?skills:''):
  '<button type="button" class="special-learn" data-act="specialLearn" data-id="'+escape(node.id)+'"'+(state.available&&view.bank>0?'':' disabled')+'>Learn · 1 sub-point</button>';
 return '<section id="special-perk-detail" class="special-graph-inspector" aria-labelledby="special-perk-name">'+
  '<div class="special-inspector-icon">'+art(node.cooldown?'signature':(node.requires?.length>1?'joined':stat))+'</div>'+
  '<div class="special-inspector-copy"><small>Tier '+(node.tier+1)+' · '+(isReinforced(node,stat)?'Reinforced skill · ':'')+titleState(state,view.bank)+(view.context.has(node.id)?' · connected branch':'')+'</small>'+
  '<h3 id="special-perk-name">'+escape(node.name)+'</h3><p>'+escape(note)+'</p>'+need+'<div class="special-inspector-actions">'+rewards+instant+
  (node.focus&&node.focus!==view.school?'<button type="button" data-act="specialBranchView" data-kind="'+escape(node.focus)+'">Explore this school</button>':'')+'</div></div>'+
  '<button type="button" class="special-inspector-close" data-act="specialClose" data-id="'+escape(node.id)+'" aria-label="Close upgrade details">×</button></section>';
}

function branchControls(view){
 if(!view.schools.length)return '';
 return '<div class="special-graph-tools"><label>School <select data-special-choice="school">'+option('','Overview',view.school)+
  view.schools.map(n=>option(n,n,view.school)).join('')+'</select></label>'+
  (view.methods.length&&view.school?'<label>Branch <select data-special-choice="route">'+
   option('','All branches',view.route)+view.methods.map(n=>option(n.id,n.name,view.route)).join('')+'</select></label>':'')+
  (view.more?'<small>Pick a school or branch to see its deeper paths.</small>':'')+'</div>';
}

function graphMarkup(stat,name,rank,view,selected){
 const {pins,width,height,root}=specialGraphLayout(view.display,stat),parts=[];
 for(const {n,x,y} of pins.values()){
  const targets=(n.requires??[]).map(id=>pins.get(id)).filter(Boolean);
  const parents=targets.length?targets:n.tier===0?[root]:[];
  if(externalParents(n,stat).length){
   parts.push('<path class="special-edge cross-branch" d="M'+(x-32)+' '+(y-30)+' L'+x+' '+y+'"/>');
  }
  for(const start of parents){
   const inherited=!start.n||view.states.get(start.n.id)?.owned;
   const state=view.states.get(n.id),tone=state.owned&&inherited?'earned':inherited?'frontier':'planned';
   parts.push('<path class="special-edge '+tone+'" d="M'+start.x+' '+start.y+' L'+x+' '+y+'"/>');
  }
 }
 const circles=[...pins.values()].map(({n,x,y})=>{
  const state=view.states.get(n.id),active=n.id===selected,label=labelFor(n,state,view.bank);
  const tone=state.owned?'earned':state.available?'ready':state.missing?.length||state.legacyGated?'locked':'preview';
  return '<button type="button" class="special-graph-node '+tone+(isReinforced(n,stat)?' reinforced':'')+(view.context.has(n.id)?' connector':'')+
   '" style="--node-x:'+x.toFixed(1)+'px;--node-y:'+y+'px" data-act="specialInspect" data-id="'+escape(n.id)+
   '" aria-expanded="'+active+'"'+(active?' aria-controls="special-perk-detail"':'')+' aria-label="'+escape(label)+'">'+
   '<span class="special-orb">'+art(n.cooldown?'signature':(n.requires?.length>1?'joined':n.tier===0?stat:'path'))+
   '<small class="special-node-mark" aria-hidden="true">'+badgeFor(state,view.bank)+'</small>'+
   (isReinforced(n,stat)?'<small class="special-cross-mark" aria-hidden="true">↗</small>':'')+'</span>'+
   '<span class="special-node-label" aria-hidden="true">'+escape(n.name)+'</span></button>';
 }).join('');
 return '<div class="special-graph-viewport" data-panel-scroll="special-branch-'+stat+'" data-special-board="'+escape([stat,view.school,view.route].join(':'))+
  '" tabindex="0" role="region" aria-label="'+escape(name)+' upgrade tree. Scroll to follow more branches.">'+
  '<div class="special-graph-canvas" style="width:'+width+'px;height:'+height+'px"><svg class="special-graph-edges" width="'+width+'" height="'+height+'" aria-hidden="true">'+
  parts.join('')+'</svg><div aria-hidden="true" class="special-graph-root" style="--node-x:'+root.x+'px;--node-y:'+root.y+'px">'+art(stat)+
  '<small>Rank '+rank+'</small></div>'+circles+'</div></div>';
}

export function renderSpecialTree(p,selected='strength',scope={}){
 const stat=Object.hasOwn(STATS,selected)?selected:'strength';
 const [name,classic]=STATS[stat],rank=specialRank(p,stat),view=specialGraphView(p,stat,scope);
 const {bank}=view,affinities=naturalTalents(p),percent=id=>(affinities[id]>0?'+':'')+(affinities[id]??0)+'%';
 const picked=view.display.find(n=>n.id===scope.selectedNode),points=p.points??0;
 const tabs=Object.entries(STATS).map(([id,[label]])=>'<button type="button" data-act="specialTab" data-stat="'+id+
  '" aria-label="'+label+(affinities[id]?' talent '+percent(id):'')+'" aria-pressed="'+(stat===id)+'"><b>'+label[0]+'</b><span>'+specialRank(p,id)+'</span>'+
  (affinities[id]?'<small class="talent-affinity '+(affinities[id]>0?'positive':'negative')+'">'+percent(id)+'</small>':'')+'</button>').join('');
 return '<section class="special-tree" data-special-stat="'+stat+'" aria-label="SPECIAL mastery"><div class="special-tabs" role="group" aria-label="SPECIAL attributes">'+tabs+
  '</div><div class="special-heading"><div><h2>'+name+' <small>'+rank+' / '+SPECIAL_MAX+'</small></h2><p><strong>'+bank+' sub-point'+(bank===1?'':'s')+
  '</strong> · '+points+' SPECIAL point'+(points===1?'':'s')+(affinities[stat]?' · Natural talent: '+percent(stat):'')+
  '</p></div><button type="button" data-act="stat" data-stat="'+stat+'"'+(!points||rank>=SPECIAL_MAX?' disabled':'')+'>Raise '+name+'</button></div>'+
  '<p class="special-hint">Earn one sub-point every 5 ranks in this stat. A learned tier reveals two tiers ahead. '+classic+(rank>=4?' unlocked.':' unlocks at rank 4.')+'</p>'+
  branchControls(view)+graphMarkup(stat,name,rank,view,picked?.id)+
  (picked?detailMarkup(p,stat,picked,view.states.get(picked.id),view):
   '<p class="special-graph-legend"><span class="special-legend-earned">✓ Learned</span><span class="special-legend-ready">+ Ready</span><span>· Locked or needs a sub-point</span></p>')+
  '</section>';
}
