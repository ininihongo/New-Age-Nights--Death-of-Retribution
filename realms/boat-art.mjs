import {boatSpec,boatPoint,seatPoint} from './boats.mjs';
export function drawBoatMesh(mesh,b,deck){
 const d=boatSpec(b);if(!d)return;
 const ring=[[-.5,0],[-.37,-.39],[-.12,-.5],[.25,-.47],[.5,0],[.25,.47],[-.12,.5],[-.37,.39]];
 const point=([u,v],factor,z)=>{const q=boatPoint(b,u*d.length*factor,v*d.width*factor);return [q.x,q.y,deck+z];};
 const inner=ring.map(q=>point(q,.90,.18)),outer=ring.map(q=>point(q,1,.23)),bottom=ring.map(q=>point(q,.73,-.24)),floor=ring.map(q=>point(q,.86,0));
 for(let i=0;i<ring.length;i++){
  const j=(i+1)%ring.length;
  mesh.quad(bottom[i],bottom[j],outer[j],outer[i],i%2?'#8d5b35':'#a26e42');
  mesh.quad(outer[i],outer[j],inner[j],inner[i],'#cf9b61');
  mesh.quad(inner[i],inner[j],floor[j],floor[i],'#75492d');
  mesh.tri([b.x,b.y,deck],floor[i],floor[j],i%2?'#9d7247':'#a98152');
 }
 for(let i=0;i<d.seats;i++){
  const q=seatPoint(b,i);
  mesh.box(q.x,q.y,deck+.13,.13,d.width*.72,.075,'#c3915b',b.angle);
 }
 if(Number.isInteger(b.rowSeat)&&b.rowSeat>=0&&b.rowSeat<d.seats){
  const center=seatPoint(b,b.rowSeat);for(const side of [-1,1]){const a=b.angle+side*(Math.PI*.5+(b.rowPhase??0)*.2),l=d.width*.72+.15;mesh.box(center.x+Math.cos(a)*l*.48,center.y+Math.sin(a)*l*.48,deck+.20,l,.045,.045,'#b18759',a);mesh.box(center.x+Math.cos(a)*l*.94,center.y+Math.sin(a)*l*.94,deck+.16,.26,.10,.046,'#bd956b',a);}
 }
 // Floorboards have separate seams; near the rowing seat are oarlocks.
 for(const v of [-1,1]){
  const q=boatPoint(b,-d.length*.23,v*d.width*.47);
  mesh.box(q.x,q.y,deck+.23,.13,.08,.12,'#4b4337',b.angle);
 }
}
export function drawBoatFlat(ctx,b,x,y,scale){
 const d=boatSpec(b);if(!d)return;
 ctx.save();ctx.translate(x,y);ctx.rotate(b.angle);
 const a=d.length*scale*.5,w=d.width*scale*.5;
 ctx.beginPath();ctx.moveTo(-a,0);ctx.lineTo(-a*.73,-w*.8);ctx.lineTo(-a*.25,-w);ctx.lineTo(a*.5,-w*.93);ctx.lineTo(a,0);ctx.lineTo(a*.5,w*.93);ctx.lineTo(-a*.25,w);ctx.lineTo(-a*.73,w*.8);ctx.closePath();
 ctx.fillStyle='#9b6b40';ctx.fill();ctx.strokeStyle='#593c27';ctx.lineWidth=Math.max(1,scale*.07);ctx.stroke();
 ctx.save();ctx.clip();ctx.strokeStyle='#704b31';ctx.lineWidth=Math.max(.6,scale*.025);for(let v=-w;v<w;v+=scale*.13){ctx.beginPath();ctx.moveTo(-a,v);ctx.lineTo(a,v);ctx.stroke();}
 for(let i=0;i<d.seats;i++){const p=d.seats===1?0:(i/(d.seats-1)-.5)*d.length*.72*scale;ctx.fillStyle='#c99a65';ctx.fillRect(p-scale*.055,-w*.74,scale*.11,w*1.48);}
 ctx.restore();ctx.restore();
}
