import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {allocatePlot} from './allocator.js';
const items=[['wall','Concrete wall','structure',20,4,3,.24,'#8fa3b5'],['door','Oak door','structure',25,1.2,2.4,.25,'#9b6e46'],['window','Glass window','structure',25,2,1.5,.2,'#86d7e4'],['floor','Stone floor','surface',15,4,.15,4,'#737d83'],['roof','Flat roof','surface',30,4,.25,4,'#475d70'],['sofa','Modern sofa','furniture',55,2.5,.9,1,'#aabfce'],['table','Dining table','furniture',30,1.8,.75,1,'#896442'],['chair','Dining chair','furniture',15,.6,.9,.6,'#bf956b'],['bed','Double bed','furniture',45,2,.7,2.2,'#d0c3a7'],['tree','Garden tree','landscape',35,2,3.4,2,'#44916c'],['lamp','Floor lamp','furniture',15,.5,1.8,.5,'#e2bd6c'],['pool','Garden pool','landscape',100,5,.25,3,'#3d9cb5'],['stairs','Staircase','structure',45,1.4,3,3.4,'#a59682']];
export const catalog=items.map(([id,name,category,cost,x,y,z,color])=>({id,name,category,cost,size:{x,y,z},color}));
export const limits={plots:64,placementsPerPlot:120,sessionHours:8,requestHistory:256,walletStart:500,floors:4};
export class CityError extends Error{constructor(status,message){super(message);this.status=status;}}
const fail=(status,message)=>{throw new CityError(status,message)};
const hash=s=>createHash('sha256').update(s).digest('hex');
const id=p=>p+'-'+randomUUID(),obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
const asset=id=>catalog.find(a=>a.id===id);
export const newCity=()=>({schema:1,version:0,users:[],plots:[],placements:[],sessions:[],requests:[]});
const money=u=>({balance:u.balance,currency:'GENESIS'});
export function authenticate(s,token,now=Date.now()){if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))fail(401,'Valid guest session required.');const session=s.sessions.find(x=>x.hash===hash(token)&&x.expires>now);if(!session)fail(401,'Guest session expired or revoked.');return session.userId;}
export function profile(s,userId){const u=s.users.find(x=>x.id===userId);if(!u)fail(401,'Guest account unavailable.');const property=s.plots.find(p=>p.ownerId===userId);return {user:{id:u.id,name:u.name,displayName:u.displayName??null,country:u.country??'GLOBAL',publicProfile:u.publicProfile===true,guest:!u.github,...(u.github?{github:u.github,xp:u.xp??0}:{})},property,wallet:money(u),placements:s.placements.filter(p=>p.propertyId===property.id)};}
export function guest(s,now=Date.now()){if(s.users.length>=limits.plots)fail(503,'Guest plot capacity reached.');let n=s.plots.length;const parcel=allocatePlot(s.plots);if(!parcel)fail(503,'Guest plot capacity reached.');const u={id:id('user'),name:'Builder '+(n+1),balance:500};s.users.push(u);s.plots.push({id:id('plot'),ownerId:u.id,...parcel});const token=randomBytes(32).toString('base64url');s.sessions=s.sessions.filter(x=>x.expires>now);s.sessions.push({hash:hash(token),userId:u.id,expires:now+8*3600000});return {token,...profile(s,u.id)};}
export function revoke(s,token){authenticate(s,token);s.sessions=s.sessions.filter(x=>x.hash!==hash(token));return {revoked:true};}
export const tiers=[{id:'starter',label:'Starter',minXp:0},{id:'villa',label:'Villa',minXp:100},{id:'two-floors',label:'Two-floor residence',minXp:300},{id:'tower',label:'Tower',minXp:600}];
const creditSources=[{id:'guest-start',label:'Guest starting credits',credits:500},{id:'verified-merged-pr',label:'Verified eligible third-party merged pull request',credits:50,xp:100},{id:'remove-asset',label:'Remove a paid asset',refund:0.25},{id:'noncoder-achievements',label:'Diverse construction milestones; recognition only, no new credits or GitHub XP',credits:0,xp:0}];
function publicProgress(s,u){
 const property=s.plots.find(p=>p.ownerId===u.id),assets=s.placements.filter(p=>p.propertyId===property.id),unique=new Set(assets.map(p=>p.assetId)),categories=new Set([...unique].map(id=>asset(id)?.category)),verified=s.rewardLedger?.filter(a=>a.userId===u.id)??[],xp=verified.reduce((n,a)=>n+a.xp,0),tier=tiers.filter(t=>xp>=t.minXp).at(-1),creatorMilestones=[];
 if(unique.size>=3&&categories.size>=2)creatorMilestones.push({id:'creator',label:'Creative Builder'});
 if(unique.size>=6&&categories.size>=3)creatorMilestones.push({id:'designer',label:'Neighborhood Designer'});
 if(unique.size>=10&&categories.size>=4)creatorMilestones.push({id:'master',label:'Master Builder'});
 return {userId:u.id,name:u.publicProfile===true&&u.displayName?u.displayName:u.name,country:u.publicProfile===true?(u.country??'GLOBAL'):'GLOBAL',publicProfile:u.publicProfile===true,verifiedGitHub:!!u.github,contributionCount:verified.length,xp,constructionCount:assets.length,uniqueAssets:unique.size,categoryCount:categories.size,houseTier:tier.id,houseTierLabel:tier.label,creatorMilestones};
}
export const world=s=>({plots:s.plots.map(p=>({...p,...publicProgress(s,s.users.find(u=>u.id===p.ownerId))})),assets:s.placements,version:s.version});
export function cityLeaderboard(s,country='GLOBAL'){
 if(!validCountry(country))fail(400,'Invalid country filter.');
 const progress=s.users.map(u=>publicProgress(s,u));
 const builderScore=e=>e.creatorMilestones.length*100+e.categoryCount*10+e.uniqueAssets;
 const builderRanking=[...progress].sort((a,b)=>builderScore(b)-builderScore(a)||a.userId.localeCompare(b.userId));
 const builderRanks=new Map(builderRanking.map((e,i)=>[e.userId,i+1]));
 const entries=progress.sort((a,b)=>b.xp-a.xp||builderScore(b)-builderScore(a)||a.userId.localeCompare(b.userId)).map((e,i)=>({...e,rank:i+1,builderRank:builderRanks.get(e.userId)}));
 return {version:s.version,entries:country==='GLOBAL'?entries:entries.filter(e=>e.country===country),tiers,creditSources,country};
}
const bound=(v,l,h,k)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<l||v>h)fail(400,'Invalid '+k);return Math.round(v*1000)/1000||0;};
function normalize(p){if(!obj(p)||Object.keys(p).some(k=>!['schemaVersion','action','requestId','propertyId','assetId','placementId','position','rotation','scale','floor'].includes(k)))fail(400,'Invalid construction fields.');if(p.schemaVersion!==undefined&&p.schemaVersion!==1)fail(400,'Unsupported construction schema version.');const {requestId,propertyId,placementId,assetId}=p;const action=({place_asset:'place',move_asset:'move',remove_asset:'remove'})[p.action]??p.action;if(!['place','move','remove'].includes(action)||typeof requestId!=='string'||!/^[A-Za-z0-9_-]{1,100}$/.test(requestId)||typeof propertyId!=='string')fail(400,'Action, requestId, propertyId required.');if(action!=='place'&&typeof placementId!=='string')fail(400,'Placement ID required.');if(action==='remove')return {action,requestId,propertyId,placementId};if(action==='place'&&!asset(assetId))fail(400,'Unknown asset.');for(const k of ['position','rotation','scale'])if(!obj(p[k])||Object.keys(p[k]).sort().join(',')!=='x,y,z')fail(400,'Transform requires x,y,z.');const {position:a,rotation:r,scale:b,floor}=p;if(!Number.isInteger(floor)||floor<0||floor>=4||a.y!==floor*3)fail(400,'Invalid floor; y must equal floor × 3.');if(r.x!==0||r.z!==0||![0,90,180,270,360,-90,-180,-270].includes(r.y))fail(400,'Use upright quarter-turns in degrees.');return {action,requestId,propertyId,...(action==='place'?{assetId}:{placementId}),position:{x:bound(a.x,0,20,'x'),y:a.y,z:bound(a.z,0,20,'z')},rotation:{x:0,y:(r.y+360)%360,z:0},scale:{x:bound(b.x,.5,2,'scale x'),y:bound(b.y,.5,2,'scale y'),z:bound(b.z,.5,2,'scale z')},floor};}
function box(a,t){let x=a.size.x*t.scale.x/2,z=a.size.z*t.scale.z/2;if(t.rotation.y%180)[x,z]=[z,x];return [t.position.x-x,t.position.x+x,t.position.z-z,t.position.z+z];}
function check(s,property,a,t,exclude){const b=box(a,t);if(b[0]<0||b[1]>property.width||b[2]<0||b[3]>property.depth)fail(409,'Asset extends outside your property.');for(const p of s.placements){if(p.id===exclude||p.propertyId!==property.id||p.floor!==t.floor)continue;const other=asset(p.assetId);if((a.category==='surface'||other.category==='surface')&&a.id!==other.id)continue;const c=box(other,p);if(b[0]<c[1]-.001&&b[1]>c[0]+.001&&b[2]<c[3]-.001&&b[3]>c[2]+.001)fail(409,'Asset collides with existing placement.');}}
export function construct(s,userId,payload){const t=normalize(payload),u=s.users.find(x=>x.id===userId),property=s.plots.find(p=>p.ownerId===userId&&p.id===t.propertyId);if(!u||!property)fail(403,'You do not own this property.');const digest=hash(JSON.stringify(t)),old=s.requests.find(x=>x.userId===userId&&x.requestId===t.requestId);if(old){if(old.digest!==digest)fail(409,'Request ID already used with different content.');return {result:old.result,changed:false};}if(s.requests.filter(x=>x.userId===userId).length>=limits.requestHistory)fail(409,'Construction history limit reached.');let p=null;
if(t.action==='place'){const a=asset(t.assetId),cost=Math.ceil(a.cost*Math.max(1,t.scale.x*t.scale.z));if(s.placements.filter(x=>x.propertyId===property.id).length>=limits.placementsPerPlot)fail(409,'Plot asset limit reached.');if(u.balance<cost)fail(409,'Not enough credits.');check(s,property,a,t);p={id:id('placement'),propertyId:property.id,assetId:a.id,position:t.position,rotation:t.rotation,scale:t.scale,floor:t.floor,paid:cost};s.placements.push(p);u.balance-=cost;}
else{p=s.placements.find(p=>p.id===t.placementId&&p.propertyId===property.id);if(!p)fail(404,'Placement does not exist on your property.');if(t.action==='remove'){s.placements=s.placements.filter(x=>x.id!==p.id);u.balance+=Math.floor(p.paid/4);p=null;}else{if(JSON.stringify(t.scale)!==JSON.stringify(p.scale))fail(400,'Move cannot change paid scale.');check(s,property,asset(p.assetId),t,p.id);Object.assign(p,{position:t.position,rotation:t.rotation,floor:t.floor});}}
const result={placement:p?structuredClone(p):null,wallet:money(u),version:s.version+1};s.requests.push({userId,requestId:t.requestId,digest,result});return {result,changed:true};}
export function interpret(text){if(typeof text!=='string'||!text.length||text.length>240)fail(400,'Enter text up to 240 characters.');const lower=text.toLowerCase(),a=catalog.find(a=>new RegExp('\\b'+a.id+'s?\\b','i').test(lower));const floor=Number(lower.match(/floor\s+([0-3])/i)?.[1]??0),coords=lower.match(/(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)/),x=Number(coords?.[1]??10),z=Number(coords?.[2]??10);return {text,actions:a&&/\b(place|add|build|create|put)\b/.test(lower)&&x<=20&&z<=20?[{action:'place',assetId:a.id,position:{x,y:floor*3,z},rotation:{x:0,y:0,z:0},scale:{x:1,y:1,z:1},floor}]:[],requiresConfirmation:true,note:'Rule-based preview; ownership, collision and cost checked on submission.'};}
export function assertCity(s){if(!obj(s)||s.schema!==1||!Number.isSafeInteger(s.version)||s.version<0||!['users','plots','placements','sessions','requests'].every(k=>Array.isArray(s[k]))||s.users.length>64||s.plots.length!==s.users.length||s.placements.length>64*120||s.sessions.length>64*3||s.requests.length>64*256||(s.rewardLedger!==undefined&&(!Array.isArray(s.rewardLedger)||s.rewardLedger.length>64*512))||s.users.some(u=>!Number.isSafeInteger(u.balance)||u.balance<0||u.balance>(u.github?100000:500))||s.plots.some(p=>!s.users.some(u=>u.id===p.ownerId))||s.placements.some(p=>!asset(p.assetId)||!s.plots.some(x=>x.id===p.propertyId)))fail(503,'Invalid city snapshot.');return s;}

