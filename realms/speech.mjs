// Overhead speech uses real time and never becomes part of a world save.
export const SPEECH_LIMIT=180,SPEECH_FADE_MS=330;
const speechGraphemes=globalThis.Intl?.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function speechUnits(text){
 return speechGraphemes?Array.from(speechGraphemes.segment(text),q=>q.segment):Array.from(text);
}
export function cleanRealmSpeech(raw){
 if(typeof raw!=='string'||raw.length>1000)return null;
 const text=raw.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').replace(/\s+/gu,' ').trim();
 if(!text||speechUnits(text).length>SPEECH_LIMIT)return null;
 return text;
}
export function realmSpeechDuration(text){
 return Math.min(10_000,500*speechUnits(text.replace(/\s/gu,'')).length);
}

export const REALM_VOICES=Object.freeze({whisper:'Whisper',talk:'Talk',shout:'Shout'});
export const realmVoice=v=>typeof v==='string'&&Object.hasOwn(REALM_VOICES,v)?v:'talk';
export const REALM_ALERT_CLARITY=25;
const realmVoiceScale={whisper:.4,talk:1,shout:1.75};
const REALM_HEARING_MAX=24,REALM_HEARING_CLEAR=6,REALM_HEARING_MUFFLED=18;
const HEARD_HISTORY_MS=5*60_000,HEARD_HISTORY_LIMIT=24;
const muffledGlyphs='#*&@!$%^';
export function realmHearingClarity(distance,voice='talk'){
 distance/=realmVoiceScale[realmVoice(voice)];
 if(!Number.isFinite(distance)||distance>=REALM_HEARING_MAX)return null;
 if(distance<=REALM_HEARING_CLEAR)return 100;
 return Math.max(0,Math.floor(100*(REALM_HEARING_MUFFLED-distance)/(REALM_HEARING_MUFFLED-REALM_HEARING_CLEAR)));
}
// This is applied by the host before serialization. Unheard letters are
// never put in the listener's packet. Thresholds depend on the event and
// position, not the letter, so moving makes individual letters clear in a
// consistent order without sending replacement masks or hidden text.
export function maskRealmSpeech(text,id,clarity){
 if(clarity>=100)return text;
 return speechUnits(text).map((unit,i)=>{
  if(/^\s+$/u.test(unit))return unit;
  let code=(Math.imul(id+1,0x9e3779b1)^Math.imul(i+1,0x85ebca77))>>>0;
  code=Math.imul(code^(code>>>16),0x7feb352d);code=Math.imul(code^(code>>>15),0x846ca68b);
  code=(code^(code>>>16))>>>0;
  return code%100<clarity?unit:muffledGlyphs[(code>>>8)%muffledGlyphs.length];
 }).join('');
}
export function createRealmHearingLog(){
 const heard=new Map();
 let serial=0;
 const prune=now=>{
  for(const [id,q] of heard)if(now-q.at>=HEARD_HISTORY_MS){heard.delete(id);serial++;}
 };
 return {
  get version(){return serial;},
  clear(){if(heard.size){heard.clear();serial++;}},
  read(now){prune(now);return [...heard.values()].reverse();},
  receive(payload,now,self,nameFor){
   prune(now);
   for(const q of payload??[]){
    if(!q||q.thought||!Number.isSafeInteger(q.id)||typeof q.speaker!=='string'||q.speaker===self||
      typeof q.text!=='string'||q.text.length>1000||!(q.end>0))continue;
    const clarity=Number.isFinite(q.clarity)?Math.max(0,Math.min(100,q.clarity)):100;
    const prior=heard.get(q.id);
    if(prior&&clarity<=prior.clarity)continue;
    if(!prior&&heard.size>=HEARD_HISTORY_LIMIT)heard.delete(heard.keys().next().value);
    heard.set(q.id,{id:q.id,text:q.text,clarity,at:prior?.at??now,voice:realmVoice(q.voice),name:prior?.name??nameFor(q.speaker)??'Unknown voice'});
    serial++;
   }
  }
 };
}

