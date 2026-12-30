import {cinematicBillboard} from './elemental-effects.mjs';
// Confirmed casts carry only a small preset key and world coordinates. Both
// camera styles project these same shapes; no gameplay/particle state is saved.
export const ABILITY_FX=Object.freeze({
 strength:['arc','#ffb66b','#fff1c6',1.63,.42],
 perception:['radar','#8cddff','#dcf7ff',2.8,.80],
 endurance:['rise','#93e2a9','#f1ffd9',.92,.75],
 charisma:['echo','#f5aa9b','#ffe0b9',3.4,.83],
 intelligence:['glyph','#88b5ff','#d9deff',1.10,.78],
 agility:['wind','#9de8d6','#e1fff0',1.41,.69],
 luck:['stars','#f8c85f','#fff9bf',1.10,.74],
 quake:['crack','#f1904e','#fff1be',2.52,.83],
 fury:['flame','#ff5963','#ffc37b',1.04,.81],
 break:['shard','#ff9d52','#fff6d3',1.04,.73],
 survey:['radar','#9ccfff','#a4fff8',4.5,.96],
 mark:['reticle','#ff7388','#ffe3df',.71,.90],
 pin:['pin','#d1beff','#e8ffff',.83,.79],
 renew:['rise','#59eab5','#fff5ae',1.27,.89],
 stone:['shard','#a8abba','#e8e0c2',.92,.92],
 march:['trail','#e3c07e','#fcfbe0',1.40,.79],
 banner:['banner','#ffa967','#fff4a9',3.0,.94],
 mercy:['bloom','#6fe9ac','#f5ffd3',3.2,.95],
 rally:['echo','#e6a7ff','#fff2da',3.0,.89],
 burst:['flame','#ff6a38','#ffe297',3.52,.78],
 spring:['fountain','#7e93ff','#c4f9ff',1.15,.91],
 aegis:['ward','#889fff','#f0daff',1.42,.97],
 wind:['wind','#70efd5','#e9fffb',1.80,.76],
 evade:['wind','#b9a3ff','#eff8ff',1.25,.86],
 dance:['blades','#ddb4ff','#ffecf8',1.48,.78],
 dice:['dice','#ffc969','#fff5bc',.99,.91],
 borrow:['clock','#a4bdff','#f1ddff',1.22,.94],
 reversal:['clock','#8aebae','#feffb9',1.22,.91],
 'spell:heal':['bloom','#78e7ad','#efffce',.80,.86],
 'spell:shield':['ward','#b294ff','#efe2ff',.83,.93],
 'spell:ember':['glyph','#ff8140','#ffe0a6',.72,.59],
 'spell:lance':['glyph','#81caff','#ecf8ff',.80,.59],
 'spell:kickSoul':['sever','#9772d5','#fbdeff',.91,.72],
 'spell:possessBody':['soulGate','#95d9f5','#f3ffff',.88,.88],
 'spell:createHomunculus':['weave','#d3cab9','#fff8ec',1.10,.95],
 'impact:kickSoul':['sever','#a475d6','#fff0ff',1.19,.94],
 'impact:possessBody':['soulGate','#a8d7fa','#f8ffff',.79,.91],
 'impact:createHomunculus':['weave','#e1d4c0','#fff8ec',1.36,.97],
 'spell:wand':['glyph','#9ce1e9','#edfaff',.65,.61],
 'spell:spellstaff':['glyph','#b5a2ff','#e8d6ff',.76,.63],
 'spell:book':['glyph','#e4a0f3','#ffe7ff',.73,.63],
 'impact:ember':['flame','#ff7e44','#fff3a2',1.15,.76],
 'impact:lance':['shard','#74ccff','#effbff',.78,.63],
 'impact:wand':['shard','#86f0da','#edfaff',.71,.64],
 'impact:spellstaff':['shard','#bb98ff','#f4ebff',1.02,.78],
 'impact:book':['bloom','#eda8ff','#ffe9ff',.91,.77],
 'impact:borrow':['clock','#d6bdff','#fff4da',1.45,.85]
});
const PROJECTILE_PALETTES={
 ember:['#ff9959','#ffdc9b'],lance:['#76c9ff','#e7fbff'],wand:['#84f2e2','#f1fff5'],
 spellstaff:['#ad91ff','#f1ddff'],book:['#e2a4f8','#ffe4ff'],kickSoul:['#a475d6','#fff0ff']
};
export const spellProjectileInk=key=>PROJECTILE_PALETTES[key]??PROJECTILE_PALETTES.ember;
const TAU=Math.PI*2;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=t=>1-(1-t)**3;
const paths=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
export function drawAbilityFx(ctx,row,time,project,open,{low=false,scale=24}={}){
 const preset=Object.hasOwn(ABILITY_FX,row.visual)?ABILITY_FX[row.visual]:null;
 const elapsed=time-row.t;
 if(!preset||!Number.isFinite(elapsed)||elapsed<0||elapsed>=preset[4]||!open(row.x,row.y))return false;
 const [form,ink,shine,max,life]=preset,u=elapsed/life,v=ease(u),fade=(1-u)**.72;
 const x=row.x,y=row.y,tx=row.tx??x,ty=row.ty??y,heading=row.angle??0;
 const n=low?12:20,phase=(row.impactId??1)*2.39996;
 const radius=(.19+v*.81)*max;
 const palette=form==='flame'?'fire':form==='fountain'?'water':form==='wind'||form==='arc'?'air':form==='shard'||form==='crack'?'dust':form==='bloom'||form==='rise'?'vital':form==='clock'||form==='sever'||form==='soulGate'?'storm':'arcane';
 const billboard=(q,kind,w,h,alpha,seed=0)=>{
  if(!q||q.behind||!Number.isFinite(q.x+q.y))return;
  const sprite=cinematicBillboard(kind,palette,seed);if(!sprite)return;
  const z=q.pixelScale??scale,W=Math.min(low?58:116,z*w),H=Math.min(low?58:116,z*h);
  if(W<2||H<2)return;
  ctx.globalAlpha=fade*alpha;ctx.drawImage(sprite,q.x-W/2,q.y-H/2,W,H);
 };
 const near=(ox,oy,h=0)=>({x:x+ox,y:y+oy,h});
 const polar=(r,a,h=0)=>near(Math.cos(a)*r,Math.sin(a)*r,h);
 const px=p=>open(p.x,p.y)?project(p.x,p.y,p.h??0):null;
 const path=(points,color=ink,alpha=1,width=1,close=false)=>{
  ctx.lineWidth=Math.max(.9,Math.min(4,scale*.055*width));ctx.strokeStyle=color;
  ctx.globalAlpha=fade*alpha;
  ctx.beginPath();
  let last=false,whole=true,drew=false;
  for(const p of points){const q=px(p);if(!q||q.behind){whole=false;last=false;continue;}
   if(last){ctx.lineTo(q.x,q.y);drew=true;}else ctx.moveTo(q.x,q.y);last=true;
  }
  if(close&&whole)ctx.closePath();
  if(drew)ctx.stroke();
 };
 const wheel=(r,h=0,start=0,arc=TAU,m=n,color=ink,alpha=.92,width=1)=>
  path(paths(m+1,i=>polar(r,start+i*arc/m,h)),color,alpha,width,arc===TAU);
 const glow=(p,size,color=shine,alpha=.95)=>{
  const q=px(p);if(!q||q.behind)return;
  billboard(q,'star',size*4.6,size*4.6,alpha*.78,Math.round(p.x*31+p.y*37));
  ctx.globalAlpha=fade*alpha;ctx.fillStyle=color;
  const r=Math.max(1,Math.min(5,(q.pixelScale??scale)*size));ctx.beginPath();ctx.arc(q.x,q.y,r,0,TAU);ctx.fill();
 };
 const motes=(count,height=.85,spread=1.05)=>{
  for(let i=0;i<(low?Math.ceil(count/2):count);i++){
   const a=phase+i*2.39996+u*.6,r=radius*spread*(.56+(i%5)*.12);
   glow(polar(r,a,.1+height*v*(.45+(i%3)*.28)),.11*(1-u)+.03,i%4?shine:ink,.91);
  }
 };
 const rays=(count,h=0,inner=.52,outer=1.1)=>{
  for(let i=0;i<(low?Math.ceil(count/2):count);i++){
   const a=phase+i*TAU/(low?Math.ceil(count/2):count);
   path([polar(radius*inner,a,h),polar(radius*outer,a,h+.10*u)],i%3?shine:ink,.9,1.2);
  }
 };
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 billboard(px(near(0,0,.30)),'ring',radius*1.6,radius*.8,.70,0);
 billboard(px(near(0,0,.60+v*.35)),form==='flame'?'flame':form==='wind'?'ribbon':form==='fountain'?'streak':form==='shard'?'shard':'orb',
  Math.min(1.6,.65+radius*.55),Math.min(2.5,.77+radius*.65),.72,1);
 switch(form){
 case 'arc':{
  const a=heading-.82+u*.23;
  wheel(radius,.25,a,1.72,n,ink,1,2.35);wheel(radius*.76,.3,a-.08,1.86,n,shine,1,1.12);
  glow(polar(radius,a+1.70,.27),.13);break;
 }
 case 'radar':
  wheel(radius);wheel(radius*.74,.02,0,TAU,n,shine,.65);
  wheel(radius,.05,phase+u*4,.97,n,shine,1,2);rays(8,.05,.82,1.04);break;
 case 'rise':case 'fountain':
  wheel(radius*.77,.03);wheel(radius*.63,v*.88,0,TAU,n,shine,.9);
  motes(form==='fountain'?14:10,form==='fountain'?1.55:1.10,.93);break;
 case 'echo':
  wheel(radius,.10,0,TAU,n,ink,.92,1.7);wheel(radius*.68,.14,0,TAU,n,shine,.8,1);
  rays(8,.13,.9,1.13);break;
 case 'glyph': {
  const a=phase+u*1.9;
  wheel(radius,.17);wheel(radius*.72,.17,0,TAU,4,shine,.94,1.1);
  wheel(radius,.19,a,TAU,3,ink,.75);rays(6,.21,.8,1.2);motes(8,.78,.83);break;
 }
 case 'stars':case 'dice':
  wheel(radius*.86,.09,0,TAU,form==='dice'?6:12,ink,.83);
  for(let i=0;i<(low?3:5);i++){
   const a=phase+i*1.26+2*u,r=radius*.88,h=.20+v*.96;
   const ox=Math.cos(a)*r,oy=Math.sin(a)*r,s=.055+.075*(1-u);
   if(form==='dice'){
    path([near(ox-s,oy,h),near(ox,oy+s,h+s),near(ox+s,oy,h),near(ox,oy-s,h-s)],shine,.95,1.25,true);
    glow(near(ox,oy,h),.045,ink);
   }else{
    path([near(ox-s,oy,h),near(ox+s,oy,h)],shine,.95,1.3);
    path([near(ox,oy,h-s*1.4),near(ox,oy,h+s*1.4)],shine,.95,1.3);
   }
  }
  break;
 case 'crack':
  wheel(radius,.06,0,TAU,low?7:11,ink,.95,1.75);
  for(let i=0;i<(low?5:9);i++){const a=phase+i*.70,zig=i%2?.16:-.16;
   path([polar(radius*.14,a,.04),polar(radius*.47,a+zig,.05),polar(radius*.70,a-zig*.4,.06),polar(radius*1.09,a,.08)],i%3?shine:ink,1,1.36);
  }motes(7,.53);break;
 case 'flame':
  wheel(radius,.10,0,TAU,n,ink,1,1.8);wheel(radius*.66,v*.30,0,TAU,n,shine,.95);
  for(let i=0;i<(low?5:11);i++){const a=phase+i*.57,r=radius*(.7+(i%3)*.14);
   path([polar(r,a,.06),polar(r*.92,a+.12,.18+u*.32),polar(r*.81,a-.08,.25+v*.83)],i%3?ink:shine,.96,1.4);
  }motes(11,.92);break;
 case 'sever':{
  const a=heading+phase*.18;
  const kick=row.visual.startsWith('impact:')?1:0;
  wheel(radius,.30+v*.28,a+.22+v*.6,2.34,n,ink,.95,1.78);
  wheel(radius*.92,.36+v*.30,a+3.36-v*.6,2.34,n,shine,.88,1.17);
  path([polar(radius*.9,a+.64,.22),polar(radius*.30,a+.64,.57),polar(radius*.10,a-.61,.64),polar(radius*.72,a+.64,.97)],shine,.97,1.9);
  motes(9,.55+kick*.55,.78);break;
 }
 case 'projection': {
  wheel(radius,.06,phase+u*1.7,TAU,n,ink,.85,1.5);
  const h=.28+.83*v,spin=phase*.14+u*.95;
  for(let i=0;i<(low?3:5);i++){
   const a=spin+i*TAU/(low?3:5);
   path([polar(radius*.82,a,.06),polar(radius*.46,a+.22,h*.49),polar(radius*.36,a+.53,h*.85),polar(radius*.10,a+.88,h)],i%2?ink:shine,.91,1.3);
  }
  wheel(radius*.39,h,spin,TAU,n,shine,.84);
  motes(8,.77,.84);break;
 }
 case 'soulGate':
  wheel(radius,.07,phase+u*2.1,TAU,n,ink,.92,1.58);
  wheel(radius*(.68-.20*v),.22+v*.64,0,TAU,n,shine,.92,.98);
  for(let i=0;i<(low?3:5);i++){
   const a=phase+i*TAU/(low?3:5)+u*1.8;
   path([polar(radius*.9,a,.08),polar(radius*.58,a+.2,.28+v*.14),polar(radius*.25,a+.42,.48+v*.55)],i%2?ink:shine,.94,1.3);
  }
  glow(near(0,0,.44+v*.69),.13);
  break;
 case 'weave':
  wheel(radius,.05,0,TAU,n,ink,.94);wheel(radius*.74,.06,phase+u,TAU,6,shine,.81);
  for(let i=0;i<(low?4:7);i++){
   const a=phase+i*TAU/(low?4:7)-u*1.45;
   path([polar(radius*.82,a,.07),polar(radius*.48,a+.29,.29+v*.14),polar(radius*.35,a+.54,.54+v*.28),polar(radius*.2,a+.83,.77+v*.42)],i%3?shine:ink,.87,1.19);
  }
  motes(8,1.13,.72);break;
 case 'shard':
  wheel(radius*.68,.08,0,TAU,6,ink,.85);
  for(let i=0;i<(low?4:8);i++){const a=phase+i*.79,r=radius*(.59+(i%3)*.21),h=.44+u*(.37+(i%3)*.2);
   path([polar(r*.72,a-.11,.22),polar(r,a+.06,h),polar(r*.92,a+.13,.4)],i%3?ink:shine,1,1.47);
  }motes(7);break;
 case 'reticle':
  for(let i=0;i<4;i++){const a=i*TAU/4+phase*.14;
   wheel(radius,.54,a+.13,1.14,5,ink,1,1.6);
   path([polar(radius*1.25,a,.54),polar(radius*.83,a,.54)],shine,1,1.4);}
  glow(near(0,0,.91),.16);break;
 case 'pin':
  for(let j=0;j<3;j++){const a=heading+(j-1)*.37;
   path([polar(radius*(.77+.55*u),a,.72),near(0,0,.1)],j%2?ink:shine,.94,1.1);
   wheel(radius*.83,.04,phase+j*2.09,1.4,5,ink,.86);}
  break;
 case 'trail':case 'wind':case 'blades':
  for(let i=0;i<(low?2:3);i++){
   const a=heading+phase*(form==='blades'?.1:0)+i*2.09+u*(form==='blades'?5:2.6);
   wheel(radius*(.67+i*.13),.12+i*.18,a,1.33,n,ink,1,form==='blades'?2.1:1.3);
   wheel(radius*(.56+i*.13),.15+i*.18,a+.13,1.18,n,shine,.92);
  }motes(7,.53,.71);break;
 case 'banner':
  wheel(radius,.05);wheel(radius*.84,.06,0,TAU,8,shine,.82);
  for(let i=0;i<3;i++){const a=heading+i*2.09,r=radius*.54,h=.39+.83*v;
   const bar=polar(r,a,.04),tip=polar(r,a,h),side=polar(r*.84,a+.38,h*.82);
   path([bar,tip,side,polar(r,a,.62*h)],i%2?ink:shine,.97,1.2);}
  break;
 case 'bloom':
  wheel(radius,.08);wheel(radius*.61,v*.49,0,TAU,n,shine,.88);
  for(let i=0;i<(low?4:8);i++){
   const a=phase+i*.79;
   path([polar(radius*.39,a,.08),polar(radius*.77,a-.17,.15+u*.22),polar(radius,a,.21+v*.28),polar(radius*.77,a+.17,.15+u*.22),polar(radius*.39,a,.08)],i%3?ink:shine,.87);}
  motes(8,.88,.71);break;
 case 'ward':
  wheel(radius,.07,0,TAU,n,ink,1,1.56);wheel(radius*.76,.56,0,TAU,6,shine,.94);
  for(let i=0;i<6;i++){const a=i*TAU/6;path([polar(radius,a,.07),polar(radius*.76,a,.56),polar(radius*.37,a,.99)],ink,.9);}
  glow(near(0,0,1.01),.13);break;
 case 'clock':
  wheel(radius,.24,0,TAU,n,ink,1,1.5);
  const spin=row.visual==='reversal'?-u:u;
  rays(12,.24,.87,1);path([polar(radius*.83,heading-spin*4,.24),near(0,0,.24),polar(radius*.53,heading+spin*3,.24)],shine,1,1.32);
  wheel(radius*.75,.26,phase+u*3,1.2,8,shine,.7);break;
 }
 // Healing an ally or marking a distant target includes a short lived visible
 // tether. Both endpoints and its individual segments must be in sight.
 if(Math.hypot(tx-x,ty-y)>.18&&open(tx,ty)){
  path(paths(low?5:10,i=>{const t=i/(low?4:9);return{x:lerp(x,tx,t),y:lerp(y,ty,t),h:.36+Math.sin(t*Math.PI)*.25};}),shine,.78);
  glow({x:tx,y:ty,h:.58},.13);
 }
 ctx.restore();return true;
}
