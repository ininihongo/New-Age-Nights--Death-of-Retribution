// Seamless, small directional bump tile. The texture stores two slopes,
// never an elevation: physics, ray hits, prop placement and water are untouched.
const SIDE=64, MASK=SIDE-1;
export const GROUND_BUMP_PERIOD=4;
let tile;
export function groundBumpPixels(){
 if(tile)return tile;
 // A periodized noise tile, with independently seeded grains on
 // each frequency. Directional slopes below light the grains without
 // introducing repeated straight bands or an axial pattern.
 const octaves=[[4,.50,519],[8,.32,839],[16,.20,1213],[32,.11,2381]];
 const layer=new Float32Array(SIDE*SIDE),pixels=new Uint8Array(4*SIDE*SIDE);
 const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+t*(b-a);
 const seed=(x,y,n,salt)=>{
  let h=Math.imul(x&(n-1),23437)^Math.imul(y&(n-1),30971)^salt;
  h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);
  return (h>>>0)/4294967295*2-1;
 };
 for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
  let h=0;
  for(const [n,w,salt] of octaves){
   const u=(x+.34)*n/SIDE,v=(y+.65)*n/SIDE;
   const i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j);
   h+=w*mix(mix(seed(i,j,n,salt),seed(i+1,j,n,salt),a),
    mix(seed(i,j+1,n,salt),seed(i+1,j+1,n,salt),a),b);
  }
  // Periodic, slightly offset flakes of stone and packed earth.
  const grain=seed(x,y,64,7321),ridge=Math.abs(h+.07*grain);
  layer[y*SIDE+x]=h*.72+ridge*.24+.036*grain+.032*Math.floor(6*h);
 }
 const sample=(x,y)=>layer[(y&MASK)*SIDE+(x&MASK)];
 const slope=d=>Math.round(128+Math.min(126,Math.max(-126,d*312)));
 for(let y=0;y<SIDE;y++)for(let x=0;x<SIDE;x++){
  const i=4*(y*SIDE+x);
  pixels[i]=slope(sample(x+1,y)-sample(x-1,y));
  pixels[i+1]=slope(sample(x,y+1)-sample(x,y-1));
  pixels[i+2]=128;pixels[i+3]=255;
 }
 return tile=pixels;
}
export function classicGroundBump(x,y,scale){
 if(scale<14)return 1;
 const p=groundBumpPixels(),rate=SIDE/GROUND_BUMP_PERIOD,u=x*rate,v=y*rate;
 const i=Math.floor(u),j=Math.floor(v),du=u-i,dv=v-j;
 const s=(x,y)=>{const k=4*((y&MASK)*SIDE+(x&MASK));return .65*(p[k]-128)+.76*(p[k+1]-128);};
 const a=s(i,j)*(1-du)+s(i+1,j)*du,b=s(i,j+1)*(1-du)+s(i+1,j+1)*du;
 return 1+((1-dv)*a+dv*b)/2048*Math.min(1,(scale-14)/18);
}
export function installGroundBump(gl){
 if(typeof gl.createTexture!=='function')return null;
 const tex=gl.createTexture();if(!tex)return null;
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,SIDE,SIDE,0,gl.RGBA,gl.UNSIGNED_BYTE,groundBumpPixels());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
 gl.generateMipmap(gl.TEXTURE_2D);
 return tex;
}
