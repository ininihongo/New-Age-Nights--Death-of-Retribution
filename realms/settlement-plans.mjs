// A seed controls founding scale, local street choices, and development,
// not only a town's name. These plans never regenerate existing lots.
import {hash,cellKey} from './world.mjs';

const DECKS={
 hamlet:{civic:['store','gatherer','builder'],housing:['tent','house','hovel','house','tent','hovel'],trade:['lumber','loomhouse','farmstead'],width:11,pop:9},
 village:{civic:['store','gatherer','market','builder'],housing:['home','house','home','house','tent','house','house','home','hovel','house','home'],trade:['lumber','farmstead','joinery','loomhouse','gristmill','pottery','smith'],width:18,pop:16},
 town:{civic:['store','gatherer','market','builder','barracks','smith','gatherer','posthouse'],housing:['home','house','home','house','home','house','home','house','home','house','home','house','home','house','home','house','home'],trade:['lumber','bloomery','mine','joinery','bank','gristmill','bakehouse','dyehouse','tannery','range','farmstead','school'],width:27,pop:27},
 city:{civic:['store','gatherer','market','builder','barracks','smith','gatherer','range','bank','store','market','posthouse'],housing:[...Array.from({length:11},()=>['home','house']).flat(),'home'],trade:['lumber','bloomery','mine','joinery','glassworks','university','bank','gristmill','bakehouse','dyehouse','tannery','loomhouse','farmstead','school'],width:34,pop:40}
};
const named={
 timber:['lumber','joinery','loomhouse','tannery'],grain:['farmstead','gristmill','bakehouse','loomhouse'],
 forge:['mine','bloomery','smith','glassworks'],commerce:['market','tavern','bank','pottery']
};
export function settlementBlueprint(seed,q,{wide=false}={}){
 const x=Math.floor(q.x),y=Math.floor(q.y),roll=(salt)=>hash(seed,x,y,salt);
 const size=q.kind==='city'?'city':q.kind==='town'?'town':q.stage==='founding'||['camp','farm'].includes(q.kind)||q.stage==='growing'&&roll(1440)<.72?'hamlet':'village';
 const grid=['spine','fork','crossroads','terraces'],plan=grid[Math.floor(roll(1441)*grid.length)],orientation=Math.floor(roll(1442)*4);
 const styles=Object.keys(named),specialty=styles[Math.floor(roll(1443)*styles.length)];
 const deck=DECKS[size],vary=Math.floor(roll(1444)*4)-1;
 const housing=deck.housing.slice(0,Math.max(3,deck.housing.length+Math.min(0,vary)));
 if(vary>0&&size!=='hamlet')housing.push(...Array(vary).fill('house'));
 const ranked=[...deck.trade].sort((a,b)=>Number(named[specialty].includes(b))-Number(named[specialty].includes(a))||
  roll(1450+deck.trade.indexOf(a))-roll(1450+deck.trade.indexOf(b)));
 const tradeCount={hamlet:0,village:2,town:5,city:8}[size]+(size==='hamlet'?Number(roll(1445)<.32):Math.max(0,vary));
 const stockScale=.85+roll(1446)*.4,offset=Math.floor(roll(1447)*3);
 // Homes and staples come first; tavern lots are only used if a real supply check passes.
 const types=[...deck.civic.slice(0,2),housing[0],...deck.civic.slice(2,4),...housing.slice(1,4)];
 if(size!=='hamlet'||deck.pop>=6)types.push('tavern');
 if(!types.includes('farmstead'))types.push('farmstead');
 const later=[...deck.civic.slice(4),...ranked.slice(0,tradeCount).filter(k=>k!=='farmstead')];
 for(const [i,type] of housing.slice(4).entries()){types.push(type);if(later.length&&i%2===0)types.push(later.shift());}
 types.push(...later);
 const inProgress=({hamlet:['lumber','house','market'],village:['house','house','loomhouse'],town:['home','house','bloomery'],city:['home','house','school']})[size];
 const openingProjects=[...inProgress.slice(offset),...inProgress.slice(0,offset)].slice(0,size==='hamlet'&&q.stage==='founding'?2:1);
 return {version:1,size,plan,orientation,specialty,width:wide?Math.round((deck.width+vary)*1.24):deck.width+vary,...(wide?{wideLots:1}:{}),pop:deck.pop+vary,stockScale,types,openingProjects,
  fortified:size==='city'||size==='town'&&(q.stage!=='growing'||roll(1448)<.36)};
}
export function civicParcelMask(t,lots,step=2){
 const cells=new Set,put=(x,y,r)=>{
  for(let v=Math.floor((y-r)/step);v<=Math.floor((y+r)/step);v++)for(let u=Math.floor((x-r)/step);u<=Math.floor((x+r)/step);u++)
   if(Math.hypot((u+.5)*step-x,(v+.5)*step-y)<=r)cells.add(cellKey(u,v));
 };
 const pad=(t.urbanProfile?.size==='city'?4.75:3.95)+(t.urbanProfile?.wideLots===1?.70:0);
 put(t.x,t.y,pad+2);
 for(const b of lots){
  const span=Math.hypot(b.x-t.x,b.y-t.y),n=Math.max(1,Math.ceil(span/(step*.74)));
  for(let j=1;j<n;j++)put(t.x+(b.x-t.x)*j/n,t.y+(b.y-t.y)*j/n,pad*.74);
  put(b.x,b.y,b.radius+pad);
 }
 // The roads surrounding a surveyed block are part of the district. Put
 // the perimeter outside them instead of threading gates through the loop.
 for(const block of t.urbanProfile?.blocks??[])for(const q of block.outline)put(q.x,q.y,Math.max(2.8,pad*.72));
 // Infill only enclosed gaps: open valleys and recesses retain their
 // original shape instead of getting buried in nested circular curtains.
 const points=[...cells].map(k=>k.split(',').map(Number));
 const west=Math.min(...points.map(p=>p[0]))-1,east=Math.max(...points.map(p=>p[0]))+1;
 const north=Math.min(...points.map(p=>p[1]))-1,south=Math.max(...points.map(p=>p[1]))+1;
 const sea=new Set([cellKey(west,north)]),todo=[[west,north]],dirs=[[-1,0],[1,0],[0,-1],[0,1]];
 for(let i=0;i<todo.length;i++)for(const [du,dv] of dirs){
  const u=todo[i][0]+du,v=todo[i][1]+dv,key=cellKey(u,v);
  if(u>=west&&u<=east&&v>=north&&v<=south&&!cells.has(key)&&!sea.has(key)){sea.add(key);todo.push([u,v]);}
 }
 for(let v=north+1;v<south;v++)for(let u=west+1;u<east;u++){
  const k=cellKey(u,v);if(!sea.has(k))cells.add(k);
 }
 const edges=[];
 for(const k of cells){
  const [u,v]=k.split(',').map(Number),x=u*step,y=v*step;
  for(const [du,dv,a,b] of [
   [-1,0,{x,y},{x,y:y+step}],[1,0,{x:x+step,y},{x:x+step,y:y+step}],
   [0,-1,{x,y},{x:x+step,y}],[0,1,{x,y:y+step},{x:x+step,y:y+step}]
  ])if(!cells.has(cellKey(u+du,v+dv)))edges.push({a,b,nx:du,ny:dv});
 }
 return {cells,edges,step,bounds:{left:(west+1)*step,right:east*step,top:(north+1)*step,bottom:south*step}};
}

