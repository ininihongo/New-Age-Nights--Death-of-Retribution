// A score-like plan editor. Drafts live in this dialog only; the realm
// validates permissions, roster, gate, and revision again on confirmation.
const FORMATIONS={line:'Line',column:'Column',circle:'Circle',box:'Box',wedge:'Wedge'};
const TACTICS={raze:'Raze',plunder:'Plunder',spread:'Spread out',stand:'Stand ground',captain:'Follow captain’s orders'};
const SPREADS={tight:'Tight',close:'Close',normal:'Normal',wide:'Wide',far:'Far'};
const MANEUVERS={march:'March',charge:'Charge',hold:'Hold',fallback:'Fall back',retreat:'Retreat'};
const CHOICES=[
 ['formation','Formation',FORMATIONS],
 ['tactic','Battle order',TACTICS],
 ['spread','Regiment spread',SPREADS]
];
const GATES=['north','south','east','west'];
const LIMIT=10,COMMAND_LIMIT=24;
const rowLimit=view=>Number.isSafeInteger(view?.maxRows)&&view.maxRows>0?Math.min(32,view.maxRows):LIMIT;
const DEFAULTS={formation:'line',tactic:'captain',spread:'normal',maneuver:'hold'};
const LABELS={melee:'Melee',ranged:'Ranged',magic:'Magic',trapper:'Trappers',ram:'Battering ram',catapult:'Catapult',trebuchet:'Trebuchet',warRam:'Battering ram',warCatapult:'Catapult',warTrebuchet:'Trebuchet'};
const PHASES={draft:'Draft',assembling:'Assembling',mustered:'Mustered',preparing:'Preparing for battle',battle:'Battle underway',falling:'Returning to camp',resting:'At ease',disbanding:'Breaking the war party',broken:'War party broken'};
const DETAILS={
 line:'A single rank facing the enemy.',column:'A narrow arrangement for marching.',circle:'A ring facing outward.',box:'A compact block of ranks and files.',wedge:'A pointed front with wings behind it.',
 raze:'Attack hostile structures and units along the path.',plunder:'Take enemy supplies from storage while engaging defenders.',spread:'Divide into pairs that seek nearby enemies.',stand:'Patrol in pairs around the ruler.',captain:'Let the captain react to nearby threats.',
 tight:'Minimum distance between units.',close:'Keep neighboring soldiers close.',normal:'Standard intervals.',wide:'Open the gaps between units.',far:'Maximum separation between units.',
 march:'Advance slowly in formation, guarding until struck.',charge:'Sprint forward, engage on contact, and reform during the fight.',hold:'Keep the assigned formation and block.',fallback:'Back away without turning, blocking and attacking in range.',retreat:'Break formation and run away from the enemy.'
};
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const finite=v=>typeof v==='number'&&Number.isFinite(v);
const upper=s=>s[0].toUpperCase()+s.slice(1);
const safe=(key,values,fallback)=>Object.hasOwn(values,key)?key:fallback;
const orderOf=v=>({
 id:v.id,formation:safe(v.formation,FORMATIONS,DEFAULTS.formation),
 tactic:safe(v.tactic,TACTICS,DEFAULTS.tactic),
 spread:safe(v.spread,SPREADS,DEFAULTS.spread),
 maneuver:safe(v.maneuver,MANEUVERS,DEFAULTS.maneuver)
});
const copyRows=rows=>Array.isArray(rows)?rows.slice(0,32).map(row=>({orders:Array.isArray(row.orders)?
 row.orders.filter(o=>typeof o?.id==='string').map(o=>({...orderOf(o),...(typeof o.name==='string'?{name:o.name}:{}),...(typeof o.kind==='string'?{kind:o.kind}:{})})):[]})):[];
const gateKeys=c=>Array.isArray(c?.gates)?GATES.filter(g=>c.gates.includes(g)||c.gates.some(x=>x?.dir===g)):
 GATES.filter(g=>c?.gates?.[g]&&c.gates[g].hp!==0&&c.gates[g].built!==false);
