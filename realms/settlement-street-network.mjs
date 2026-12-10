/** New human settlements grow a connected street graph from their existing hub.
 * The simulation owns terrain/grade policy and commits roads, not this planner.
 * Coordinates returned here are integer road cells, never building placement. */
import {curvingTrail,hash} from './world.mjs';

const turn=Math.PI/2;
const key=p=>p.x+','+p.y;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const cell=p=>({x:Math.floor(p.x),y:Math.floor(p.y)});
const middle=p=>({x:p.x+.5,y:p.y+.5});
const point=(p,a,d,offset=0)=>({x:Math.round(p.x+Math.cos(a)*d-Math.sin(a)*offset),y:Math.round(p.y+Math.sin(a)*d+Math.cos(a)*offset)});
const edge=(a,b)=>key(a)<key(b)?key(a)+'/'+key(b):key(b)+'/'+key(a);
const int=(n,x)=>Number.isFinite(n)?Math.floor(n):x;
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const direction=(a,b)=>{const d=gap(a,b)||1;return {dx:(b.x-a.x)/d,dy:(b.y-a.y)/d};};
const clamp=(q,a,b)=>Math.min(b,Math.max(a,q));

// A rasterized spline occasionally revisits a cell near a very tight bend.
// Erase that internal backtrack, retaining only genuine graph loops made by
// joining two separate existing arms.
function line(points){
 const result=[],index=new Map();
 for(const p of curvingTrail(points.map(middle))){
  const k=key(p);
  if(index.has(k)){
   while(result.length>index.get(k)+1)index.delete(key(result.pop()));
  }else{index.set(k,result.length);result.push(p);}
 }
 return result;
}

/**
 * Stage 0 extends an already paved hub; there is no all-or-nothing ring.
 * Further stages grow existing outlets. If terrain interrupts a long arm,
 * keep a useful connected prefix instead of plotting streets in isolation.
 * A returned path begins on an existing anchor or an earlier returned path.
 * `maxTiles` counts newly added cells, not previously linked junctions.
 */