// Server-only transaction hook. Call exclusively with retrievePublicRewards()
// output after a verified OAuth exchange. Never expose this function to JSON
// submitted by a client or allow clients to nominate a numeric GitHub identity.
export function applyVerifiedRewards(s,userId,verified,now=Date.now()){
 const user=s.users.find(u=>u.id===userId),identity=verified?.identity;
 if(!user||!Number.isSafeInteger(identity?.id)||identity.id<=0||typeof identity.login!=='string'||!/^[A-Za-z0-9._-]{1,100}$/.test(identity.login)||verified.policyVersion!==1||!Array.isArray(verified.awards)||verified.awards.length>20)fail(400,'Invalid verified GitHub response.');
 if(s.users.some(u=>u.id!==user.id&&u.github?.id===identity.id)||user.github&&user.github.id!==identity.id)fail(409,'GitHub identity already linked; contact an administrator.');
 user.github={id:identity.id,login:identity.login};user.xp??=0;s.rewardLedger??=[];
 const prior=s.rewardLedger.filter(a=>a.userId===userId),recent=prior.filter(a=>a.awardedAt>now-30*86400000),awards=[];
 let count=recent.length;
 for(const a of verified.awards){
  if(count>=20||prior.length+awards.length>=512)break;
  if(typeof a.eventId!=='string'||!/^github:merged-pr:[1-9]\d{0,19}$/.test(a.eventId)||a.githubUserId!==identity.id||a.credits!==50||a.xp!==100||!Number.isSafeInteger(a.repositoryId)||a.repositoryId<=0||typeof a.url!=='string'||!/^https:\/\/github\.com\/[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+\/pull\/[1-9]\d*$/.test(a.url))fail(400,'Invalid verified award.');
  const timestamp=Date.parse(a.occurredAt);if(!Number.isFinite(timestamp)||timestamp>now||timestamp<now-30*86400000)continue;
  if(s.rewardLedger.some(x=>x.eventId===a.eventId))continue;
  if([...recent,...awards].filter(x=>x.repositoryId===a.repositoryId).length>=3)continue;
  if(user.balance+a.credits>100000)break;
  const record={...a,userId,awardedAt:now};s.rewardLedger.push(record);awards.push(record);count++;user.balance+=50;user.xp+=100;
 }
 return {awards,github:user.github,xp:user.xp,wallet:money(user),version:s.version+1};
}

const COUNTRY_CODES=new Set(('AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW GLOBAL').split(' '));
export function validCountry(code){return typeof code==='string'&&COUNTRY_CODES.has(code);}
export function updateProfile(s,userId,payload){
 if(!obj(payload)||Object.keys(payload).some(k=>!['displayName','country','publicProfile'].includes(k))||typeof payload.publicProfile!=='boolean')fail(400,'Explicit publicProfile boolean required.');
 const u=s.users.find(x=>x.id===userId);if(!u)fail(401,'Guest account unavailable.');
 if(payload.displayName!==undefined){
  if(typeof payload.displayName!=='string'||payload.displayName.trim().length>40||(/[\p{C}<>]/u).test(payload.displayName))fail(400,'Display name must be plain text, at most 40 characters.');
  u.displayName=payload.displayName.trim()||null;
 }
 if(payload.country!==undefined){if(!validCountry(payload.country))fail(400,'Country must be an uppercase ISO code or GLOBAL.');u.country=payload.country;}
 u.publicProfile=payload.publicProfile;
 return profile(s,userId);
}

// Server-only, after an authenticated GitHub OAuth exchange and verified API
// result. No HTTP endpoint should accept arbitrary client-supplied identity.
export function loginVerifiedGitHub(s,verified,now=Date.now()){
 const identity=verified?.identity;
 if(!Number.isSafeInteger(identity?.id)||identity.id<=0||typeof identity.login!=='string'||!/^[A-Za-z0-9._-]{1,100}$/.test(identity.login))fail(400,'Invalid verified GitHub identity.');
 let user=s.users.find(u=>u.github?.id===identity.id),token;
 if(!user){
  const created=guest(s,now);token=created.token;user=s.users.find(u=>u.id===created.user.id);
 }else{
  // Allow the last three active devices; revoke oldest beyond that bound.
  s.sessions=s.sessions.filter(x=>x.expires>now);
  const existing=s.sessions.filter(x=>x.userId===user.id).sort((a,b)=>b.expires-a.expires);
  const keep=new Set(existing.slice(0,2).map(x=>x.hash));
  s.sessions=s.sessions.filter(x=>x.userId!==user.id||keep.has(x.hash));
  token=randomBytes(32).toString('base64url');s.sessions.push({hash:hash(token),userId:user.id,expires:now+8*3600000});
 }
 const reward=applyVerifiedRewards(s,user.id,verified,now);
 return {token,...profile(s,user.id),awards:reward.awards};
}