const locked=view=>Boolean(view?.readOnly??view?.readonly);
const broken=view=>Boolean(view?.plan?.broken||view?.plan?.phase==='broken'||view?.disbanded||view?.broken);
const roster=view=>{
 const groups=new Map();
 for(const [items,equipment] of [[view?.captains,false],[view?.equipment??view?.camp?.siege,true]])
  for(const g of items??[])if(typeof g?.id==='string')groups.set(g.id,{...g,equipment});
 return groups;
};
const statLine=(g,equipment=false)=>{
 const line=LABELS[g?.type]??LABELS[g?.kind]??(equipment?'Siege engine':g?.kind??'Regiment');
 const n=Array.isArray(g?.members)?g.members.length:finite(g?.members)?g.members:finite(g?.size)?g.size:finite(g?.count)?g.count:null;
 const hp=finite(g?.health)?g.health:finite(g?.hp)?g.hp:null;
 const defense=finite(g?.defense)?g.defense:null;
 const crew=Array.isArray(g?.crew)?g.crew.length:g?.crew??n;
 return [line,!equipment&&n!==null?n+(n===1?' soldier':' soldiers'):null,hp!==null?'Health '+Math.round(hp):null,defense!==null?'Defense '+defense:null,
  equipment&&finite(crew)?crew+' crew'+((g.requiredCrew??g.needCrew)?' / '+(g.requiredCrew??g.needCrew)+' needed':''):null,
  equipment&&finite(g?.labor)&&finite(g.progress)?Math.round(100*g.progress/Math.max(1,g.labor))+'% assembled':null].filter(Boolean).join(' · ');
};
const defaultName=(g,id)=>g?.name??LABELS[g?.kind]??id;
const btn=(label,action,{value='',x='',y='',pressed,disabled=false,title='',className='',ariaLabel=''}={})=>
 '<button type="button" class="war-btn '+h(className)+'" data-war-ui="'+h(action)+'" data-war-value="'+h(value)+'" data-war-x="'+h(x)+'" data-war-y="'+h(y)+'"'+
 (typeof pressed==='boolean'?' aria-pressed="'+pressed+'"':'')+(disabled?' disabled':'')+(title?' title="'+h(title)+'"':'')+
 (ariaLabel?' aria-label="'+h(ariaLabel)+'"':'')+'>'+h(label)+'</button>';