export function createRealmSpeechStore(){
 const rooms=new Map();let serial=0;
 function prune(r,now){
  r.rows=r.rows.filter(q=>q.end>now);
  while(r.delivery.length&&r.delivery[0].until<=now)r.delivery.shift();
  for(const [id,set] of r.rate)if(set.at(-1)<=now-3000)r.rate.delete(id);
  for(const [key,at] of r.receipts)if(at<=now-14_000)r.receipts.delete(key);
 }
 return {
  has:room=>rooms.has(room),
  say(room,speaker,raw,now,nonce=null,voice='talk',heardBy=null){
   const text=cleanRealmSpeech(raw);
   if(!text)return {ok:false,message:'Write a message of up to '+SPEECH_LIMIT+' characters.'};
   let r=rooms.get(room);
   if(!r){
    if(rooms.size>=48)rooms.delete(rooms.keys().next().value);
    r={rows:[],delivery:[],rate:new Map(),receipts:new Map()};rooms.set(room,r);
   }else{rooms.delete(room);rooms.set(room,r);}
   prune(r,now);
   const receipt=typeof nonce==='string'&&/^[a-z0-9-]{1,60}$/.test(nonce)?speaker+':'+nonce:null;
   if(receipt&&r.receipts.has(receipt))return {ok:true,duplicate:true};
   const recent=(r.rate.get(speaker)??[]).filter(at=>at>now-3000);
   if(recent.length>=5)return {ok:false,message:'Give the other players a moment before sending again.'};
   r.rate.set(speaker,[...recent,now]);
   if(receipt)r.receipts.set(receipt,now);
   const id=serial=Math.max(serial+1,Math.trunc(now)*1024),hold=now+realmSpeechDuration(text);
   const mine=r.rows.filter(q=>q.speaker===speaker);
   if(mine.length>=6)r.rows.splice(r.rows.indexOf(mine[0]),1);
   r.rows.push({id,speaker,text,voice:realmVoice(voice),hold,end:hold+SPEECH_FADE_MS});
   if(r.rows.length>40)r.rows.shift();
   if(heardBy){
    const heard=new Map();
    for(const [listener,value] of heardBy)if(typeof listener==='string'&&Number.isFinite(value)){
     const clarity=Math.max(0,Math.min(100,value));
     heard.set(listener,{id,speaker,voice:realmVoice(voice),clarity,text:maskRealmSpeech(text,id,clarity),end:1});
    }
    if(heard.size){r.delivery.push({id,until:now+12_000,heard});if(r.delivery.length>96)r.delivery.shift();}
   }
   return {ok:true};
  },
  delivered(room,listener,now,after=0){
   const r=rooms.get(room);if(!r)return [];
   prune(r,now);
   return r.delivery.filter(q=>q.id>after&&q.heard.has(listener)).map(q=>q.heard.get(listener));
  },
  view(room,now,visible=()=>true){
   const r=rooms.get(room);if(!r)return [];
   prune(r,now);
   return r.rows.flatMap(q=>{
    const heard=visible(q.speaker,q.voice);
    if(heard===false||heard==null)return [];
    const clarity=typeof heard==='number'&&Number.isFinite(heard)?Math.max(0,Math.min(100,heard)):100;
    return [{id:q.id,speaker:q.speaker,voice:q.voice,text:maskRealmSpeech(q.text,q.id,clarity),clarity,hold:q.hold-now,end:q.end-now}];
   });
  }
 };
}
// Inner speech deliberately has no room, listener list, hearing radius or
// transport. The UI samples its own hero's already-private data. NPCs use
// the same selector with a weak runtime-only cache, never a saved property.
const thoughtNeeds=[
 ['water',.67,.27,["I'm a little thirsty.","I could use a drink.","My mouth's getting dry."],["I need water soon.","I can barely swallow."]],
 ['food',.65,.25,["I'm a little peckish.","My stomach's starting to rumble.","A bite to eat would be nice."],["I need to eat soon.","I feel hollow. I need food."]],
 ['hp',.58,.26,["That still hurts.","I ought to tend to these wounds."],["I'm badly hurt.","I need to stop and heal."]],
 ['stamina',.31,.12,["I could use a breather.","My legs feel heavy."],["I'm out of breath.","I need to catch my breath."]],
 ['mana',.25,.09,["My magic is running low.","I don't have much mana left."],["My magic is almost spent.","I can barely draw any mana."]]
];
const thoughtReactionRules=[
 [/^(?:Your pack is full\. Store or drop items before taking more\.|Make room in your pack first\.?)$/i,["My pack is full. I should make room first.","I can't carry any more. I should drop or store something."]],
 [/^The storehouse is full\.?$/i,["There's no room left in this storehouse."]],
 [/^(?:Walk within reach first|Move closer (?:to gather|to use|to this tile)|Stand within reach of the remains)/i,["I need to get a little closer."]],
 [/^(?:Nothing to gather|There is no dry grass|This grass is already depleted|This resource is (?:still replenishing|already depleted))/i,["There's nothing to gather here right now.","Looks like this spot has nothing left for me."]],
 [/^This source is dry\.?$/i,["This water source has run dry."]],
 [/^(?:These belongings are not yours|Those belongings are not yours to take)/i,["These belongings aren't mine."]],
 [/^The door has already been broken\.?$/i,["That door's already been broken."]],
 [/^(?:Choose a resource you can see|Choose water you can see|Move where you can see that target)/i,["I can't see it clearly from here."]],
 [/^That voxel is already empty\.?$/i,["There's nothing left in that spot."]],
 [/^Expose a face of this voxel first\.?$/i,["I need to uncover one side before I can work on that."]],
 [/^There is no room for the full bucket here\.?$/i,["I can't empty the whole bucket here."]]
];
const environmentThoughtActions=new Set([
 'gather','pickup','drop','drawWell','door','excavate','earth','plant','build','road','wall','deliverConstruction','workConstruction','clearConstructionSpring',
 'workTeardown','furnitureUse','furniturePack','furniturePlace','harvestCorpse','corpseLoot','cartTake','cartStore','deposit','withdraw'
]);
export const realmEnvironmentThought=action=>environmentThoughtActions.has(action);
// Routine button feedback is not inner speech. Keep urgent needs and real
// problems (such as insufficient supplies, range, or a full pack) visible.
export function quietRealmFeedback(text){
 return typeof text==='string'&&/^(?:Finish your current gathering action|Wait a moment before (?:working|pouring)|Take a moment before trying another practice strike|Wait a little before taking another breather|That (?:ability|move) is recovering|Catch your breath before striking again|Drew (?:0\.1 water|the last 0\.1 water)|Gathered from |Resource gathered\.?(?:$| ))/i.test(text.trim());
}

