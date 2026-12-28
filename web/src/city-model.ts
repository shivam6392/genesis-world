export type Vector={x:number;y:number;z:number}
export type HouseTier='starter'|'villa'|'two-floors'|'tower'
export type PublicProgress={name:string;verifiedGitHub:boolean;contributionCount:number;xp:number;constructionCount:number;uniqueAssets:number;categoryCount:number;houseTier:HouseTier;houseTierLabel:string;creatorMilestones:{id:string;label:string}[];country?:string;publicProfile?:boolean}
export type Plot={id:string;ownerId:string;x:number;z:number;width:number;depth:number}&Partial<PublicProgress>
export type CityLeaderboard={version:number;entries:(PublicProgress&{rank:number;builderRank?:number;userId:string})[];tiers:{id:HouseTier;label:string;minXp:number}[];creditSources:{id:string;label:string;credits?:number;xp?:number;refund?:number}[]}
export type Asset={id:string;name:string;category:string;cost:number;size:Vector;color:string}
export type Placement={id:string;propertyId:string;assetId:string;position:Vector;rotation:Vector;scale:Vector;floor:number}
export type Wallet={balance:number;currency:string}
export type CityUser={id:string;name:string;github?:{id:string;login:string};xp?:number;guest?:boolean;displayName?:string|null;country?:string;publicProfile?:boolean}
export type CityWorld={plots:Plot[];assets:Placement[];version:number}
export type CityMe={user:CityUser;property:Plot;wallet:Wallet;placements:Placement[]}
export type Session=Omit<CityMe,'placements'>&{token:string}
export type Plan={action:'place'|'move'|'remove';assetId:string;position:Vector;rotation:Vector;scale:Vector;floor:number;placementId?:string}
export const zero:Vector={x:0,y:0,z:0};
export const one:Vector={x:1,y:1,z:1};
export function makePlan(assetId:string,position:Vector,angle=0,floor=0,scale=1):Plan{return {action:'place',assetId,position:{...position,y:floor*3},rotation:{x:0,y:angle,z:0},scale:{x:scale,y:scale,z:scale},floor}}
export function positionWithinPlot(asset:Asset,position:Vector,plot:Plot,angle=0,scale=1):boolean{
 const swapped=angle%180!==0,w=(swapped?asset.size.z:asset.size.x)*scale/2,d=(swapped?asset.size.x:asset.size.z)*scale/2;
 return [position.x,position.y,position.z,scale,angle].every(Number.isFinite)&&scale>=.5&&scale<=2&&angle%90===0&&position.x>=w&&position.z>=d&&position.x<=plot.width-w&&position.z<=plot.depth-d
}
export function projectPoint(x:number,y:number,z:number){return {x:460+(x-z)*8.25,y:350+(x+z)*4-y*13}}
export const number=(n:number)=>new Intl.NumberFormat('en',{maximumFractionDigits:0}).format(n)

// Display windows vertically centred within their server-selected floor; no mutation of coordinates.
export function displayLift(a:Asset,scale:Vector){return a.id==='window'?Math.max(0,(3-a.size.y*scale.y)/2):0}
export function visibleBuilderName(name?:string,publicProfile?:boolean,own=false){if(own)return name?.trim()&&!/^Builder\s+\d+$/i.test(name.trim())?name.trim():'Your property';return publicProfile&&name?.trim()&&!/^Builder\s+\d+$/i.test(name.trim())?name.trim():'Private plot'}
export type TrafficRoute={axis:'x'|'z';lane:number;start:number;length:number;phase:number;speed:number}
// One vehicle per reserved road segment. Longitudinal routes never enter a 4m junction.
export function trafficRoutes(baseX:number,baseZ:number):TrafficRoute[]{
 return [
  {axis:'x',lane:baseZ-2+.8,start:baseX-24+2,length:16,phase:2,speed:2.4},
  {axis:'z',lane:baseX-2-.8,start:baseZ+24+2,length:16,phase:7,speed:2.1},
  {axis:'x',lane:baseZ+22-.8,start:baseX+2,length:16,phase:12,speed:2.8},
  {axis:'z',lane:baseX+22+.8,start:baseZ-24+2,length:16,phase:5,speed:2.5},
  {axis:'x',lane:baseZ-26+.8,start:baseX+24+2,length:16,phase:3,speed:2.2},
  {axis:'z',lane:baseX+46-.8,start:baseZ+2,length:16,phase:8,speed:2.6},
  {axis:'x',lane:baseZ+46+.8,start:baseX-24+2,length:16,phase:10,speed:2.3},
  {axis:'z',lane:baseX-26-.8,start:baseZ+2,length:16,phase:4,speed:2.7}
 ]
}
export function daylightAt(hours:number){
 const h=((hours%24)+24)%24,light=Math.max(0,Math.sin((h-6)/12*Math.PI)),twilight=Math.max(0,1-Math.min(Math.abs(h-6),Math.abs(h-18))/2);
 return {hour:h,light,twilight,period:h<5||h>=20?'Night':h<8?'Sunrise':h<17?'Daylight':h<20?'Sunset':'Night',sky:h<5||h>=20?'#142b44':h<8?'#b8a896':h>=17?'#ba9a84':'#afc9cb'}
}
