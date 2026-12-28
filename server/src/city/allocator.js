/** New plots use irregular parcel interiors on the original 24m road lattice.
 * Historical plot IDs and coordinates are never changed. The lattice only
 * reserves safe road corridors; the occupied land is not uniform.
 */
const mix=n=>{let x=(n+1)*2654435761>>>0;x^=x>>>16;x=Math.imul(x,2246822519);x^=x>>>13;return x>>>0;};
const slots=Array.from({length:64},(_,i)=>{
 const col=i%8,row=Math.floor(i/8),district=Math.floor(row/4)*2+Math.floor(col/4);
 return {i,col,row,district,order:mix(i)};
}).sort((a,b)=>a.district-b.district||a.order-b.order);
function overlaps(a,b){return a.x<b.x+b.width&&a.x+a.width>b.x&&a.z<b.z+b.depth&&a.z+a.depth>b.z;}
export function allocatePlot(plots){
 for(const slot of slots){
  const parcel={x:slot.col*24,z:slot.row*24,width:20,depth:20};
  // A legacy plot uses the full parcel. Never reuse a partially occupied parcel.
  if(plots.some(p=>overlaps(parcel,p)))continue;
  const seed=mix(slot.i+7919),width=14+seed%7,depth=14+(seed>>>8)%7;
  return {x:parcel.x+(seed>>>16)%(21-width),z:parcel.z+(seed>>>24)%(21-depth),width,depth};
 }
 return null;
}
