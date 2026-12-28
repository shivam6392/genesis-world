/**
 * Official GitHub, read-only, public-activity scoring. This does not grant rewards
 * by itself: the authoritative economy must transactionally de-duplicate each
 * stable GitHub PR ID and bind the GitHub numeric identity to exactly one user.
 */
const USER_AGENT='GenesisWorld/0.2 (public contribution rewards)';
const VERSION='2026-03-10';
const nowISO=(t)=>new Date(t).toISOString();
const identity=(x)=>Number.isSafeInteger(x)&&x>0;
const goodName=(s)=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,100}$/.test(s);
export function scoreMergedPulls(pulls,userId,{now=Date.now(),days=30,maxItems=20,maxPerRepo=3}={}){
 if(!identity(userId))throw new TypeError('Expected verified GitHub numeric identity.');
 const min=now-days*86400000,seen=new Set(),byRepo=new Map(),awards=[];
 const candidates=[...pulls].sort((a,b)=>Date.parse(b.merged_at)-Date.parse(a.merged_at));
 for(const p of candidates){
  if(awards.length>=maxItems)break;
  const repo=p.base?.repo,author=p.user,merger=p.merged_by;
  const merged=Date.parse(p.merged_at);
  if(!identity(p.id)||seen.has(p.id)||!Number.isFinite(merged)||merged>now||merged<min||
  p.merged!==true||p.draft===true||author?.id!==userId||!identity(merger?.id)||merger.id===userId||
  repo?.private!==false||!identity(repo?.id)||repo.owner?.id===userId||repo.fork!==false||
  repo.archived===true||!(Number.isInteger(p.changed_files)&&p.changed_files>0))continue;
  const count=byRepo.get(repo.id)??0;if(count>=maxPerRepo)continue;
  if(!goodName(repo.owner?.login)||!goodName(repo.name)||!identity(p.number))continue;
  seen.add(p.id);byRepo.set(repo.id,count+1);
  awards.push({eventId:'github:merged-pr:'+p.id,githubUserId:userId,repositoryId:repo.id,
   url:'https://github.com/'+repo.owner.login+'/'+repo.name+'/pull/'+p.number,
   occurredAt:nowISO(merged),xp:100,credits:50,reason:'Third-party merged PR'});
 }
 return {policyVersion:1,windowDays:days,awards,xp:awards.reduce((n,a)=>n+a.xp,0),credits:awards.reduce((n,a)=>n+a.credits,0)};
}
export class GitHubApiError extends Error{
 constructor(status,retryAt){super('GitHub request failed ('+status+').');this.status=status;this.retryAt=retryAt??null;}
}
async function gh(endpoint,token,fetchImpl){
 const res=await fetchImpl('https://api.github.com'+endpoint,{headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'User-Agent':USER_AGENT,'X-GitHub-Api-Version':VERSION},signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!res.ok)throw new GitHubApiError(res.status,res.headers.get('retry-after')??res.headers.get('x-ratelimit-reset'));
 return res.json();
}
export async function retrievePublicRewards(token,{fetchImpl=fetch,now=Date.now()}={}){
 if(typeof token!=='string'||token.length<10||token.length>1024)throw new TypeError('Missing GitHub access token.');
 const user=await gh('/user',token,fetchImpl);
 if(!identity(user.id)||!goodName(user.login))throw new Error('Invalid GitHub account identity.');
 const start=new Date(now-30*86400000).toISOString().slice(0,10);
 const query=new URLSearchParams({q:'is:pr is:merged is:public author:'+user.login+' merged:>='+start,sort:'updated',order:'desc',per_page:'20'});
 const result=await gh('/search/issues?'+query,token,fetchImpl);
 const pulls=[];
 for(const item of (Array.isArray(result.items)?result.items:[]).slice(0,20)){
  // Never follow a user-controlled remote URL; reconstruct a fixed GitHub REST path.
  const match=String(item.repository_url??'').match(/^https:\/\/api\.github\.com\/repos\/([\w.-]+)\/([\w.-]+)$/);
  if(!match||!goodName(match[1])||!goodName(match[2])||!identity(item.number))continue;
  try{pulls.push(await gh('/repos/'+encodeURIComponent(match[1])+'/'+encodeURIComponent(match[2])+'/pulls/'+item.number,token,fetchImpl));}
  catch(e){if(e.status===404)continue;throw e;}
 }
 return {identity:{id:user.id,login:user.login},...scoreMergedPulls(pulls,user.id,{now})};
}
