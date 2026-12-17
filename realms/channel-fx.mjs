// The channel state is the lifetime. No timers, saved FX, or particle emitters.
const colors={
 magicStudy:['#a196fa','#e6deff'],
 bandage:['#74dfaa','#e1ffe8'],
 homunculus:['#e4bb91','#fff3da'],
 possession:['#8aa8ff','#dce8ff'],
 tether:['#79cde7','#e6faff'],
};
const TAU=2*Math.PI;
export function channelVisualKind(o){
 if(!o||o.dead||o.hp<=0||o.rescue)return null;
 if(o.soulVessel)return o.soulChanneling||o.soulTetherRole!=null?'tether':null;
 if(o.offline||o.ghost||o.bed||o.rest)return null;
 return o.magicStudy?'magicStudy':o.soulChannel?'homunculus':o.soulPossession?'possession':o.bandageChannel?'bandage':
  ['homunculus','possession','bandage','magicStudy'].includes(o.channelVisual)?o.channelVisual:null;
}
function phase(o,t){return (t*1.35+(o.x+o.y)*.19)%TAU;}
function point(ctx,x,y,r,fill,alpha){
 ctx.fillStyle=fill;ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
}
export function drawClassicChannel(ctx,o,x,y,z,t,alpha=1){
 const kind=channelVisualKind(o);if(!kind)return;
 const [ink,bright]=colors[kind],spin=phase(o,t),r=z*.47;
 const glow=alpha*(.64+.13*Math.sin(spin*2));
 ctx.save();ctx.lineCap='round';ctx.lineWidth=Math.max(1,z*.052);
 for(let i=0;i<2;i++){
  const angle=spin+i*Math.PI;
  ctx.strokeStyle=ink;ctx.globalAlpha=glow;ctx.beginPath();
  ctx.ellipse(x,y+z*.07,r,r*.37,0,angle,angle+1.9);ctx.stroke();
 }
 for(let i=0;i<3;i++){
  const q=spin+i*TAU/3,lift=(t*.58+i/3)%1;
  point(ctx,x+Math.cos(q)*r*.74,y-z*(.06+.8*lift)+Math.sin(q)*r*.21,Math.max(1,z*.068)*(1-.45*lift),bright,glow*Math.sin(lift*Math.PI));
 }
 ctx.restore();
}
export function addReliefChannel(mesh,o,ground,t,alpha=1,low=false){
 const kind=channelVisualKind(o);if(!kind)return;
 const [ink,bright]=colors[kind],spin=phase(o,t),steps=low?4:7;
 const glow=alpha*(.65+.14*Math.sin(spin*2));
 const at=(a,r)=>[o.x+Math.cos(a)*r,o.y+Math.sin(a)*r,ground+.065];
 for(let i=0;i<2;i++)for(let j=0;j<steps;j++){
  const a=spin+i*Math.PI+2*j/steps,b=a+2/steps;
  const outer=at(a,.48),next=at(b,.48),inner=at(b,.417);
  mesh.tri(outer,next,inner,ink,glow);mesh.tri(outer,inner,at(a,.417),ink,glow);
 }
 for(let i=0;i<(low?2:3);i++){
  const angle=spin+i*TAU/3,lift=(t*.58+i/3)%1;
  const x=o.x+Math.cos(angle)*.34,y=o.y+Math.sin(angle)*.34,z=ground+.13+lift*.95;
  const r=.050-.018*lift,top=[x,y,z+r*2],bottom=[x,y,z-r],rim=[[x+r,y,z],[x,y+r,z],[x-r,y,z],[x,y-r,z]];
  const a=glow*Math.sin(lift*Math.PI);
  for(let k=0;k<4;k++){
   mesh.tri(rim[k],rim[(k+1)%4],top,bright,a);
   mesh.tri(rim[(k+1)%4],rim[k],bottom,ink,a*.8);
  }
 }
}
// First person cannot see their own world avatar; a small pulse at the hands
// signals the same active channel, leaving the crosshair and HUD unobscured.
export function drawFirstPersonChannel(ctx,o,w,h,t){
 const kind=channelVisualKind(o);if(!kind)return;
 const [ink,bright]=colors[kind],size=Math.min(w,h),spin=phase(o,t);
 ctx.save();ctx.lineWidth=Math.max(1,size*.004);ctx.lineCap='round';
 for(const side of [-1,1]){
  const x=w*(.5+side*.17),y=h*.88,a=spin+(side<0?Math.PI:0);
  ctx.beginPath();ctx.strokeStyle=ink;ctx.globalAlpha=.73+.13*Math.sin(a*2);
  ctx.ellipse(x,y,size*.071,size*.025,side*.25,a,a+1.9);ctx.stroke();
  const lift=(t*.58+(side<0?.5:0))%1;
  point(ctx,x+Math.cos(a)*size*.045,y-lift*size*.12,Math.max(1.3,size*.005),bright,.82*Math.sin(Math.PI*lift));
 }
 ctx.restore();
}