const thoughtDuration=text=>Math.max(2300,Math.min(4900,[...text].length*56));
export function createRealmThoughts(){
 let row=null,identity=null,serial=0,lastAction=null,nextNeedsAt=0;
 const seen=new Map(),variants=new Map();
 function clear(){row=null;identity=null;lastAction=null;nextNeedsAt=0;seen.clear();variants.clear();}
 function own(key){if(key!==identity){clear();identity=key;}}
 function choose(key,lines){const index=variants.get(key)??0;variants.set(key,index+1);return lines[index%lines.length];}
 function emit(actor,text,now){
  const hold=now+thoughtDuration(text);
  return row={id:'thought:'+ ++serial,speaker:actor,text,thought:true,hold,end:hold+SPEECH_FADE_MS};
 }
 return {
  clear,
  current(key,now){own(key);if(row?.end<=now)row=null;return row;},
  feedback(identity,actor,raw,now){
   if(typeof actor!=='string'||typeof raw!=='string'||!raw.trim())return false;
   if(quietRealmFeedback(raw))return true;
   own(identity);
   const rule=thoughtReactionRules.findIndex(([predicate])=>predicate.test(raw));
   const k=rule>=0?'reaction:'+rule:raw;
   if(lastAction?.key===k&&now-lastAction.at<2400){lastAction.at=now;return true;}
   lastAction={key:k,at:now};nextNeedsAt=Math.max(nextNeedsAt,now+1800);
   // Keep specific counts, distances, materials and instructions in details
   // that do not have an exact, equivalent first-person rewrite.
   emit(actor,rule>=0?choose(k,thoughtReactionRules[rule][1]):raw.slice(0,500),now);
   return true;
  },
  observe(identity,actor,values,caps,now){
   own(identity);
   if(!values||typeof actor!=='string'||values.hp<=0){row=null;return null;}
   const eligible=[];
   for(const [key,low,critical,light,strong] of thoughtNeeds){
    const fraction=Number.isFinite(values[key])&&caps[key]>0?values[key]/caps[key]:1;
    const prior=seen.get(key);
    if(fraction>low+.08){seen.delete(key);continue;}
    const level=fraction<=critical?2:fraction<=low?1:0;
    if(!level||prior&&now-prior.at<(level>prior.level?6200:52000))continue;
    eligible.push({key,priority:level*3+(1-fraction)+(key==='hp'?.16:0),level,lines:level===2?strong:light});
   }
   if(row?.end>now||now<nextNeedsAt||!eligible.length)return null;
   eligible.sort((a,b)=>b.priority-a.priority);
   const {key,level,lines}=eligible[0];seen.set(key,{at:now,level});nextNeedsAt=now+2200;
   return emit(actor,choose(key+':'+level,lines),now);
  }
 };
}
const npcThoughts=new WeakMap();
export function considerRealmNpcThought(n,now,realm,caps,meal=null){
 if(!n||typeof n.id!=='string'||n.hp<=0)return null;
 let state=npcThoughts.get(n);
 if(state&&now<state[meal?'nextMeal':'next'])return null;
 if(!state){
  const pace=[...n.id].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0)%1100;
  npcThoughts.set(n,state={next:0,nextMeal:0,period:1800+pace,thoughts:null});
 }
 state[meal?'nextMeal':'next']=now+state.period;
 const limits=caps(realm,n);
 const values=meal?{hp:n.hp,stamina:n.stamina,mana:n.mana,
  food:meal.food?n.food:Math.min(n.food,limits.food*.60),water:meal.water?n.water:Math.min(n.water,limits.water*.60)}:n;
 if(!state.thoughts){
  if(!thoughtNeeds.some(([k,warning])=>values[k]<=limits[k]*warning))return null;
  state.thoughts=createRealmThoughts();
 }
 return state.thoughts.observe(n.id,n.id,values,limits,now);
}

