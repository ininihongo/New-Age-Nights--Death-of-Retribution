import {hexKey,hexCenter,hexCorners,hexesOverRect,terrainHex,TERRAIN_HEX_RADIUS} from './hex-grid.mjs';
import {SIDE} from './world.mjs';

const HEX=TERRAIN_HEX_RADIUS, ROOT3=Math.sqrt(3), W=HEX*ROOT3/2, E=1e-9, FULL=(1<<SIDE)-1;

// The existing explored bitmap is still the compact saved chart and
// multiplayer broad phase. A visual hex is shown only when *all* of the
// old chart it covers was explored, so upgrading cannot expose new land.
export function chartedSquare(p,x,y){
 const cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE);
 return !!(p?.vision?.[cx+','+cy]?.[y-cy*SIDE]&(1<<(x-cx*SIDE)));
}
function chartedInterior(p,x,y){
 const cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE),i=x-cx*SIDE,j=y-cy*SIDE;
 if(i>0&&i<SIDE-1&&j>0&&j<SIDE-1){
  const rows=p?.vision?.[cx+','+cy],mask=7<<(i-1);
  return !!rows&&(rows[j-1]&rows[j]&rows[j+1]&mask)===mask;
 }
 for(let v=y-1;v<=y+1;v++)for(let u=x-1;u<=x+1;u++)if(!chartedSquare(p,u,v))return false;
 return true;
}
// Separating axes for a pointy hex and a unit square. Merely touching at
// an edge is not overlap; ignore numerically coincident intersections.
export function chartHexOverlapsSquare(cx,cy,x,y){
 const dx=Math.abs(cx-x-.5),dy=Math.abs(cy-y-.5);
 return dx<W+.5-E&&dy<HEX+.5-E&&dx+ROOT3*dy<2*W+(.5+.5*ROOT3)-E;
}
function chartedCenter(p,cx,cy){
 for(let y=Math.floor(cy-HEX+E);y<=Math.floor(cy+HEX-E);y++)
  for(let x=Math.floor(cx-W+E);x<=Math.floor(cx+W-E);x++)
   if(chartHexOverlapsSquare(cx,cy,x,y)&&!chartedSquare(p,x,y))return false;
 return true;
}
export function chartedHex(p,q,r){
 const c=hexCenter(q,r,HEX);
 return chartedCenter(p,c.x,c.y);
}
export function chartedWorld(p,x,y){
 const u=Math.floor(x),v=Math.floor(y);
 if(!chartedSquare(p,u,v))return false;
 if(chartedInterior(p,u,v))return true;
 return chartedHex(p,...terrainHex(x,y));
}
export function chartedHexesInSquare(p,x,y){
 if(!chartedSquare(p,x,y))return [];
 if(chartedInterior(p,x,y))return null;
 return [...hexesOverRect(x,y,x+1,y+1,HEX)]
  .filter(h=>chartHexOverlapsSquare(h.x,h.y,x,y)&&chartedCenter(p,h.x,h.y))
  .map(h=>({...h,corners:hexCorners(h.q,h.r,HEX)}));
}
// Coalesce fully charted interiors into row rectangles. Only near the
// exploration frontier do we add six-sided pieces, each once per path.
export function appendExplorationHexPath(path,p,{x0,x1,y0,y1},X,Y){
 const tiles=new Set();
 for(let cy=Math.floor(y0/SIDE);cy<=Math.floor(y1/SIDE);cy++)for(let cx=Math.floor(x0/SIDE);cx<=Math.floor(x1/SIDE);cx++){
  const rows=p?.vision?.[cx+','+cy];
  if(!rows?.some(Boolean))continue;
  const sx=cx*SIDE,sy=cy*SIDE,left=Math.max(x0,sx),right=Math.min(x1,sx+SIDE-1);
  const top=Math.max(y0,sy),bottom=Math.min(y1,sy+SIDE-1);
  const full=rows.length===SIDE&&rows.filter(v=>(v&FULL)===FULL).length===SIDE;
  if(full){
   const west=p.vision[(cx-1)+','+cy],east=p.vision[(cx+1)+','+cy];
   const north=p.vision[cx+','+(cy-1)],south=p.vision[cx+','+(cy+1)];
   if(north?.[SIDE-1]===FULL&&south?.[0]===FULL&&west?.length===SIDE&&east?.length===SIDE&&west.filter(v=>v&1<<(SIDE-1)).length===SIDE&&east.filter(v=>v&1).length===SIDE&&
      chartedSquare(p,sx-1,sy-1)&&chartedSquare(p,sx+SIDE,sy-1)&&
      chartedSquare(p,sx-1,sy+SIDE)&&chartedSquare(p,sx+SIDE,sy+SIDE)){
    // The whole charted neighborhood is safe. Far zoom needs one path
    // rectangle per filled legacy block rather than one check per cell.
    path.rect(X(left),Y(top),X(right+1)-X(left),Y(bottom+1)-Y(top));continue;
   }
  }
  for(let y=top;y<=bottom;y++){
   if(!rows[y-sy])continue;
   let first=null;
   for(let x=left;x<=right+1;x++){
    const edge=x<=right?chartedHexesInSquare(p,x,y):[];
    if(edge===null){first??=x;continue;}
    if(first!==null){path.rect(X(first),Y(y),X(x)-X(first),Y(y+1)-Y(y));first=null;}
    for(const {q,r,corners} of edge){
     const id=hexKey(q,r);if(tiles.has(id))continue;tiles.add(id);
     corners.forEach((v,i)=>i?path.lineTo(X(v.x),Y(v.y)):path.moveTo(X(v.x),Y(v.y)));
     path.closePath();
    }
   }
  }
 }
 return path;
}

// Square snowfall records retain their original melt counters, but the
// settled drifts they author belong to the illustrated terrain hexes.
export function* settledSnowHexes(x,y,amount){
 if(!(amount>0))return;
 const scale=Math.min(.98,.60+Math.sqrt(amount)*.10);
 const rank=h=>(h.x-x-.5)**2+(h.y-y-.5)**2;
 const local=[...hexesOverRect(x,y,x+1,y+1,HEX)].filter(h=>h.x>=x&&h.x<x+1&&h.y>=y&&h.y<y+1)
  .sort((a,b)=>rank(a)-rank(b)||a.q-b.q||a.r-b.r);
 for(const h of local.slice(0,Math.ceil(amount/4))){
  const key=hexKey(h.q,h.r);
  yield {...h,key,corners:hexCorners(h.q,h.r,HEX).map(v=>({
   x:h.x+(v.x-h.x)*scale,y:h.y+(v.y-h.y)*scale
  }))};
 }
}
