// Independent physical traits. Never put foundationRoll in player-facing frames
// or transport profiles: clients get final capacities and visible body geometry.
const foundationRanges=Object.freeze({age:10,hp:12,mana:14,stamina:11,food:12,water:12});
const foundationKeys=Object.keys(foundationRanges);
const foundationBuffer=new Uint32Array(foundationKeys.length);
export function hasFoundationRoll(n){
 const r=n?.foundationRoll;
 return!!r&&foundationKeys.every(k=>Number.isSafeInteger(r[k])&&Math.abs(r[k])<=foundationRanges[k]);
}
export function rollCharacterFoundations(n){
 if(hasFoundationRoll(n))return false;
 const native=typeof globalThis.crypto?.getRandomValues==='function';
 if(native)globalThis.crypto.getRandomValues(foundationBuffer);
 const r={};
 for(const [i,k] of foundationKeys.entries()){
  const span=foundationRanges[k]*2+1;
  const unit=native?foundationBuffer[i]/0x100000000:Math.random();
  r[k]=Math.min(span-1,Math.floor(unit*span))-foundationRanges[k];
 }
 n.foundationRoll=r;
 // This visible silhouette is deliberately coarser than the private roll.
 // Chosen facial features, height and gender remain unchanged.
 const build=r.hp+r.age*.3;
 n.bodyScale=build<=-6?.95:build>=6?1.05:1;
 return true;
}
export function foundationCapacity(n,k,base){
 const r=n?.foundationRoll?.[k];
 if(!Number.isSafeInteger(r)||Math.abs(r)>foundationRanges[k])return base;
 return Math.max(1,Math.round(base*(1+r/100)));
}
export const foundationBodyScale=n=>n?.bodyScale===.95?.95:n?.bodyScale===1.05?1.05:1;
