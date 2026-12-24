// Only dice the realm actually rolls (class saves, effects and explicit
// critical checks) enter this function. Ordinary contact remains geometric.
// A lower-next hex rerolls the entire dice pool, not one cherry-picked die.
export function resolveClassDice({count,faces,roll,maxFirst=false,rerollOnes=false,lower=false}){
 count=Math.max(0,Math.min(12,Math.floor(count)));faces=Math.max(1,Math.min(100,Math.floor(faces)));
 const sample=()=>Array.from({length:count},(_,i)=>{
  let die=maxFirst&&i===0?faces:roll(faces);
  if(die===1&&faces>1&&rerollOnes)die=roll(faces);
  return die;
 });
 const first=sample(),second=lower?sample():null,total=a=>a.reduce((q,x)=>q+x,0);
 const chosen=second&&total(second)<total(first)?second:first;
 return {dice:chosen,total:total(chosen)};
}
export function parityMatches(dice,total){
 return {even:total%2===0,odd:total%2!==0,matching:new Set(dice).size<dice.length};
}
