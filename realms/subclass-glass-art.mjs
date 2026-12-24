// Materialized chandelier and shard silhouettes. Falling fixture height
// is the authoritative physical lift rather than a decorative animation.
import {facets,frame} from './frontier-art.mjs';
const TAU=2*Math.PI;
const GLASS=['#78a8bf','#b1dce6','#e1f5f8'];
export function addGlassChandelier(mesh,d,h){
 const f=facets(mesh,frame(d.x,d.y,h+d.lift),.86);
 f.gem(0,0,.1,.12,.12,.4,GLASS[1],6);
 for(let i=0;i<6;i++){
  const a=i*TAU/6,x=Math.cos(a)*.55,y=Math.sin(a)*.55;
  f.rod([0,0,.08],[x,y,.18],.04,.024,GLASS[0],5);
  f.gem(x,y,.02,.12,.12,.27,GLASS[i%3],5);
 }
 f.gem(0,0,-.14,.25,.25,.14,GLASS[2],7);
}
export function addGlassShards(mesh,d,h){
 const f=facets(mesh,frame(d.x,d.y,h),.86);
 for(let i=0;i<7;i++){const a=i*2.39,r=.04+i*.045;
  f.gem(Math.cos(a)*r,Math.sin(a)*r,.05+(i%3)*.022,.08,.05,.10+i%3*.02,GLASS[i%3],4,a);}
}
function poly(ctx,pts,col){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=col;ctx.fill();}
export function drawGlassChandelier(ctx,d,X,Y,z){
 const x=X(d.x),base=Y(d.y),y=base-d.lift*z*.68;ctx.save();
 ctx.fillStyle='#283a4560';ctx.beginPath();ctx.ellipse(x,base,z*.34,z*.18,0,0,TAU);ctx.fill();
 ctx.strokeStyle=GLASS[0];ctx.lineWidth=Math.max(1,z*.05);
 for(let i=0;i<6;i++){const a=i*TAU/6,u=Math.cos(a)*z*.55,v=Math.sin(a)*z*.22;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+u,y+v);ctx.stroke();
  poly(ctx,[[x+u-z*.09,y+v],[x+u,y+v-z*.16],[x+u+z*.09,y+v],[x+u,y+v+z*.13]],GLASS[i%3]);
 }
 poly(ctx,[[x-z*.12,y],[x,y-z*.35],[x+z*.12,y],[x,y+z*.16]],GLASS[2]);ctx.restore();
}
export function drawGlassShards(ctx,d,X,Y,z){
 const x=X(d.x),y=Y(d.y);ctx.save();
 for(let i=0;i<7;i++){const a=i*2.39,r=(.04+i*.045)*z,u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.72;
  poly(ctx,[[u-z*.055,v],[u+z*.06,v-z*(.07+i%3*.035)],[u+z*.025,v+z*.04]],GLASS[i%3]);}
 ctx.restore();
}