export function createRealmSpeechOverlay(layer){
 let rows=[],groups=new Map();
 function receive(payload,now){
  if(!Array.isArray(payload))return;
  const prior=new Map(rows.map(q=>[q.id,q]));
  rows=payload.slice(-40).flatMap(q=>{
   if(!q||q.thought||!Number.isSafeInteger(q.id)||typeof q.speaker!=='string'||typeof q.text!=='string'||
      !Number.isFinite(q.hold)||!Number.isFinite(q.end)||q.end<=0)return [];
   const previous=prior.get(q.id);
   return [previous?{...previous,text:q.text}:{...q,hold:now+q.hold,end:now+q.end}];
  });
 }
 return {
  active:()=>!!(rows.length||groups.size),
  receive,
  clear(){rows=[];groups.clear();layer.replaceChildren();},
  hideThoughts(){
   for(const [id,g] of groups){
    for(const [key,b] of g.bubbles)if(typeof key==='string'&&key.startsWith('thought:')){
     b.remove();g.bubbles.delete(key);
    }
    if(!g.bubbles.size){g.stack.remove();groups.delete(id);}
   }
  },
  frame(now,project,width,height,thought=null){
   if(!rows.length&&!groups.size&&!thought)return;
   rows=rows.filter(q=>q.end>now);
   const current=new Map();
   for(const q of rows){let row=current.get(q.speaker);if(!row)current.set(q.speaker,row=[]);row.push(q);}
   if(thought?.thought&&thought.end>now){
    let mine=current.get(thought.speaker);if(!mine)current.set(thought.speaker,mine=[]);mine.push(thought);
   }
   for(const [id,g] of groups)if(!current.has(id)){g.stack.remove();groups.delete(id);}
   for(const [id,list] of current){
    const p=project(id,list.some(q=>q.thought));if(!p){
     const g=groups.get(id);if(g)g.stack.hidden=true;
     continue;
    }
    let g=groups.get(id);
    if(!g){
     const stack=layer.ownerDocument.createElement('div');stack.className='speech-stack';stack.dir='auto';
     layer.append(stack);g={stack,bubbles:new Map()};groups.set(id,g);
    }
    g.stack.hidden=false;
    const max= Math.min(120,width*.34);
    g.stack.style.left=Math.round(Math.max(max,Math.min(width-max,p.x)))+'px';
    g.stack.style.top=Math.round(Math.max(24,Math.min(height-16,p.y)))+'px';
    g.stack.classList.toggle('speech-self-fp',!!p.firstPerson);
    const active=new Set(list.map(q=>q.id));
    for(const [key,b] of g.bubbles)if(!active.has(key)){b.remove();g.bubbles.delete(key);}
    for(const q of list){
     let b=g.bubbles.get(q.id);
     if(!b){
      b=layer.ownerDocument.createElement('div');b.className='speech-bubble '+(q.thought?'speech-thought':'speech-'+realmVoice(q.voice));b.dir='auto';b.textContent=q.text;
      if(q.thought){b.setAttribute('role','status');b.setAttribute('aria-label','Thought: '+q.text);}
      g.stack.append(b);g.bubbles.set(q.id,b);
     }
     if(b.textContent!==q.text)b.textContent=q.text;
     b.style.opacity=now<=q.hold?'1':String(Math.max(0,(q.end-now)/SPEECH_FADE_MS));
    }
   }
  }
 };
}

