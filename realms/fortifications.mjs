// Settlement curtain-wall nav. This walkable layer is separate from ground
// collision: only the stair-foot route can put a defender on a wall.
export const FORT_WIDTH=1.10,FORT_DECK=1.08,FORT_STAIR_RUN=2.15,FORT_STAIR_WIDTH=.64,FORT_TOWER_DECK=1.72;
export const FORT_PROJECTS=Object.freeze({
 stair:{name:'Wall staircase',cost:{wood:3,stone:4},labor:9},
 gate:{name:'Gate',cost:{wood:5,ore:1},labor:9},
 woodGate:{name:'Wooden gate',material:'wood',cost:{wood:5,ore:1},labor:9},
 stoneGate:{name:'Stone gate',material:'stone',cost:{wood:5,stone:9,ore:2},labor:12},
 doubleGate:{name:'Double gate',cost:{wood:8,stone:3,ore:2},labor:14},
 tower:{name:'Guard tower',cost:{wood:9,stone:16},labor:25}
});

 // Defensive gates carry much more structure than one curtain-wall segment.
 // Upgrade older saves once while preserving the damage already taken.
export function fortGateMax(w){
 if(!w?.gate||w.civicPen||w.campPen||w.layer==='livestock-pen')return 0;
 const stone=w.kind==='stone';
 return (stone?360:260)+(w.gate.span==='double'&&!w.gate.pairedWith?100:0);
}
export function reinforceFortGate(w){
 const max=fortGateMax(w);
 if(!max||w.gate.hpVersion===1)return;
 const previous=w.hpMax??(w.generated?(w.kind==='stone'?85:45):w.gate.dx!=null||w.warCamp?65:w.kind==='stone'?115:85);
 w.hp=w.hp==null?max:Math.round(max*Math.max(0,Math.min(1,w.hp/previous)));
 w.hpMax=max;
 w.gate.hpVersion=1;
}

const fortGridWidth=4,fortGridKey=(x,y)=>Math.floor(x/fortGridWidth)+','+Math.floor(y/fortGridWidth);
const fortIndexCache=new WeakMap();
export function fortWallBasis(w){
 if(!w?.a||!w?.b)return null;
 const {a,b}=w,dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 if(!(length>.05))return null;
 return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,ux:dx/length,uy:dy/length,nx:-dy/length,ny:dx/length,length};
}
export function fortStair(w,side=w?.stair?.side??1){
 const b=fortWallBasis(w);if(!b)return null;
 const at=(d,ratio)=>({x:b.x+side*b.nx*d,y:b.y+side*b.ny*d,ratio,wall:w.id});
 return {foot:at(FORT_STAIR_RUN,0),lip:at(FORT_WIDTH*.46,1),top:at(0,1),angle:Math.atan2(b.uy,b.ux),side};
}
export function fortWorldIndex(s){
 let c=fortIndexCache.get(s),walls=s.walls;
 if(c&&c.rev===s.mapRevision&&c.walls===walls)return c;
 c={rev:s.mapRevision,walls,grid:new Map(),byFlag:new Map()};
 for(const w of Object.values(walls??{})){
  if(!w.walkable||w.hp===0||!w.a||!w.b)continue;
  for(let y=Math.floor((Math.min(w.a.y,w.b.y)-2.4)/fortGridWidth);y<=Math.floor((Math.max(w.a.y,w.b.y)+2.4)/fortGridWidth);y++)
   for(let x=Math.floor((Math.min(w.a.x,w.b.x)-2.4)/fortGridWidth);x<=Math.floor((Math.max(w.a.x,w.b.x)+2.4)/fortGridWidth);x++){
    const id=x+','+y;if(!c.grid.has(id))c.grid.set(id,[]);c.grid.get(id).push(w);
   }
  if(!c.byFlag.has(w.flag))c.byFlag.set(w.flag,[]);
  c.byFlag.get(w.flag).push(w);
 }
 fortIndexCache.set(s,c);return c;
}
const NO_FORT_WALLS=Object.freeze([]);
export const nearbyFortWalls=(s,x,y)=>fortWorldIndex(s).grid.get(fortGridKey(x,y))??NO_FORT_WALLS;
// The projection axes depend only on endpoint coordinates, never gate state.
const segmentBasisMemo=new WeakMap();
export function fortSegmentGap(w,x,y){
 if(!w?.a||!w?.b)return Infinity;
 const ax=w.a.x,ay=w.a.y,bx=w.b.x,by=w.b.y;
 let old=segmentBasisMemo.get(w);
 if(!old||!Object.is(old.ax,ax)||!Object.is(old.ay,ay)||!Object.is(old.bx,bx)||!Object.is(old.by,by)){
  old={ax,ay,bx,by,basis:fortWallBasis(w)};
  segmentBasisMemo.set(w,old);
 }
 const b=old.basis;if(!b)return Infinity;
 const dx=x-b.x,dy=y-b.y,z=Math.max(0,Math.abs(b.ux*dx+b.uy*dy)-b.length*.5);
 return Math.hypot(z,b.nx*dx+b.ny*dy);
}
export function pickFortWall(s,x,y,tolerance=.85){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 // Include earlier walls for retrofit; placement is infrequent, unlike nav.
 return Object.values(s.walls??{}).reduce((best,w)=>{
  const d=fortSegmentGap(w,x,y);
  return d<tolerance&&w.hp!==0&&(!best||d<best.d)?{w,d}:best;
 },null)?.w??null;
}
const fortPointGap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function fortDeckRoute(s,w,level,prefer=null,start=null,max=160){
 if(!w?.walkable)return null;
 const queue=[w],seen=new Map([[w.id,null]]);let stair=null,score=Infinity;
 for(let n=0;n<queue.length&&n<max;n++){
  const cur=queue[n],rise=level(cur);
  if(start&&cur.id===start)break;
  if(!start&&cur.stair){
   const q=n+(prefer?fortPointGap(fortStair(cur).foot,prefer)*1.35:0);
   if(q<score){stair=cur;score=q;}
  }
  for(const end of [cur.a,cur.b])for(const other of nearbyFortWalls(s,end.x,end.y)){
   if(other.flag!==w.flag||seen.has(other.id)||Math.min(fortPointGap(end,other.a),fortPointGap(end,other.b))>.20||
      Math.abs(rise-level(other))>.43)continue;
   seen.set(other.id,cur.id);queue.push(other);
  }
 }
 const id=start??stair?.id;
 if(!id||!seen.has(id))return null;
 const route=[];for(let t=id;t;t=seen.get(t))route.push(s.walls[t]);
 for(let i=0;i<route.length-1;i++){
  const a=route[i],b=route[i+1];if(!a||!b)return null;
 }
 return route;
}
export function fortJoint(a,b){
 const p=[a.a,a.b].flatMap(u=>[b.a,b.b].map(v=>({u,v,d:fortPointGap(u,v)}))).sort((p,q)=>p.d-q.d)[0];
 return {x:(p.u.x+p.v.x)*.5,y:(p.u.y+p.v.y)*.5};
}
