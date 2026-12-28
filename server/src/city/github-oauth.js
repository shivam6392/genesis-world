import {randomBytes,createHash} from 'node:crypto';
import {retrievePublicRewards} from './github-rewards.js';

const hash=v=>createHash('sha256').update(v).digest('base64url');
const random=()=>randomBytes(32).toString('base64url');
const json=(res,status,data,headers={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...headers});res.end(JSON.stringify(data));};
const cookie=(req,name)=>String(req.headers?.cookie??'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.split('=')[1]??'';
export function createGitHubOAuth({resolveSession,applyRewards,loginVerified,origin=process.env.WEB_ORIGIN||process.env.RENDER_EXTERNAL_URL||'',logger=console,clientId=process.env.GITHUB_CLIENT_ID||'',clientSecret=process.env.GITHUB_CLIENT_SECRET||'',fetchImpl=fetch,now=Date.now}={}){
 let base;try{const u=new URL(origin);if(u.protocol==='https:'||u.hostname==='localhost'&&u.protocol==='http:')base=u.origin;}catch{}
 const callback=base?base+'/api/city/github/callback':'';
 const configured=Boolean(base&&clientId&&clientSecret);
 const pending=new Map(),finished=new Map();
 const bake=(name,value,path,age,sameSite='Lax')=>name+'='+value+'; Path='+path+'; HttpOnly; SameSite='+sameSite+'; Max-Age='+age+(base?.startsWith('https:')?'; Secure':'');
 const flowCookie=(value,age)=>bake('genesis_oauth_flow',value,'/api/city/github',age);
 const finishCookie=(value,age)=>bake('genesis_oauth_finish',value,'/api/city/github/finish',age,'Strict');
 const redirect=(res,result,cookies=[flowCookie('',0)])=>{res.writeHead(303,{Location:base+'/?github='+result+'#city','Cache-Control':'no-store','Referrer-Policy':'no-referrer','Set-Cookie':cookies});res.end();};
 function prune(t){for(const table of [pending,finished])for(const [key,item] of table)if(item.expires<=t)table.delete(key);}
 async function handle(req,res,route,bearer){
  const method=req.method;
  if(method==='GET'&&route==='github/status'){json(res,200,{configured,persistentLogin:configured&&typeof loginVerified==='function'});return true;}
  if(!configured){json(res,503,{error:'GitHub OAuth is not configured on this deployment.'});return true;}
  if(method==='POST'&&route==='github/start'){
   req.resume();
   const login=!bearer;
   if(login&&typeof loginVerified!=='function'){json(res,503,{error:'Persistent sign-in is unavailable.'});return true;}
   if(!login){try{await resolveSession(bearer);}catch{json(res,401,{error:'Valid builder session required.'});return true;}}
   const t=now();prune(t);
   if(pending.size>=128){json(res,429,{error:'Too many pending sign-ins. Try again shortly.'});return true;}
   const state=random(),binding=random(),verifier=randomBytes(48).toString('base64url');
   pending.set(hash(state),{bind:hash(binding),bearer,login,verifier,expires:t+5*60000});
   const params=new URLSearchParams({client_id:clientId,redirect_uri:callback,scope:'read:user',state,code_challenge:hash(verifier),code_challenge_method:'S256',allow_signup:'false'});
   json(res,200,{url:'https://github.com/login/oauth/authorize?'+params},{'Set-Cookie':flowCookie(binding,300)});return true;
  }
  if(method==='GET'&&route==='github/callback'){
   const url=new URL(req.url,base),state=url.searchParams.get('state'),code=url.searchParams.get('code');
   if(!state||!/^[A-Za-z0-9_-]{43}$/.test(state)){redirect(res,'error');return true;}
   const key=hash(state),entry=pending.get(key),binding=cookie(req,'genesis_oauth_flow');
   if(!entry||entry.expires<=now()||!binding||hash(binding)!==entry.bind){redirect(res,'error');return true;}
   pending.delete(key);
   if(!code||code.length>512||url.searchParams.has('error')){redirect(res,'error');return true;}
   try{
    if(!entry.login)await resolveSession(entry.bearer);
    const response=await fetchImpl('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,code,redirect_uri:callback,code_verifier:entry.verifier}),redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('GitHub exchange failed.');
    const result=await response.json();
    if(typeof result.access_token!=='string'||result.error)throw new Error('GitHub authorization rejected.');
    const verified=await retrievePublicRewards(result.access_token,{fetchImpl,now:now()});
    if(entry.login){
     prune(now());if(finished.size>=128)throw new Error('Login queue full.');
     const login=await loginVerified(verified),ticket=random();
     finished.set(hash(ticket),{login,expires:now()+2*60000});
     redirect(res,'login',[flowCookie('',0),finishCookie(ticket,120)]);return true;
    }
    await applyRewards(entry.bearer,verified);
    redirect(res,'linked');
   }catch{logger.warn?.('GitHub linking or login was not completed.');redirect(res,'error');}
   return true;
  }
  if(method==='POST'&&route==='github/finish'){
   req.resume();const ticket=cookie(req,'genesis_oauth_finish'),entry=ticket?finished.get(hash(ticket)):null;
   if(ticket)finished.delete(hash(ticket));
   const clear={'Set-Cookie':finishCookie('',0)};
   if(!entry||entry.expires<=now()){json(res,401,{error:'Sign-in ticket expired or already used.'},clear);return true;}
   json(res,200,entry.login,clear);return true;
  }
  json(res,404,{error:'Not found'});return true;
 }
 return {handle,configured};
}