export function planSettlementStreets({center,seed,stage=0,approaches=[],open,grade,maxTiles,maxChecks=420}={}){
 if(!valid(center)||typeof open!=='function'||typeof grade!=='function')return {paths:[],approaches:[]};
 center=cell(center);stage=clamp(int(stage,0),0,4);
 const size=clamp(int(maxTiles,stage?74:122),0,150),cap=clamp(int(maxChecks,420),0,640);
 const rolls=s=>hash(seed??0,center.x,center.y,186071+stage*100+s);
 const mapped=new Map(),grades=new Map(),nodes=new Map(),edges=new Set(),paths=[];
 let checks=0,added=0;
 function canOpen(p){
  const k=key(p);
  if(!mapped.has(k)){
   if(checks>=cap)return false;
   checks++;mapped.set(k,!!open(p.x,p.y));
  }
  return mapped.get(k);
 }
 function canStep(a,b){
  if(Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))!==1)return false;
  const k=edge(a,b);
  if(!grades.has(k))grades.set(k,!!grade(a,b));
  return grades.get(k);
 }
 function crossing(a,b){
  if(a.x===b.x||a.y===b.y)return false;
  return edges.has(edge({x:a.x,y:b.y},{x:b.x,y:a.y}));
 }
 function usable(way,join=false){
  if(way.length<2||!nodes.has(key(way[0])))return [];
  const good=[way[0]];
  for(let i=1;i<way.length;i++){
   const a=way[i-1],b=way[i],k=key(b);
   if(!canOpen(b)||!canStep(a,b)||crossing(a,b)||(nodes.has(k)&&(!join||i<way.length-1)))break;
   good.push(b);
  }
  return good;
 }
 function accept(path){
  const count=path.reduce((n,p)=>n+Number(!nodes.has(key(p))),0);
  if(path.length<2||!count||added+count>size)return false;
  added+=count;paths.push(path);
  for(let i=0;i<path.length;i++){
   nodes.set(key(path[i]),path[i]);
   if(i)edges.add(edge(path[i-1],path[i]));
  }
  return true;
 }
 function arm(start,angle,length,bend,salt,min=6){
  let best=[];
  for(const [turns,offset] of [[0,bend],[0,-bend],[.30,bend*.75],[-.30,bend*.75],[0,0]]){
   const a=angle+turns*(rolls(salt)>.5?1:-1);
   const end=point(start,a,length,offset*.8),mid=point(start,a,length*.66,offset);
   const candidate=usable(line([start,point(start,a,length*.29,offset*.20),mid,end]));
   if(gap(start,candidate.at(-1)??start)>gap(start,best.at(-1)??start)+.3)best=candidate;
   if(candidate.length>5&&gap(candidate.at(-1),end)<.1){best=candidate;break;}
  }
  if(!best.length||gap(start,best.at(-1))<min||!accept(best))return null;
  return {line:best,end:{...best.at(-1),...direction(start,best.at(-1))},angle};
 }
 function closeLoop(a,b,wide=false){
  for(const [left,right] of [[.84,.84],[.96,.92],[.73,.93],[.93,.73],[.77,.78]]){
   const first=a.line[Math.round((a.line.length-1)*left)],last=b.line[Math.round((b.line.length-1)*right)];
   const between=gap(first,last);
   if(between<(wide?11:10)||between>(wide?40:31))continue;
   const midpoint={x:(first.x+last.x)/2,y:(first.y+last.y)/2},outward=direction(center,midpoint);
   for(const bow of [between*.24,between*.34,between*.14]){
    const excursion={x:Math.round(midpoint.x+outward.dx*bow),y:Math.round(midpoint.y+outward.dy*bow)};
    const track=line([first,excursion,last]),good=usable(track,true);
    if(track.length!==good.length||good.length<7)continue;
    // A branch opening into one parallel carriageway is not a city block.
    if(good.slice(2,-2).some(p=>gap(p,center)<(wide?10:7)))continue;
    if(accept(good))return true;
   }
  }
  return false;
 }
 const ends=[],spokes=[];
 if(!stage||!approaches.length){
  if(!canOpen(center))return {paths,approaches:[]};
  nodes.set(key(center),center);
  const rotation=(int(rolls(1)*4,0))*turn+(rolls(3)-.5)*.23;
  const style=rolls(2),order=style<.33?[0,1,3,2]:style<.66?[0,2,1,3]:[0,3,1,2];
  for(const i of order){
   const dir=rotation+i*turn;
   const distance=12+Math.floor(rolls(4+i)*5);
   const bend=(rolls(9+i)<.5?-1:1)*(2+Math.floor(rolls(16+i)*3));
   const found=arm(center,dir,distance,bend,27+i);
   if(found){spokes.push(found);ends.push(found.end);}
   if(spokes.length>=3&&style<.58)break;
  }
 }else{
  const outlets=approaches.filter(valid).slice(0,12).map(p=>({...cell(p),dx:p.dx,dy:p.dy})).filter(canOpen);
  for(const p of outlets)nodes.set(key(p),p);
  const order=outlets.map((p,i)=>({p,i,n:rolls(29+i)})).sort((a,b)=>a.n-b.n).slice(0,stage===1?2:3);
  const expanded=new Map();
  for(const {p,i} of order){
   const aim=Number.isFinite(p.dx+p.dy)?Math.atan2(p.dy,p.dx):Math.atan2(p.y-center.y,p.x-center.x);
   const bend=(rolls(41+i)<.5?-1:1)*(2+Math.floor(rolls(52+i)*3));
   const found=arm(p,aim+(rolls(62+i)-.5)*.45,11+Math.floor(rolls(70+i)*6)+stage,bend,21+i);
   if(found){expanded.set(key(p),found.end);spokes.push(found);}
  }
  for(const p of outlets)ends.push(expanded.get(key(p))??p);
 }
 if(spokes.length>1){
  const candidates=[];
  for(let i=0;i<spokes.length;i++)for(let j=0;j<i;j++){
   const a=spokes[i],b=spokes[j],dot=a.end.dx*b.end.dx+a.end.dy*b.end.dy;
   if(dot>-.62&&dot<.58)candidates.push({a,b,r:rolls(72+i*4+j)});
  }
  candidates.sort((a,b)=>a.r-b.r);
  for(const pair of candidates)if(closeLoop(pair.a,pair.b,stage>0))break;
 }
 // Secondary streets leave a full interval of roadside building lots
 // before branching. Try both sides; in a pass the viable side wins.
 let branches=0;
 for(const [i,spoke] of spokes.entries()){
  const side=rolls(85+i)>.5?1:-1;
  const home=spoke.line[Math.round((spoke.line.length-1)*.77)];
  if(!home||gap(home,center)<7)continue;
  for(const sign of [side,-side]){
   const found=arm(home,spoke.angle+sign*(turn*.84),7+Math.floor(rolls(89+i)*4),sign*1.4,93+i,5);
   if(found){ends.push(found.end);branches++;break;}
  }
  if(branches>=(stage?2:2+Number(rolls(96)>.65)))break;
 }
 const unique=new Map();
 for(const p of ends)unique.set(key(p),p);
 return {paths,approaches:[...unique.values()].slice(0,12)};
}