const MAP_COLORS={friendly:'#84cc79',hostile:'#f3a04d',friendlySettlement:'#77acff',hostileSettlement:'#ff6c72',neutral:'#cec2a6'};
const terrainColors={water:'#254655',shallow:'#416c78',grass:'#526447',wood:'#394d36',forest:'#364833',rock:'#79716a',mountain:'#7f766b',dirt:'#776a50',sand:'#9a8761',snow:'#c7c1ad',road:'#b89962'};
function mapOf(camp,provided){
 const m=camp?.map??provided;if(!m)return '';
 const center=m.center??camp??{},x=center.x,y=center.y,r=m.radius??camp?.radius;
 if(![x,y,r].every(finite)||r<=0)return '';
 const toScreen=(a,b)=>[(a-x+r)*240/(2*r),(b-y+r)*240/(2*r)];
 const visible=(a,b)=>finite(a)&&finite(b)&&Math.abs(a-x)<=r&&Math.abs(b-y)<=r;
 const clamp=n=>Math.min(243,Math.max(-3,n)).toFixed(2);
 const terrain=(m.tiles??[]).slice(0,1400).filter(t=>visible(t?.x,t?.y)).map(t=>{
  const [a,b]=toScreen(t.x,t.y),size=Math.min(240,Math.max(1,(finite(t.size)?t.size:1)*120/r));
  const color=(Object.hasOwn(terrainColors,t.kind)?terrainColors[t.kind]:null)??(/^#[0-9a-f]{6}$/i.test(t.color??'')?t.color:terrainColors.grass);
  return '<rect x="'+clamp(a-size/2)+'" y="'+clamp(b-size/2)+'" width="'+size.toFixed(2)+'" height="'+size.toFixed(2)+'" fill="'+color+'"/>';
 }).join('');
 const pins=(m.marks??m.contacts??[]).slice(0,100).filter(t=>visible(t?.x,t?.y)).map(t=>{
  const [a,b]=toScreen(t.x,t.y),color=Object.hasOwn(MAP_COLORS,t.kind)?MAP_COLORS[t.kind]:MAP_COLORS.neutral;
  return '<g transform="translate('+clamp(a)+' '+clamp(b)+')"><title>'+h(t.name??t.kind??'Last known position')+'</title>'+
   '<path d="M0 5V-8L8 -4L0 0" stroke="'+color+'" fill="'+color+'"/></g>';
 }).join('');
 const gates=GATES.map(k=>{
  const g=camp?.gates?.[k];if(!g||!visible(g.x,g.y))return '';
  const [a,b]=toScreen(g.x,g.y);
  return '<text x="'+clamp(a)+'" y="'+clamp(b)+'" text-anchor="middle" fill="#f4d38f" font-size="8">'+k[0].toUpperCase()+'</text>';
 }).join('');
 return '<figure class="war-map" aria-label="Map of the siege camp and known contacts"><svg viewBox="0 0 240 240" role="img" aria-label="Siege camp, gates, and last known positions">'+
  '<rect width="240" height="240" fill="#303a32"/>'+terrain+
  '<path d="M120 0v240M0 120h240" stroke="#b39d6a50" stroke-width="1"/>'+
  '<circle cx="120" cy="120" r="5" fill="#e8c47e" stroke="#2b2520"><title>Siege camp</title></circle>'+pins+gates+
  '<text x="120" y="12" text-anchor="middle" fill="#f4d38f" font-size="8">N</text></svg>'+
  '<figcaption><span style="--pin:#84cc79">Friendly</span><span style="--pin:#f3a04d">Hostile</span><span style="--pin:#77acff">Allied settlement</span><span style="--pin:#ff6c72">Hostile settlement</span></figcaption></figure>';
}

function orderCard(o,groups,row,editable){
 const g=groups.get(o.id)??{name:o.name,kind:o.kind};
 const headings='<div class="war-card-grid"><b>Formation</b><b>Battle order</b><b>Spread</b>'+
  '<span>'+h(FORMATIONS[o.formation])+'</span><span>'+h(TACTICS[o.tactic])+'</span><span>'+h(SPREADS[o.spread])+'</span></div>';
 return '<article class="war-order-card"><header><strong>'+h(defaultName(g,o.id))+'</strong>'+
  (editable?btn('×','order-drop',{x:row,value:o.id,ariaLabel:'Remove '+defaultName(g,o.id)+' from battle row '+(row+1)}):'')+
  '</header><small>'+h(statLine(g,g.equipment))+'</small>'+headings+
  '<p class="war-movement"><b>Maneuver:</b> '+h(MANEUVERS[o.maneuver])+'</p></article>';
}
function readOnlyPlan(state,groups){
 return '<p class="war-instructions">'+(state.gate?'Muster at the '+h(state.gate)+' gate. ':'')+
  (state.view.plan?.advisorName?'War advisor: '+h(state.view.plan.advisorName)+'. ':'')+
 (state.view.plan?.watchNames?campStaff.map(([key,label])=>h(label)+': '+h(state.view.plan.watchNames[key]??'Unassigned')+'. ').join(''):'')+
 'This copy is read-only.</p>'+rowsMarkup(state,groups,false);
}
function rowsMarkup(state,groups,edit=true){
 return '<section class="war-sheet" aria-label="Battle rows"'+(broken(state.view)?' data-break="true"':'')+'>'+
  state.rows.map((row,i)=>{
   const selected=state.row===i, phase=state.view?.plan?.phase;
   return '<div class="war-row'+(selected?' is-current':'')+'">'+
    (edit?btn(selected?'●':'○','row-select',{x:i,pressed:selected,ariaLabel:'Select battle row '+(i+1),className:'war-radio'}):'<span class="war-ordinal">'+(i+1)+'</span>')+
    '<div class="war-row-main"><div class="war-row-title"><b>Battle row '+(i+1)+'</b>'+
    (state.view?.plan?.front===i&&!['draft','resting'].includes(phase)?'<span>Front</span>':'')+
    (edit?btn('Remove row','row-drop',{x:i,className:'war-subtle'}):'')+'</div>'+
    '<div class="war-row-orders" aria-label="Orders in battle row '+(i+1)+'">'+
    (row.orders.length?row.orders.map(o=>orderCard(o,groups,i,edit)).join(''):'<p>No orders yet. Select the row, then choose a regiment and an order.</p>')+
    '</div></div></div>';
  }).join('')+(edit?'<div class="war-add">'+btn('+','row-add',{disabled:state.rows.length>=rowLimit(state.view),ariaLabel:'Add battle row',className:'war-add-button'})+'</div>':'')+
  (broken(state.view)?'<div class="war-break-stamp" role="status">Break War Party</div>':'')+'</section>';
}
const rowFor=(st,id)=>st.rows.findIndex(r=>r.orders.some(o=>o.id===id));
const orderCount=st=>st.rows.reduce((n,r)=>n+r.orders.length,0);
const campStaff=[
 ['guard','Gate Guard captain','Splits their regiment among the gates and handles visitors.','No Gate Guard captain (gates unguarded)'],
 ['patrol','Patrol captain','Splits their regiment into perimeter patrols.','No Patrol captain (no patrols)']
];
const readWatch=v=>({guard:v?.watch?.guard??'',patrol:v?.watch?.patrol??''});
const roleLabel=(st,id)=>st.advisor===id?'War advisor':campStaff.find(([key])=>st.watch?.[key]===id)?.[1];
function watchAssignments(st,groups){
 return '<section class="war-camp-staff" aria-label="Camp security"><b>Camp security</b><p>These regiments stay at camp when the battle rows march. Empty slots get no coverage.</p><div>'+
 campStaff.map(([key,label,description,empty])=>{
  const id=st.watch[key],options=[...groups.values()].filter(g=>!g.equipment&&g.advisorEligible!==false&&g.members?.length>1);
  return '<label><span>'+h(label)+'</span><select data-war-duty="'+key+'" '+(st.pending?'disabled':'')+'><option value="">'+h(empty)+'</option>'+
   options.map(g=>'<option value="'+h(g.id)+'" '+(g.id===id?'selected':st.advisor===g.id||rowFor(st,g.id)!==-1||campStaff.some(([other])=>other!==key&&st.watch[other]===g.id)?'disabled':'')+'>'+h(defaultName(g,g.id)+' · '+g.members.length+' members')+'</option>').join('')+
   (id&&!options.some(g=>g.id===id)?'<option value="'+h(id)+'" selected>'+h(st.view.plan?.watchNames?.[key]??'Unavailable captain')+'</option>':'')+
   '</select><small>'+h(description)+'</small></label>';
 }).join('')+'</div></section>';
}

function palette(state,groups){
 const enabled=state.row!==null&&!state.pending,canGive=enabled&&state.picks.size>0;
 const picks=[...state.picks].filter(id=>groups.has(id));
 const current=picks.map(id=>state.rows[state.row]?.orders.find(o=>o.id===id));
 return '<section class="war-palette" aria-label="Regiments and orders"><h3>Command roster</h3>'+
  '<p class="war-instructions">'+(enabled?'Toggle one or more captains or siege engines, then assign an order.':'Select a battle row above to unlock commands.')+'</p>'+
  '<div class="war-roster" aria-label="Available captains and siege engines">'+
  ([...groups.values()].map(g=>{
   const placed=rowFor(state,g.id),duty=roleLabel(state,g.id),locked=!!duty||placed>=0&&state.row!==placed;
   const title=statLine(g,g.equipment)+(duty?' · '+duty:locked?' · Assigned to battle row '+(placed+1):'');
   return btn(defaultName(g,g.id),'pick',{value:g.id,pressed:state.picks.has(g.id),disabled:!enabled||locked,title,
    ariaLabel:defaultName(g,g.id)+' · '+title});
  }).join('')||'<p>No eligible captains or siege engines are in the area.</p>')+
  '</div>'+(picks.length?'<p class="war-roster-summary" aria-live="polite">'+picks.map(id=>h(defaultName(groups.get(id),id)+' · '+statLine(groups.get(id),groups.get(id).equipment))).join('<br>')+'</p>':'')+
  '<div class="war-grid">'+CHOICES.map(([field,label,options])=>'<div class="war-grid-column"><b>'+h(label)+'</b>'+
   Object.entries(options).map(([key,caption])=>btn(caption,'order-set',{x:field,value:key,disabled:!canGive,pressed:current.length>0&&current.every(o=>o?.[field]===key),title:DETAILS[key]})).join('')+'</div>').join('')+'</div>'+
  '<div class="war-maneuvers"><b>Maneuver</b><div>'+Object.entries(MANEUVERS).map(([key,caption])=>btn(caption,'order-set',{x:'maneuver',value:key,disabled:!canGive,
    pressed:current.length>0&&current.every(o=>o?.maneuver===key),title:DETAILS[key]})).join('')+'</div></div></section>';
}
const canFinalize=(st,groups,gates)=>st.rows.length>0&&st.rows.every(r=>r.orders.length>0)
 &&st.rows.some(r=>r.orders.some(o=>groups.has(o.id)&&!groups.get(o.id).equipment))&&gates.length>0&&(!st.view?.spoken||
  (!!st.advisor&&groups.has(st.advisor)&&!groups.get(st.advisor).equipment&&rowFor(st,st.advisor)===-1&&gates.includes(st.gate)&&!!st.view.camp.gates[st.gate]?.id&&
   campStaff.every(([key])=>!st.watch[key]||groups.has(st.watch[key])&&!groups.get(st.watch[key]).equipment&&groups.get(st.watch[key]).advisorEligible!==false&&rowFor(st,st.watch[key])===-1&&st.watch[key]!==st.advisor)&&
   (!st.watch.guard||st.watch.guard!==st.watch.patrol)&&orderCount(st)+1+Object.values(st.watch).filter(Boolean).length<=COMMAND_LIMIT));
function footer(state,gates,canEdit,stale,groups){
 const proposed=state.confirm==='save'?'Finalize this battle plan? A runner from each regiment must deliver it before the muster.':
  'Break the war party? Each regiment will gather and go back to its assigned settlement after its runner brings the order.';
 const modern=state.view?.spoken;
 const advisors=modern?'<section class="war-gates" aria-label="War advisor"><b>War advisor</b><p>One captain and their regiment stay with you instead of joining a battle row.</p><div>'+([...groups.values()].filter(g=>!g.equipment&&g.advisorEligible!==false&&g.members?.length>1).map(g=>btn(defaultName(g,g.id),'choose-advisor',{value:g.id,pressed:state.advisor===g.id,disabled:state.pending||rowFor(state,g.id)!==-1||campStaff.some(([key])=>state.watch[key]===g.id||state.view.plan?.watch?.[key]===g.id)})).join('')||'<span>No eligible captain and escort are present.</span>')+'</div>'+(state.advisor?btn('Dismiss advisor','clear-advisor',{disabled:state.pending}):'')+'</section>':'';
 const gateSelector=modern?'<div class="war-gates"><b>Muster gate</b><p>'+h(state.gate?upper(state.gate)+' gate selected':'No gate selected')+'</p>'+btn('Select muster gate','choose-world-gate',{disabled:state.pending||!gates.length})+'</div>':'<div class="war-gates" role="group" aria-label="Muster gate"><b>Muster gate</b><div>'+
  (gates.length?gates.map(k=>btn(upper(k),'choose-gate',{value:k,pressed:state.gate===k,disabled:state.pending})).join(''):'<span>No completed camp gate is available.</span>')+'</div></div>';
 if(state.confirm)return '<footer class="war-footer"><section class="war-confirm" aria-label="Confirm war-party order"><strong>'+h(proposed)+'</strong>'+
  (state.confirm==='save'?advisors+(modern?watchAssignments(state,groups):'')+gateSelector:'')+
  '<div>'+btn('Confirm','commit',{disabled:state.pending||stale||(state.confirm==='save'&&(!gates.includes(state.gate)||modern&&!canFinalize(state,groups,gates))),className:'prim'})+
  btn('Deny','deny',{disabled:state.pending})+'</div></section></footer>';
 return '<footer class="war-footer">'+advisors+(modern?watchAssignments(state,groups):'')+gateSelector+btn('Finalize battle plan','finalize',{className:'prim',disabled:!canEdit||stale||state.pending||!canFinalize(state,groups,gates)})+'</footer>';
}
function focusData(el){
 const d=el?.closest?.('[data-war-ui]')?.dataset;
 return d?[d.warUi,d.warValue,d.warX,d.warY].join('\0'):null;
}
function findFocus(host,key){
 if(key!==null)Array.from(host.querySelectorAll('[data-war-ui]:not(:disabled)')).find(e=>focusData(e)===key)?.focus({preventScroll:true});
}

export function createBattlePlanUI({submit,close=()=>{},getFeedbackPoint=()=>null,reportError=()=>false,pickGate=null}){
 let current=null;
 function render(host,view,token){
  if(current?.parked&&current.host===host&&view?.camp?.id===current.view?.camp?.id){current.token=token;current.parked=false;}
  if(!current||current.host!==host||current.token!==token){
   current={host,token,view,rows:copyRows(view?.plan?.rows),gate:view?.plan?.gate??'',watch:readWatch(view?.plan),advisor:Object.hasOwn(view?.plan??{},'draftAdvisor')?(view.plan.draftAdvisor??''):(view?.plan?.advisor??''),base:view?.plan?.revision,row:null,picks:new Set(),confirm:null,pending:false,error:'',marker:null};
   // Do not interfere with standard menu clicks outside this panel.
   const pane=host.ownerDocument.createElement('div');pane.className='war-editor';
   const st=current;pane.addEventListener('click',e=>{const b=e.target.closest?.('[data-war-ui]');if(b&&!b.disabled)void click(st,b.dataset);});
   pane.addEventListener('change',e=>{
    const select=e.target.closest?.('[data-war-duty]'),key=select?.dataset.warDuty,id=select?.value;
    if(!select||st!==current||st.pending||locked(st.view)||!campStaff.some(([known])=>known===key))return;
    const unit=roster(st.view).get(id);
    if(id&&(!unit||unit.equipment||unit.advisorEligible===false||unit.members?.length<2||rowFor(st,id)!==-1||st.advisor===id||
      campStaff.some(([other])=>other!==key&&st.watch[other]===id)))return;
    st.watch[key]=id;st.picks.delete(id);st.error='';draw(st,{focus:'[data-war-duty='+key+']'});
   });
   delete host.dataset.rendered;host.replaceChildren(pane);current.pane=pane;
  }
  if((!current.view&&view)||(locked(view)&&view?.plan!==current.view?.plan)){
   current.rows=copyRows(view?.plan?.rows);current.gate=view?.plan?.gate??'';current.watch=readWatch(view?.plan);current.advisor=Object.hasOwn(view?.plan??{},'draftAdvisor')?(view.plan.draftAdvisor??''):(view?.plan?.advisor??'');current.base=view?.plan?.revision;
  }
  current.view=view;
  if(!current.pane.isConnected||current.pane.parentElement!==host){
   delete host.dataset.rendered;host.replaceChildren(current.pane);current.marker=null;
  }
  draw(current);
 }
 function draw(st,options={}){
  const {pane,view}=st,groups=roster(view),gates=gateKeys(view?.camp),canEdit=view?.canEdit!==false&&(view?.camp?.nearTable!==false||view?.camp?.nearAdvisor===true);
  const stale=st.base!==view?.plan?.revision&&!!view?.plan;
  const isRead=locked(view),hasPlan=!!view?.plan?.rows?.length;
  const rosterCheck=st.rows.some(r=>r.orders.some(o=>!groups.has(o.id)));
  let contents='';
  if(!view)contents='<p role="status">Use the planning table inside the command tent to edit a battle plan.</p>';
  else if(isRead)contents=readOnlyPlan(st,groups);
  else if(!canEdit&&!hasPlan)contents='<p role="status">Step up to the planning table inside the command tent.</p>'+mapOf(view.camp,view.map);
  else{
   const status=PHASES[view.plan?.phase]??'Draft';
   contents='<div class="war-top"><div class="war-summary"><p class="war-status">'+h(status)+
    (finite(view.plan?.delivered)?' · '+view.plan.delivered+' plans delivered':'')+'</p>'+
    (hasPlan?btn('Break War Party','break',{disabled:!canEdit||st.pending||stale||broken(view)||!['draft','resting'].includes(view.plan.phase),
     title:'The army must be at ease in camp first.',className:'war-danger'}):'')+
    '<p class="war-instructions">Battle rows are listed front to back. '+(view.spoken?'Use Talk or speak to the War advisor to select rows and give orders.':'The ruler starts the selected row with G after the army is prepared.')+'</p></div>'+mapOf(view.camp,view.map)+'</div>'+
    (stale?'<p class="war-error" role="alert">The army’s confirmed plan has changed. Reload it before editing again.</p>'+btn('Reload confirmed plan','reload',{disabled:st.pending}):'')+
    (rosterCheck?'<p class="war-instructions">Some saved orders refer to units that aren’t currently available. Those orders remain in the draft until you remove them.</p>':'')+
    (st.error?'<p class="war-error" role="alert">'+h(st.error)+'</p>':'')+
    rowsMarkup(st,groups,canEdit)+
    (canEdit?palette(st,groups)+footer(st,gates,canEdit,stale,groups):'<p role="status">Return to the planning table to edit this plan.</p>');
  }
  if(st.marker===contents&&!options.focus&&!options.roll)return;
  const oldFocus=focusData(pane.ownerDocument.activeElement);
  const oldSheet=pane.querySelector('.war-sheet')?.scrollTop??0;
  const oldRoster=pane.querySelector('.war-roster')?.scrollLeft??0;
  const oldRows=[...pane.querySelectorAll('.war-row-orders')].map(el=>el.scrollLeft);
  pane.innerHTML=contents;st.marker=contents;
  const sheet=pane.querySelector('.war-sheet'),strip=pane.querySelector('.war-roster');
  if(sheet)sheet.scrollTop=options.roll?sheet.scrollHeight:oldSheet;
  if(strip)strip.scrollLeft=oldRoster;
  [...pane.querySelectorAll('.war-row-orders')].forEach((el,i)=>{el.scrollLeft=oldRows[i]??0;});
  if(options.focus)pane.querySelector(options.focus)?.focus({preventScroll:true});else findFocus(pane,oldFocus);
 }
 async function click(st,d){
  if(st!==current||!st.view||locked(st.view)||st.pending||st.view.canEdit===false||st.view.camp?.nearTable===false&&!st.view.camp?.nearAdvisor)return;
  const point=getFeedbackPoint();
  const fail=message=>{st.error=reportError(message,point)?'':message;};
  const action=d.warUi,id=d.warValue,i=Number(d.warX),row=st.rows[st.row],groups=roster(st.view),view=st.view;
  if(action==='row-add'&&st.rows.length<rowLimit(st.view)){
   st.rows.push({orders:[]});return draw(st,{roll:true});
  }
  if(action==='row-select'&&st.rows[i]){st.row=st.row===i?null:i;st.picks.clear();}
  if(action==='row-drop'&&st.rows[i]){
   st.rows.splice(i,1);
   if(st.row===i){st.row=null;st.picks.clear();}else if(st.row!==null&&st.row>i)st.row--;
  }
  if(action==='pick'&&row&&groups.has(id)&&!roleLabel(st,id)&&[st.row,-1].includes(rowFor(st,id))){if(st.picks.has(id))st.picks.delete(id);else st.picks.add(id);}
  if(action==='order-drop'&&st.rows[i])st.rows[i].orders=st.rows[i].orders.filter(o=>o.id!==id);
  if(action==='choose-gate'&&!view.spoken&&gateKeys(view.camp).includes(id))st.gate=id;
  if((action==='choose-advisor'||action==='clear-advisor')&&view.spoken){
   const next=action==='clear-advisor'||id===st.advisor?null:id;
   if(next!=null&&(!groups.has(next)||groups.get(next).equipment||groups.get(next).advisorEligible===false||rowFor(st,next)!==-1||campStaff.some(([k])=>st.watch[k]===next||view.plan?.watch?.[k]===next)))return;
   st.pending=true;st.error='';draw(st);
   try{
    const result=await submit({action:'warPlanAdvisor',id:next,planRevision:st.base??0});
    if(st!==current)return;
    if(result===true||result?.ok){st.advisor=next??'';if(next)st.picks.delete(next);}
    else fail(result?.message||'Could not reach the selected captain.');
   }catch{if(st===current)fail('Could not reach the selected captain.');}
   finally{st.pending=false;if(st===current)draw(st);}
   return;
  }
  if(action==='choose-world-gate'&&view.spoken&&pickGate){
   st.parked=true;pickGate(view,chosen=>{if(gateKeys(view.camp).includes(chosen))st.gate=chosen;});return;
  }
  if(action==='order-set'&&row){
   const field=d.warX,dict=field==='maneuver'?MANEUVERS:CHOICES.find(v=>v[0]===field)?.[2];
   if(dict&&Object.hasOwn(dict,id))for(const key of st.picks)if(groups.has(key)&&!roleLabel(st,key)){
    let o=row.orders.find(v=>v.id===key);
    if(!o&&rowFor(st,key)===-1){
     if(orderCount(st)>=COMMAND_LIMIT){fail('A battle plan can direct at most '+COMMAND_LIMIT+' regiments and siege engines.');break;}
     row.orders.push(o={id:key,...DEFAULTS});
    }
    if(o)o[field]=id;
   }
  }
  if(action==='reload'){
   st.rows=copyRows(view.plan?.rows);st.gate=view.plan?.gate??'';st.watch=readWatch(view.plan);st.advisor=Object.hasOwn(view.plan??{},'draftAdvisor')?(view.plan.draftAdvisor??''):(view.plan?.advisor??'');st.base=view.plan?.revision;
   st.row=null;st.picks.clear();st.confirm=null;st.error='';
  }
  if(action==='deny'){st.confirm=null;st.error='';}
  if(action==='break'&&view.plan?.rows?.length&&!broken(view)&&['draft','resting'].includes(view.plan.phase)&&st.base===view.plan?.revision){
   st.confirm='break';return draw(st,{focus:'[data-war-ui=commit]'});
  }
  if(action==='finalize'&&canFinalize(st,groups,gateKeys(view.camp))&&st.base===view.plan?.revision){
   st.confirm='save';return draw(st,{focus:st.gate?'[data-war-ui=commit]':'[data-war-ui=choose-gate]'});
  }
  if(action==='commit'&&st.confirm&&st.base===view.plan?.revision){
   const isSave=st.confirm==='save';
   if(isSave&&(!gateKeys(view.camp).includes(st.gate)||view.spoken&&!canFinalize(st,groups,gateKeys(view.camp))))return;
   const payload=isSave?{action:'warPlanSave',confirm:true,rows:st.rows.map(r=>({orders:r.orders.map(orderOf)})),gate:st.gate}:{action:'warPlanBreak',confirm:true};
   if(isSave&&view.spoken){payload.gateId=view.camp.gates[st.gate]?.id;payload.advisor=st.advisor;payload.watch={guard:st.watch.guard||null,patrol:st.watch.patrol||null};}
   if(st.base!==undefined)payload.planRevision=st.base;
   st.pending=true;st.error='';draw(st);
   try{
    const res=await submit(payload);
    if(st!==current||!st.pane.isConnected)return;
    if(res===true||res?.ok){close();return;}
    fail(res?.message||'The realm did not accept this order. Check the muster gate and the current roster.');
   }catch{if(st===current)fail('The realm could not be reached. Your draft is still here.');}
   finally{st.pending=false;if(st===current&&st.pane.isConnected)draw(st);}
   return;
  }
  draw(st);
 }
 return {render};
}
