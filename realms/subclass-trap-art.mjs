// Render only per-viewer trap rows. No normal renderer ever reads raw hidden
// trap state. Geometry is anchored to the real trigger radius.
const TAU=2*Math.PI;
const range=t=>Math.max(.25,Math.min(6,t.radius??1));
const glyph=t=>['glyph','blastGlyph','healGlyph'].includes(t.kind);
const hue=t=>t.kind==='healGlyph'?'#80b8a0':t.kind==='blastGlyph'?'#ce764e':t.kind==='freeze'?'#83cada':'#c6b5dc';
function polar(t,i,n,scale=1){const a=i*TAU/n,r=range(t)*scale;return [t.x+Math.cos(a)*r,t.y+Math.sin(a)*r];}
function spikePoints(t){const out=[];const r=range(t),n=Math.max(1,Math.min(12,Math.ceil(r*5)));
 for(let i=0;i<n;i++)out.push(polar(t,i,n,.65));
 out.push([t.x,t.y]);return out;
}
export function drawClassicSubclassTrap(ctx,t,X,Y,z){
 const x=X(t.x),y=Y(t.y),r=range(t)*z;
 ctx.save();
 const path=arr=>{ctx.beginPath();for(let i=0;i<arr.length;i++){const [u,v]=arr[i];if(i)ctx.lineTo(X(u),Y(v));else ctx.moveTo(X(u),Y(v));}};
 if(t.kind==='rope'){
  const h=(t.anchorHeight??1.35)*z;ctx.strokeStyle='#b39564';ctx.lineWidth=Math.max(1,z*.06);ctx.beginPath();ctx.moveTo(X(t.a.x),Y(t.a.y)-h);ctx.lineTo(X(t.b.x),Y(t.b.y)-h);ctx.stroke();
  for(const a of [t.a,t.b]){ctx.fillStyle='#79583b';ctx.fillRect(X(a.x)-z*.07,Y(a.y)-h,z*.14,h);ctx.fillStyle='#c6aa78';ctx.fillRect(X(a.x)-z*.12,Y(a.y)-h-z*.035,z*.24,z*.09);}
 }else if((t.kind==='tripWire'||t.kind==='wire'&&t.a&&t.b)){
  const a=t.a,b=t.b;if(a&&b){ctx.strokeStyle=t.spent?'#777067':'#c4beb1';ctx.lineWidth=Math.max(.8,z*.025);path([[a.x,a.y],[b.x,b.y]]);ctx.stroke();for(const q of [a,b]){ctx.fillStyle='#866d51';ctx.fillRect(X(q.x)-z*.045,Y(q.y)-z*.13,z*.09,z*.17);}if(t.cap){ctx.fillStyle='#bd8049';ctx.beginPath();ctx.arc(x,y,Math.max(1,z*.07),0,TAU);ctx.fill();}}
 }else if(t.kind==='oilSlick'){
  ctx.fillStyle='#494b396c';ctx.beginPath();ctx.ellipse(x,y,r,r*.56,.22,0,TAU);ctx.fill();ctx.strokeStyle='#d5cc7b8c';ctx.lineWidth=Math.max(.6,z*.024);ctx.beginPath();ctx.ellipse(x,y,r*.76,r*.36,.22,0,TAU);ctx.stroke();
 }else if(t.kind==='deadZone'){
  ctx.fillStyle='#9ba8c21d';ctx.strokeStyle='#bac3db8c';ctx.lineWidth=Math.max(1,z*.035);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();
 }else if(t.kind==='marginPocket'){
  ctx.fillStyle='#2a233d99';ctx.strokeStyle='#c4a9e1';ctx.lineWidth=Math.max(1,z*.04);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();for(let i=0;i<4;i++){path([polar(t,i,4,.65),polar(t,i+.5,4,.98)]);ctx.stroke();}
 }else if(t.kind==='redrawGrid'){
  ctx.strokeStyle='#c7afe2bb';ctx.fillStyle='#9d81bc25';ctx.lineWidth=Math.max(.8,z*.028);ctx.fillRect(x-r,y-r,2*r,2*r);ctx.strokeRect(x-r,y-r,2*r,2*r);for(let i=1;i<4;i++){path([[t.x-r/z+i*r/z*.5,t.y-r/z],[t.x-r/z+i*r/z*.5,t.y+r/z]]);ctx.stroke();path([[t.x-r/z,t.y-r/z+i*r/z*.5],[t.x+r/z,t.y-r/z+i*r/z*.5]]);ctx.stroke();}
 }else if(t.kind==='collapsePlan'){
  ctx.strokeStyle='#dbb979';ctx.lineWidth=Math.max(1,z*.04);path([[t.x-.2,t.y-.2],[t.x+.2,t.y+.2]]);ctx.stroke();path([[t.x-.2,t.y+.2],[t.x+.2,t.y-.2]]);ctx.stroke();
 }else if(t.kind==='collapseRubble'){
  for(const q of t.cells??[]){if(t.pockets?.some(p=>Math.hypot(q.x-p.x,q.y-p.y)<p.r+.12))continue;const u=X(q.x),v=Y(q.y),r=z*.17;ctx.fillStyle=t.material==='wood'?'#81674d':'#aaa097';ctx.beginPath();ctx.moveTo(u-r,v+r*.3);ctx.lineTo(u+r*.65,v+r*.42);ctx.lineTo(u+r*.5,v-r*.42);ctx.lineTo(u-r*.2,v-r*.6);ctx.closePath();ctx.fill();ctx.strokeStyle='#756d62';ctx.lineWidth=Math.max(.7,z*.025);ctx.stroke();}
 }else if(t.kind==='scale'){
  ctx.fillStyle='#8a65c522';ctx.strokeStyle='#b59bd6bb';ctx.lineWidth=Math.max(1,z*.025);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.stroke();for(let i=0;i<12;i++){path([polar(t,i,12,.85),polar(t,i,12,1)]);ctx.stroke();}
 }else if(t.kind==='span'){
  ctx.fillStyle=t.spanHazard?'#b99d6768':t.spanSafe?'#96b58266':'#927b5860';ctx.beginPath();for(let i=0;i<6;i++){const a=(i*60-30)*Math.PI/180;if(i)ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);else ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();ctx.fill();
  if(t.spanHazard){ctx.strokeStyle='#ceaf72';ctx.lineWidth=Math.max(.6,z*.025);path([[t.x-r/z*.5,t.y+r/z*.15],[t.x,t.y-r/z*.35],[t.x+r/z*.5,t.y+r/z*.15]]);ctx.stroke();}
 }else if(t.kind==='freeze'||t.kind==='slowZone'){
  ctx.fillStyle=t.kind==='freeze'?'#a9e1ec75':'#7e9c8960';ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  ctx.strokeStyle=t.kind==='freeze'?'#e8faffaa':'#95a88790';ctx.lineWidth=Math.max(.8,z*.035);
  for(let i=0;i<8;i++){path([[t.x,t.y],polar(t,i,8,.92),polar(t,i+.45,8,.6)]);ctx.stroke();}
 }else if(t.kind==='spike'||t.kind==='glass'){
  for(const [u,v]of spikePoints(t)){
   const sx=X(u),sy=Y(v);ctx.fillStyle=t.kind==='glass'?'#8dc8cf77':'#927052';ctx.fillRect(sx-z*.075,sy-z*.035,z*.15,z*.07);
   ctx.fillStyle=t.kind==='glass'?'#c8eef5':'#c8b7a0';ctx.beginPath();ctx.moveTo(sx-z*.06,sy);ctx.lineTo(sx+z*.06,sy);ctx.lineTo(sx+z*.045,sy-z*.20);ctx.closePath();ctx.fill();
  }
 }else if(t.kind==='wire'||t.kind==='choke'){
  ctx.strokeStyle='#d0c5b6';ctx.lineWidth=Math.max(.7,z*.025);
  for(let i=0;i<6;i++){path([polar(t,i,6,.92),polar(t,(i+(t.kind==='choke'?1:2))%6,6,.92)]);ctx.stroke();}
  ctx.fillStyle='#836950';for(let i=0;i<6;i++){const [u,v]=polar(t,i,6,.92);ctx.fillRect(X(u)-z*.035,Y(v)-z*.12,z*.07,z*.16);}
 }else if(glyph(t)){
  ctx.strokeStyle=hue(t);ctx.lineWidth=Math.max(1,z*.037);
  for(const f of [.68,.86]){ctx.beginPath();ctx.arc(x,y,r*f,0,TAU);ctx.stroke();}
  for(let i=0;i<6;i++){path([polar(t,i,6,.68),polar(t,i+2,6,.68)]);ctx.stroke();}
 }
 ctx.restore();
}
export function addReliefSubclassTrap(mesh,t,ground){
 const {x,y}=t,at=([u,v],h=.025)=>[u,v,ground(u,v)+h],r=range(t);
 const tri=(a,b,c,col)=>mesh.tri(a,b,c,col);
 const strip=(a,b,width,col,h=.035)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,u=-dy/l*width,v=dx/l*width;
  const q=at([a[0]+u,a[1]+v],h),w=at([a[0]-u,a[1]-v],h),e=at([b[0]-u,b[1]-v],h),f=at([b[0]+u,b[1]+v],h);tri(q,w,e,col);tri(q,e,f,col);
 };
 if(t.kind==='rope'){
  const h=t.anchorHeight??1.35,za=ground(t.a.x,t.a.y),zb=ground(t.b.x,t.b.y);for(const a of [t.a,t.b]){const z=ground(a.x,a.y);mesh.box(a.x,a.y,z,.14,.14,h,'#846141');mesh.box(a.x,a.y,z+h-.05,.23,.23,.12,'#b89a6b');}
  const dx=t.b.x-t.a.x,dy=t.b.y-t.a.y,l=Math.hypot(dx,dy)||1,ux=-dy/l*.022,uy=dx/l*.022;
  const a=[t.a.x+ux,t.a.y+uy,za+h],b=[t.a.x-ux,t.a.y-uy,za+h],c=[t.b.x-ux,t.b.y-uy,zb+h],d=[t.b.x+ux,t.b.y+uy,zb+h];tri(a,b,c,'#c6a871');tri(a,c,d,'#c6a871');tri([a[0],a[1],a[2]-.045],a,d,'#947648');tri([a[0],a[1],a[2]-.045],d,[d[0],d[1],d[2]-.045],'#947648');
 }else if((t.kind==='tripWire'||t.kind==='wire'&&t.a&&t.b)){
  const a=t.a,b=t.b;if(a&&b){for(const q of [a,b])mesh.box(q.x,q.y,ground(q.x,q.y),.09,.09,.24,'#866d51');strip([a.x,a.y],[b.x,b.y],.012,t.spent?'#777067':'#c4beb1',t.spent?.035:.12);if(t.cap)mesh.box(x,y,ground(x,y),.12,.12,.15,'#c38b56');}
 }else if(t.kind==='oilSlick'){
  for(let i=0;i<16;i++)tri(at([x,y],.025),at(polar(t,i,16,.96),.025),at(polar(t,i+1,16,.96),.025),i%4===0?'#77744d':'#45483a');
 }else if(t.kind==='deadZone'){
  for(let i=0;i<24;i++)strip(polar(t,i,24),polar(t,i+1,24),.025,'#8794b3',.04);
 }else if(t.kind==='marginPocket'){
  for(let i=0;i<18;i++){tri(at([x,y],.022),at(polar(t,i,18,.95),.022),at(polar(t,i+1,18,.95),.022),'#322641');strip(polar(t,i,18),polar(t,i+1,18),.021,'#b99fd4',.05);}
 }else if(t.kind==='redrawGrid'){
  for(let i=0;i<=4;i++){strip([x-r+i*r*.5,y-r],[x-r+i*r*.5,y+r],.016,'#b59bcc',.04);strip([x-r,y-r+i*r*.5],[x+r,y-r+i*r*.5],.016,'#b59bcc',.04);}
 }else if(t.kind==='collapsePlan'){
  strip([x-.2,y-.2],[x+.2,y+.2],.025,'#d5b477');strip([x-.2,y+.2],[x+.2,y-.2],.025,'#d5b477');
 }else if(t.kind==='collapseRubble'){
  for(const q of t.cells??[]){if(t.pockets?.some(p=>Math.hypot(q.x-p.x,q.y-p.y)<p.r+.12))continue;const h=ground(q.x,q.y),col=t.material==='wood'?'#846749':'#a9a19a',a=[q.x-.14,q.y-.09,h+.015],b=[q.x+.15,q.y-.10,h+.015],c=[q.x+.08,q.y+.13,h+.015],tip=[q.x-.025,q.y+.02,h+.14];tri(a,b,tip,col);tri(b,c,tip,'#847c70');tri(c,a,tip,col);}
 }else if(t.kind==='scale'){
  for(let i=0;i<24;i++)strip(polar(t,i,24,1),polar(t,i+1,24,1),.018,'#b49bd4',.035);
  for(let i=0;i<12;i++)strip(polar(t,i,12,.85),polar(t,i,12,1),.014,'#8871b8',.037);
 }else if(t.kind==='span'){
  const r=range(t),corners=Array.from({length:6},(_,i)=>{const a=(i*60-30)*Math.PI/180;return [x+Math.cos(a)*r,y+Math.sin(a)*r];});
  const col=t.spanHazard?'#b99d67':t.spanSafe?'#96b582':'#927b58';for(let i=0;i<6;i++)tri(at([x,y],.02),at(corners[i],.02),at(corners[(i+1)%6],.02),col);
  if(t.spanHazard)for(let i=0;i<3;i++){const q=polar(t,i,3,.4),v=at(q,.12);tri(at([q[0]-.055,q[1]],.024),at([q[0]+.055,q[1]],.024),v,'#ad9264');}
 }else if(t.kind==='spike'||t.kind==='glass'){
  for(const [u,v] of spikePoints(t)){
   const h=ground(u,v);mesh.box(u,v,h,.21,.17,.055,t.kind==='glass'?'#719bac':'#826b51');
   const tip=[u+.055,v,h+.24];
   const base=[[u-.045,v-.045,h+.045],[u+.045,v-.045,h+.045],[u+.045,v+.045,h+.045],[u-.045,v+.045,h+.045]];
   for(let i=0;i<4;i++)tri(base[i],base[(i+1)%4],tip,t.kind==='glass'?(i%2?'#d3f0f5':'#80bbc9'):(i%2?'#b9b3ac':'#87827f'));
  }
 }else if(t.kind==='wire'||t.kind==='choke'){
  for(let i=0;i<6;i++){
   const a=polar(t,i,6,.92),b=polar(t,i+(t.kind==='choke'?1:2),6,.92);
   mesh.box(a[0],a[1],ground(...a),.065,.065,.23,'#886e52');
   strip(a,b,.013,'#cbc7c0',.11);
  }
 }else if(t.kind==='freeze'||t.kind==='slowZone'){
  const color=t.kind==='freeze'?'#96cbda':'#8da68a';
  const ribs=Math.max(8,Math.min(24,Math.ceil(r*8)));
  for(let i=0;i<ribs;i++){
   // Radial subdivisions follow the underlying hex terrain rather than a
   // single flat disk suspended over valleys.
   for(let j=0;j<3;j++){
    const a=at(polar(t,i,ribs,j/3),.018),b=at(polar(t,i+1,ribs,j/3),.018),c=at(polar(t,i+1,ribs,(j+1)/3),.018),d=at(polar(t,i,ribs,(j+1)/3),.018);
    tri(a,b,c,color);tri(a,c,d,color);
   }
  }
 }else if(glyph(t)){
  const col=hue(t);for(const f of [.68,.86])for(let i=0;i<18;i++)strip(polar(t,i,18,f),polar(t,i+1,18,f),.018,col);
  for(let i=0;i<6;i++)strip(polar(t,i,6,.68),polar(t,i+2,6,.68),.012,col);
 }
}