// Ordinary NPC chatter stays out of the transcript. The authority marks
// camp warnings, rally calls, and all-clears as reportable shouts.
export function createRealmTalkTranscript(){
 const ordered=[],byId=new Map();let lastPlayer=0;
 const compare=(a,b)=>a.order-b.order||Number(a.campCall)-Number(b.campCall)||(a.campCall?b.id-a.id:a.id-b.id);
 function locate(row){
  let lo=0,hi=ordered.length;
  while(lo<hi){const mid=(lo+hi)>>>1;if(compare(ordered[mid],row)<0)lo=mid+1;else hi=mid;}
  return lo;
 }
 return {
  get size(){return ordered.length;},
  at(i){return ordered.at(i);},
  index(id){return locate(byId.get(id)??{id,order:Math.max(0,id),campCall:false});},
  clear(){ordered.length=0;byId.clear();lastPlayer=0;},
  receive(payload,self,nameFor){
   let dirty=false;
   for(const q of payload??[]){
    const campCall=q?.campCall===true&&q.id<0&&q.voice==='shout';
    if(!q||q.thought||!Number.isSafeInteger(q.id)||q.id<=0&&!campCall||typeof q.speaker!=='string'||typeof q.text!=='string'||q.text.length>1000||!(q.end>0))continue;
    const clarity=Math.max(0,Math.min(100,Number.isFinite(q.clarity)?q.clarity:100));
    const prior=byId.get(q.id);
    if(prior){if(clarity>prior.clarity){prior.clarity=clarity;prior.text=q.text;dirty=true;}continue;}
    const mine=q.speaker===self;
    if(!campCall)lastPlayer=Math.max(lastPlayer,q.id);
    const row={id:q.id,order:campCall?lastPlayer:q.id,campCall,voice:realmVoice(q.voice),clarity,text:q.text,mine,name:mine?'You':(nameFor(q.speaker)??'Unknown voice')};
    if(!ordered.length||compare(ordered.at(-1),row)<0)ordered.push(row);else ordered.splice(locate(row),0,row);
    byId.set(row.id,row);dirty=true;
   }
   return dirty;
  }
 };
}
export function createRealmTalkFeed({panel,list,scroll,older,latest,empty}){
 const doc=list.ownerDocument,history=createRealmTalkTranscript(),page=80;
 let follow=true,start=0,end=0,firstVisible=null,renderPending=false,pendingPin=true;
 const collapsed=()=>panel.hidden||panel.hasAttribute('data-mobile-hud-collapsed');
 function update(pin=true){
  // Keep the complete spoken transcript while the HUD is folded, but
  // don't rebuild its 80 rows or read scroll geometry on every speech.
  if(collapsed()){renderPending=true;pendingPin=pin;return;}
  renderPending=false;
  const oldNodes=new Map([...list.children].map(el=>[Number(el.dataset.message),el]));
  const before=firstVisible&&oldNodes.get(firstVisible),offset=before?before.offsetTop-scroll.scrollTop:0;
  older.hidden=start<=0;latest.hidden=follow;empty.hidden=history.size>0;
  const contents=[];
  for(let i=start;i<end;i++){
   const row=history.at(i),el=oldNodes.get(row.id)??doc.createElement('li');
   if(!el.children.length){
    const label=doc.createElement('strong'),line=doc.createElement('span');line.dir='auto';el.append(label,line);
    el.dataset.message=String(row.id);el.className='nearby-'+row.voice+(row.mine?' nearby-mine':'');
   }
   const label=row.name+(row.voice==='talk'?'':' · '+REALM_VOICES[row.voice]);
   if(el.firstChild.textContent!==label)el.firstChild.textContent=label;
   if(el.lastChild.textContent!==row.text)el.lastChild.textContent=row.text;
   contents.push(el);
  }
  list.replaceChildren(...contents);
  if(follow&&pin)scroll.scrollTop=scroll.scrollHeight;
  else if(before?.isConnected)scroll.scrollTop=Math.max(0,before.offsetTop-offset);
 }
 function recent(){
  follow=true;end=history.size;start=Math.max(0,end-page);firstVisible=null;update();
 }
 function browse(direction){
  follow=false;start=Math.max(0,Math.min(history.size-1,start+direction*page));
  end=Math.min(history.size,start+page);firstVisible=history.at(start)?.id;update(false);
  scroll.scrollTop=direction<0?scroll.scrollHeight:0;
 }
 older.onclick=()=>browse(-1);
 latest.onclick=recent;
 scroll.addEventListener('scroll',()=>{
  if(collapsed())return;
  if(follow&&scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight>20)follow=false;
  if(!follow){
   const view=[...list.children].find(el=>el.offsetTop+el.offsetHeight>scroll.scrollTop+1);
   firstVisible=view?Number(view.dataset.message):history.at(start)?.id;
   latest.hidden=false;
  }
 },{passive:true});
 scroll.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='End'){e.preventDefault();recent();}
  if(e.key==='PageUp'&&scroll.scrollTop<=1&&start>0){e.preventDefault();browse(-1);}
  if(e.key==='PageDown'&&scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<2&&!follow){
   e.preventDefault();if(end<history.size)browse(1);else recent();
  }
 });
 // Flush just once when the player opens the dock. Desktop follow/scroll
 // and the full underlying history are unchanged.
 const flush=()=>{if(renderPending&&!collapsed())update(pendingPin);};
 if(typeof MutationObserver==='function')
  new MutationObserver(flush).observe(panel,{attributes:true,attributeFilter:['data-mobile-hud-collapsed','hidden']});
 // In history, the first/latest controls remain accessible without mounting thousands of nodes.
 return {
  show(on){panel.hidden=!on;if(on)flush();},
  clear(){history.clear();recent();},
  receive(payload,self,nameFor){
   if(!history.receive(payload,self,nameFor))return;
   if(follow)recent();
   else {
    const first=firstVisible??history.at(start)?.id;
    if(first)start=Math.max(0,Math.min(start,history.index(first)));
    end=Math.min(history.size,start+page);update(false);
   }
  }
 };
}
