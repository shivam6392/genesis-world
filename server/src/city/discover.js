import {CityError} from './model.js';
const CACHE_TTL=5*60*1000,MAX_CACHE=32,MAX_ACTIVE=2;
const validLogin=s=>typeof s==='string'&&/^[a-z\d](?:[a-z\d-]{0,37}[a-z\d])?$/i.test(s)&&!s.includes('--');
// Accept only a clearly self-declared country as a broad regional label.
// Do not geocode free-form locations, infer nationality, or retain exact addresses.
const regionNames=new Intl.DisplayNames(['en'],{type:'region'});
const countryCodes='IN PK BD LK NP BT US GB CA AU NZ DE FR IT ES NL BE CH AT PT SE NO DK FI IE PL CZ RO HU GR UA TR BR AR MX CL CO PE ZA NG KE EG MA AE SA QA SG JP KR CN TW HK ID MY TH VN PH RU IL IR IQ JO OM BH KW'.split(' ');
function publicRegion(location){
 if(typeof location!=='string'||location.length>160)return {country:'GLOBAL',profileLocation:null};
 const tail=location.trim().split(/[,;|]/).at(-1).trim().toLowerCase();
 const aliases={'uk':'GB','united kingdom':'GB','united states':'US','usa':'US','u.s.a.':'US','south korea':'KR','uae':'AE'};
 const code=aliases[tail]??countryCodes.find(c=>regionNames.of(c)?.toLowerCase()===tail);
 return code?{country:code,profileLocation:regionNames.of(code)}:{country:'GLOBAL',profileLocation:null};
}
export function createDiscovery({fetchImpl=fetch,clock=Date.now,clientId=process.env.GITHUB_CLIENT_ID??'',clientSecret=process.env.GITHUB_CLIENT_SECRET??''}={}){
 const cache=new Map();let active=0,blockedUntil=0;
 const authorization=clientId&&clientSecret?'Basic '+Buffer.from(clientId+':'+clientSecret).toString('base64'):null;
 async function api(path){
  const response=await fetchImpl('https://api.github.com'+path,{headers:{Accept:'application/vnd.github+json','User-Agent':'GenesisWorld-public-discovery','X-GitHub-Api-Version':'2022-11-28',...(authorization?{Authorization:authorization}:{})},signal:AbortSignal.timeout(5000),redirect:'error'});
  if(response.status===404)throw new CityError(404,'Public GitHub profile not found.');
  if(response.status===429||response.status===403){const retry=Number(response.headers.get('retry-after')||0),reset=Number(response.headers.get('x-ratelimit-reset')||0)*1000;blockedUntil=Math.max(clock()+60000,retry?clock()+retry*1000:0,response.headers.get('x-ratelimit-remaining')==='0'?reset:0);throw new CityError(429,'GitHub public API limit reached; try later.');}
  if(!response.ok)throw new CityError(503,'GitHub public preview unavailable.');
  return response.json();
 }
 return async login=>{
  if(!validLogin(login))throw new CityError(400,'Enter a valid GitHub username.');
  const key=login.toLowerCase(),prior=cache.get(key),now=clock();
  if(prior&&prior.expires>now)return prior.value;
  if(now<blockedUntil)throw new CityError(429,'GitHub public API cooldown; try later.');
  if(active>=MAX_ACTIVE)throw new CityError(429,'Public discovery busy; try later.');
  active++;
  try{
   const user=await api('/users/'+encodeURIComponent(login));
   if(!validLogin(user.login)||user.login.toLowerCase()!==key||!Number.isSafeInteger(user.id)||user.id<=0||user.type!=='User')throw new CityError(404,'Public individual GitHub profile not found.');
   const search=new URLSearchParams({q:'is:pr is:merged is:public author:'+user.login,per_page:'1'});
   const result=await api('/search/issues?'+search);
   const merged=result.total_count;
   if(!Number.isSafeInteger(merged)||merged<0)throw new CityError(503,'GitHub public metric unavailable.');
   const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
   const value={preview:true,login:user.login,displayName:typeof user.name==='string'?user.name.slice(0,100):null,...publicRegion(user.location),profileUrl:'https://github.com/'+user.login,publicRepos:count(user.public_repos),followers:count(user.followers),mergedPublicPullRequests:merged,partial:result.incomplete_results===true,illustrativeHouseTier:merged>=6?'tower':merged>=3?'two-floors':merged>=1?'villa':'starter',verifiedRewards:false,stored:false,note:'Public API preview only. Merged count may include own repositories and self merges, and search indexes can be incomplete. It is not verified GENESIS XP and grants no credits, rankings, land or account.'};
   if(cache.size>=MAX_CACHE){for(const [k,v] of cache){if(v.expires<=now)cache.delete(k);}if(cache.size>=MAX_CACHE)cache.delete(cache.keys().next().value);}
   cache.set(key,{expires:now+CACHE_TTL,value});return value;
  }catch(e){if(e instanceof CityError)throw e;throw new CityError(503,'GitHub public preview unavailable.');}finally{active--;}
 };
}
