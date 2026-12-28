import {STATS} from './rules.mjs';
import {specialRank,naturalTalents,SPECIAL_MAX,ownsSpecial,bandagesInstant,BANDAGE_INSTANT_PERK,specialNode,specialNodeState,specialDescription} from './special-tree.mjs';
import {proceduralBoard,SPECIAL_TUTORIAL} from './procedural-special.mjs';
import {subclassEffect} from './subclass-runtime.mjs';
import {coreSnapshot,CLASS_CORES} from './subclass-cores.mjs';
import {recoveryPoint,recoveryCandidates} from './subclass-recovery.mjs';
import {SUBCLASS_BY_ID} from './subclass-catalog.mjs';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={E:'Earth',A:'Air',F:'Fire',W:'Water'};
const statColor={strength:'#d4996f',perception:'#88bdcf',endurance:'#94ca9b',charisma:'#d6b976',intelligence:'#a6a5de',agility:'#85c7bd',luck:'#cb99b8'};
const elementColor={E:'#c0a06c',A:'#c3d6df',F:'#ee966c',W:'#78bfdc'};
export const specialZoom=v=>Math.max(.08,Math.min(3,Number.isFinite(v)?v:.85));
export function renderNaturalTalentSummary(p){
 const traits=naturalTalents(p),rows=Object.keys(STATS).filter(k=>traits[k]);
 return rows.length?'<p class="natural-talent-summary"><strong>Natural talents:</strong> '+rows.map(k=>'<span class="talent-affinity '+(traits[k]>0?'positive':'negative')+'">'+esc(STATS[k][0])+' '+(traits[k]>0?'+':'')+traits[k]+'%</span>').join(' · ')+'</p>':'';
}
export const specialElementPending=n=>n?.kind==='element'&&!subclassEffect(n.ability,n.element);
function status(n,p,classId,bank){
 if(specialElementPending(n))return 'Implementation pending; no point spent';
 if(n.kind==='root'&&!classId)return (p.points??0)>0&&specialRank(p,n.stat)<SPECIAL_MAX?'Ready · 1 SPECIAL point':'Earn a SPECIAL point to raise this attribute';
 if(n.kind==='root'&&classId)return 'Subclass center';
 if(n.kind==='class')return n.owned?'Unlocked · click again to enter':'Class gate · '+(n.progress??0)+'/4 upgrades';
 if(n.kind==='medium')return n.owned?'Activated · 4/4':(n.progress??0)+'/4 upgrades';
 if(n.kind==='training')return n.owned?'Learned':n.available?'Ready · 1 sub-point':n.missing?.length?'Prerequisite required':'Earn another sub-point';
 if(n.kind==='ability')return n.owned?'Mastered · 4/4 elements':(n.progress??0)+'/4 elements';
 if(n.owned)return 'Learned';
 if(n.locked)return 'Locked';
 return n.available?'Ready · 1 sub-point':bank>0?'Prerequisite required':'Earn another sub-point';
}
function smallLabel(n){
 if(n.kind==='flat')return '＋';
 if(n.kind==='element')return n.element??'·';
 if(n.kind==='root')return (STATS[n.stat]?.[0]??n.name??'?')[0];
 if(n.kind==='class')return '◇';
 if(n.kind==='ability')return '✦';
 return n.rewardType==='skill'?'✦':n.rewardType==='conditional'?'◈':n.rewardType==='flat'?'＋':'%';
}
function visualNode(n,p,classId,scale,originX,originY,active,bank){
 const size=({root:74,medium:44,class:54,ability:48,flat:24,element:30}[n.kind]??46)*scale;
 const root=n.kind==='root'&&!classId,ready=root?(p.points??0)>0&&specialRank(p,n.stat)<SPECIAL_MAX:n.available&&!specialElementPending(n);
 const pending=specialElementPending(n);
 const label=root?STATS[n.stat]?.[0]:n.name;
 const talent=root?(naturalTalents(p)[n.stat]??0):0,talentLabel=talent?(talent>0?'+':'−')+Math.abs(talent)+'%':'';
 const state=root?'Rank '+specialRank(p,n.stat)+(talent?' · Natural talent '+talentLabel:'')+' · '+n.branches+' '+(n.branches===1?'branch':'branches'):status(n,p,classId,bank);
 let tag=n.kind==='root'&&classId?'◇':n.rare?'☠':smallLabel(n);
 if(n.skill?.requirements?.some(r=>r.kind==='companion'||r.kind==='shield'||r.kind==='necromancer'||r.kind==='concord'))tag+=' ♟';
 else if(n.skill?.requirements?.some(r=>r.kind==='crook'))tag+=' ♧';
 else if(n.skill?.requirements?.some(r=>r.kind==='weapon'))tag+=' ⚔';
 else if(n.skill?.requirements?.some(r=>r.kind==='rank'))tag+=' ♦';
 else if(n.skill?.requirements?.some(r=>r.kind==='lowHealth'))tag+=' !';
 if(n.owned&&!pending&&['flat','element'].includes(n.kind))tag='✓ '+tag.replace('＋','');
 const showName=['root','medium','class','ability'].includes(n.kind);
 const position='--node-x:'+(originX+n.x*scale).toFixed(1)+'px;--node-y:'+(originY+n.y*scale).toFixed(1)+'px;--node-size:'+size.toFixed(1)+'px;--node-ink:'+(elementColor[n.element]??statColor[n.stat]??'#d6bd93');
 return '<button type="button" class="special-radial-node '+esc(n.kind)+(root?' base-stat':'')+(talent?(talent>0?' talent-positive':' talent-negative'):'')+(active?' selected':'')+(pending?' pending':n.owned?' earned':ready?' ready':n.locked?' locked':' waiting')+
  '" style="'+position+'" data-act="specialInspect" data-id="'+esc(n.id)+'" data-node-x="'+esc(n.x)+'" data-node-y="'+esc(n.y)+'" aria-pressed="'+active+'" aria-label="'+esc(label+' · '+state)+'" title="'+esc(label+' · '+state)+'"><span class="special-hex"><b>'+esc(tag)+'</b>'+
  (pending?'<small>…</small>':root?'<small class="special-root-rank">'+specialRank(p,n.stat)+'</small>'+(talent?'<small class="special-root-talent">'+esc(talentLabel)+'</small>':''):(['medium','class','ability'].includes(n.kind)?'<small>'+esc(n.progress??(n.owned?4:0))+'/4</small>':''))+'</span>'+
  (showName?'<span class="special-node-name">'+esc(label)+'</span>':'')+'</button>';
}
// Keep the original essential techniques available alongside the infinite
// procedural branches. They use the same authoritative rank point bank and
// prerequisites, so no fixed perk is silently lost when making a new hero.
export function baseTrainingNode(p,id){
 if(typeof id!=='string'||!/^(?:strength|perception|endurance|charisma|intelligence|agility|luck)-(?:[1-9]|1[0-8])$/.test(id))return null;
 const n=specialNode(id);return n?{...n,...specialNodeState(p,n),description:specialDescription(p,n),kind:'training'}:null;
}
function baseTraining(p,n){
 const stats=n?.stat;if(!stats)return '';
 const path=stats==='charisma'?[1,6,8,...Array.from({length:18},(_,i)=>i+1).filter(i=>![1,6,8].includes(i))]:Array.from({length:18},(_,i)=>i+1);
 const buttons=path.map(i=>baseTrainingNode(p,stats+'-'+i)).filter(Boolean).map(t=>'<button type="button" class="special-confirm special-training-button '+(t.owned?'earned':t.available?'ready':'locked')+'" data-act="specialInspect" data-id="'+esc(t.id)+'" aria-pressed="'+(n.id===t.id)+'" title="'+esc(t.description)+'">'+esc(t.name)+(t.owned?' ✓':t.available?' · 1 pt':' · Locked')+'</button>').join('');
 const heading=stats==='charisma'?'Core training · Field medicine first':'Core training';
 return '<details class="special-graph-inspector special-training-panel"'+(stats==='charisma'||n.kind==='training'?' open':'')+'><summary>'+heading+'</summary><p>These fixed techniques share this letter’s sub-points. Select twice to learn.</p><div class="special-training-grid">'+buttons+'</div></details>';
}
function detail(n,p,classId,banks){
 if(!n)return '<aside class="special-graph-inspector empty"><h3>Explore your skill tree</h3><p>Select any hex to read its effects. Select it again or use the confirm button to spend a point.</p><p>Pick a stat above to jump to its branches. Read the SPECIAL tutorial below if you are new to progression.</p></aside>';
 const bank=banks[n.stat]??0,heading=n.name??(STATS[n.stat]?.[0]??n.id),state=status(n,p,classId,bank),root=n.kind==='root'&&!classId;
 const talent=root?naturalTalents(p)[n.stat]??0:0;
 const pending=specialElementPending(n),confirm=root&&n.available&&specialRank(p,n.stat)<SPECIAL_MAX?'Raise attribute · 1 SPECIAL point':n.kind==='class'&&n.owned?'Open class tree':['flat','element','training'].includes(n.kind)&&n.available&&!pending?'Learn upgrade · 1 sub-point':'';
 const kind=root?'Base attribute':n.kind==='training'?'Core training':n.kind==='medium'?(n.rewardType==='skill'?(n.skill?.magic?'Elemental spell mastery':'Active skill mastery'):n.rewardType==='conditional'?'Conditional passive':n.rewardType==='flat'?'Flat bonus mastery':'Percentage mastery'):n.kind==='class'?'Class gate':n.kind==='flat'?'Sub-upgrade':n.kind==='element'?'Elemental upgrade':'Class ability';
 const tip=pending?'This gameplay effect is still pending; no point will be spent.':n.kind==='class'&&n.owned?'Select again to enter its tree.':n.kind==='medium'&&n.owned&&n.rewardType==='skill'?'Learned: find this move in Skills and assign it to a hotbar.':n.kind==='ability'?'Learn individual elemental hexes. Four elements complete the ability.':n.kind==='training'&&n.missing?.length?'Requires '+n.missing.map(id=>specialNode(id)?.name??id).join(', ')+'.':'';
 return '<aside class="special-graph-inspector" aria-live="polite"><div class="special-detail-kicker">'+esc((n.rare?'Rare rite · ':'')+kind)+' · '+esc(STATS[n.stat]?.[0]??n.stat)+'</div><h3>'+esc(heading)+'</h3><span class="special-inspector-state">'+esc(state)+'</span>'+
 '<p>'+esc(n.description??'')+'</p>'+(classId&&n.kind==='root'&&SUBCLASS_BY_ID.get(classId)?.core?'<p><strong>Core mechanic:</strong> '+esc(SUBCLASS_BY_ID.get(classId).core)+'</p>':'')+(talent?'<p><strong class="special-talent-detail '+(talent>0?'talent-positive':'talent-negative')+'">Natural talent '+(talent>0?'+':'−')+Math.abs(talent)+'%</strong></p>':'')+
 (tip?'<p class="special-detail-tip">'+esc(tip)+'</p>':'')+
 (confirm?'<button class="special-confirm" type="button" data-act="specialConfirm" data-id="'+esc(n.id)+'">'+esc(confirm)+'</button>':'')+
 '<button class="special-inspector-close" type="button" data-act="specialClose" aria-label="Close upgrade details">×</button></aside>';
}
const graftNames={pelt:'Pelt',core:'Core',plating:'Plating',wing:'Wing',venom:'Venom'};
function graftPanel(g,draft=[]){
 if(!g)return '';
 const chosen=draft.filter(k=>Object.hasOwn(graftNames,k)&&g.parts?.[k]>0);
 const count=chosen.length,valid=count===2||count===3&&g.three;
 const keys=Object.keys(graftNames);
 const buttons=keys.map(k=>'<button type="button" class="graft-part" data-act="graftPart" data-part="'+k+'" aria-pressed="'+chosen.includes(k)+'"'+(!(g.parts?.[k]>0)?' disabled':'')+'>'+graftNames[k]+' <b>'+esc(g.parts?.[k]??0)+'</b></button>').join('');
 const current=(g.selection??[]).map(k=>graftNames[k]).filter(Boolean).join(' + ');
 const body=(g.corpses??[]).map(c=>'<div class="graft-corpse"><span>'+esc(c.name??'Corpse')+'</span>'+c.parts.filter(k=>Object.hasOwn(graftNames,k)).map(k=>'<button type="button" data-act="graftHarvest" data-body="'+esc(c.id)+'" data-part="'+k+'">Harvest '+graftNames[k]+'</button>').join(' ')+'</div>').join('');
 const pref=keys.map(k=>'<button type="button" data-act="graftPreference" data-part="'+k+'" aria-pressed="'+(g.harvestPreference===k)+'">'+graftNames[k]+'</button>').join('');
 return '<aside class="graft-workbench special-graph-inspector"><h3>Graft satchel · '+esc(g.total)+'/'+esc(g.capacity)+'</h3><p>Select '+(g.three?'two or three':'two')+' distinct harvested parts, then confirm your recipe. The next matching graft cast consumes these materials.</p><div class="graft-parts">'+buttons+'</div><p>Current recipe: <strong>'+esc(current||'None')+'</strong></p><button type="button" class="special-confirm" data-act="graftConfirm"'+(valid?'':' disabled')+'>Confirm '+count+'-part recipe</button><h4>Nearby carcasses</h4>'+(body||'<p>No eligible carcasses within reach.</p>')+'<h4>Preferred kill harvest</h4><p>'+(g.autoHarvest?'Scavenging armed.':'Use the learned harvest ability to arm automatic harvesting.')+'</p><div class="graft-parts">'+pref+'<button type="button" data-act="graftPreference" data-part="" aria-pressed="'+(!g.harvestPreference)+'">None</button></div></aside>';
}
export function renderSpecialTree(p,selected='strength',scope={}){
 const classId=scope.classId??null,board=proceduralBoard(p,classId),nodes=board.nodes.filter(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)),banks=board.banks??{};
 const z=specialZoom(scope.zoom),pad=Math.max(42,46*z+12),byId=new Map(nodes.map(n=>[n.id,n])),picked=byId.get(scope.selectedNode)??(!classId?baseTrainingNode(p,scope.selectedNode):null);
 let minX=0,maxX=0,minY=0,maxY=0;
 for(const n of nodes){minX=Math.min(minX,n.x);maxX=Math.max(maxX,n.x);minY=Math.min(minY,n.y);maxY=Math.max(maxY,n.y);}
 const w=Math.max(300,(maxX-minX)*z+pad*2,scope.viewportW??0),h=Math.max(300,(maxY-minY)*z+pad*2,scope.viewportH??0);
 const ox=w/2-(minX+maxX)*z/2,oy=h/2-(minY+maxY)*z/2;
 const edges=(board.edges??[]).map(e=>{const a=byId.get(e.from),b=byId.get(e.to);if(!a||!b)return '';
  return '<line class="'+(specialElementPending(b)?'pending':b.owned?'earned':b.available?'ready':'')+'" x1="'+(ox+a.x*z)+'" y1="'+(oy+a.y*z)+'" x2="'+(ox+b.x*z)+'" y2="'+(oy+b.y*z)+'"/>';
 }).join('');
 const root=nodes.find(n=>n.kind==='root'&&classId!==null),traits=naturalTalents(p);
 const coreType=Object.keys(CLASS_CORES).find(k=>CLASS_CORES[k]===classId),coreValues=coreType?coreSnapshot(p,scope.now??0):null;
 const coreKey={bell:'resonance',debt:'debt',courier:'momentum',cartographer:'survey',soul:'soul',conduit:'conduit',wick:'wick',threads:'threads',coin:'coin',cantor:'cantor'}[coreType];
 const core=coreValues?.[coreKey],coreTitle={resonance:'Resonance',debt:'Stored Debt',momentum:'Momentum (ft)',survey:'Survey ink',soul:'Soul Charges',conduit:'Blood links',wick:'Wick links',threads:'Marionette strings',coin:'Flip token',cantor:'Interest stacks'}[coreKey];
 const coreInfo=classId?SUBCLASS_BY_ID.get(classId)?.core:'';
 const coreDisplay=core?'<small class="subclass-core-meter" title="'+esc(coreInfo)+'">'+esc(coreTitle)+' <strong>'+Math.floor(core.value)+' / '+core.max+'</strong>'+(core.active?(coreKey==='soul'?' · unlimited':' · intercepting'):'')+(core.face?' · '+esc(core.face):'')+(core.misses?' · '+core.misses+' misses':'')+'</small>':'';

 const point=classId?recoveryPoint(p,classId):null,ready=point===1?recoveryCandidates(p,classId,scope.now??0)[0]:null;
 const recoveryDisplay=point===null?'':'<small class="subclass-core-meter" title="Combat recovery points are separate from permanent SPECIAL upgrades. Recover one cooling learned ability in this class. The recovery ability itself cannot be refreshed this way.">Class recovery <strong>'+point+' / 1</strong></small><button type="button" data-act="subclassRecover" data-class="'+esc(classId)+'"'+(ready?'':' disabled')+' title="'+esc(ready?'Spend 1 point to recover '+ready.name:'No recovery point or eligible recovering ability')+'">'+esc(ready?'Recover '+ready.name:'Recover ability')+'</button>';
 const jump=nodes.filter(n=>['root','medium','class','ability'].includes(n.kind)).map(n=>'<option value="'+esc(n.id)+'">'+esc(n.name+(n.path?' · path '+n.path:''))+'</option>').join('');
 const chips=Object.keys(STATS).map(stat=>{const val=traits[stat]??0,term=STATS[stat][0],talent=val?(val>0?'+':'−')+Math.abs(val)+'%':'';
  const contents='<b>'+term[0]+'</b><span>'+esc(term)+'</span><strong>'+banks[stat]+'</strong>'+(talent?'<em class="'+(val>0?'talent-positive':'talent-negative')+'">'+esc(talent)+'</em>':'');
  return classId?'<div class="special-stat-chip" style="--node-ink:'+statColor[stat]+'">'+contents+'</div>':'<button class="special-stat-chip" type="button" style="--node-ink:'+statColor[stat]+'" data-act="specialJump" data-id="ps:'+stat+'" aria-label="Jump to '+esc(term)+' · '+banks[stat]+' available sub-points">'+contents+'</button>';
 }).join('');
 const legend='<p class="special-graph-legend"><span class="special-legend-earned">✓ Learned</span> <span class="special-legend-ready">Ready</span> <span>Locked</span> <span>… Pending</span></p>';
 return '<section class="special-tree special-radial" data-detail="'+(z<.45?'overview':'full')+'" aria-label="SPECIAL progression">'+
 '<div class="special-radial-head"><div><h2>'+esc(root?.name??'S.P.E.C.I.A.L.')+'</h2><small>'+esc(p.points??0)+' SPECIAL points · 1 sub-point per 5 ranks</small>'+coreDisplay+recoveryDisplay+'</div>'+
 (scope.graftView?'<button type="button" data-act="graftToggle" aria-pressed="'+!!scope.graftOpen+'">Graft satchel '+esc(scope.graftView.total)+'/'+esc(scope.graftView.capacity)+'</button>':'')+(classId?'<button type="button" data-act="specialRadialBack">← Main tree</button>':'')+'</div>'+
 '<div class="special-radial-banks" aria-label="Available sub-points by attribute">'+chips+'</div>'+
 '<div class="special-graph-tools"><label><span>Jump to</span> <select data-special-jump aria-label="Jump to a branch"><option value="">Find a branch…</option>'+jump+'</select></label><div class="special-zoom-bar"><button type="button" data-act="specialZoom" data-delta="-1" aria-label="Zoom out">−</button> <b data-special-scale>'+Math.round(z*100)+'%</b> <button type="button" data-act="specialZoom" data-delta="1" aria-label="Zoom in">+</button> <button type="button" data-act="specialFit">Fit</button> <button type="button" data-act="specialCenter">Center</button></div></div>'+
 '<div class="special-radial-workspace"><div class="special-graph-viewport radial-viewport" data-special-board="'+esc(classId??'radial')+'" data-ox="'+ox+'" data-oy="'+oy+'" data-scale="'+z+'" data-bounds="'+[minX,minY,maxX,maxY].join(',')+'" tabindex="0" aria-label="Pan and zoom the hex skill tree">'+
 '<div class="special-graph-canvas radial-canvas" style="width:'+w+'px;height:'+h+'px">'+
 '<svg class="special-graph-edges" width="'+w+'" height="'+h+'" aria-hidden="true">'+edges+'</svg>'+
 (!classId?'<div class="special-ring-center" style="left:'+ox+'px;top:'+oy+'px">SPECIAL</div>':'')+
 nodes.map(n=>visualNode(n,p,classId,z,ox,oy,n.id===picked?.id,banks[n.stat]??0)).join('')+
 '</div></div><div class="special-detail-column">'+(scope.graftOpen&&scope.graftView?graftPanel(scope.graftView,scope.graftDraft??scope.graftView.selection):detail(picked,p,classId,banks))+(classId||!(picked?.kind==='root'||picked?.kind==='training')?'':baseTraining(p,picked))+
 '<p class="special-radial-guide"><strong>Explore:</strong> drag to pan, scroll or pinch to zoom. Select twice to learn (double-click, tap or controller Accept). '+(classId?'One point per element.':'Select the tutorial for progression rules.')+'</p><details data-memory-key="special-progression-help" class="special-graph-inspector special-progression-help"><summary>SPECIAL tutorial</summary><p>'+esc(SPECIAL_TUTORIAL)+'</p><p>Symbols: % increases selected upgrades; ＋ grants a flat bonus; ✦ unlocks a usable skill.</p></details>'+
 legend+(ownsSpecial(p,BANDAGE_INSTANT_PERK)?'<label><input type="checkbox" data-treatment-toggle="'+esc(BANDAGE_INSTANT_PERK)+'"'+(bandagesInstant(p)?' checked':'')+'> Instant Treatment</label>':'')+renderNaturalTalentSummary(p)+'</div></div></section>';
}
