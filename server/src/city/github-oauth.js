import {randomBytes,createHash} from 'node:crypto';
import {retrievePublicRewards} from './github-rewards.js';

const hash=v=>createHash('sha256').update(v).digest('base64url');
const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
export function createGitHubOAuth({resolveSession,applyRewards,origin=process.env.WEB_ORIGIN||process.env.RENDER_EXTERNAL_URL||'',logger=console,clientId=process.env.GITHUB_CLIENT_ID||'',clientSecret=process.env.GITHUB_CLIENT_SECRET||'',fetchImpl=fetch,now=Date.now}={}){
 let base;try{const u=new URL(origin);if(u.protocol==='https:'||u.hostname==='localhost'&&u.protocol==='http:')base=u.origin;}catch{}
 const callback=base?base+'/api/city/github/callback':'';
 const configured=Boolean(base&&clientId&&clientSecret);
 const pending=new Map();
 const redirect=(res,result)=>{res.writeHead(303,{Location:base+'/?github='+result+'#city','Cache-Control':'no-store','Referrer-Policy':'no-referrer'});res.end();};
 async function handle(req,res,route,bearer){
  const method=req.method;
  if(method==='GET'&&route==='github/status'){json(res,200,{configured});return true;}
  if(!configured){json(res,503,{error:'GitHub OAuth is not configured on this deployment.'});return true;}
  if(method==='POST'&&route==='github/start'){
   req.resume();try{await resolveSession(bearer);}catch{json(res,401,{error:'Valid builder session required.'});return true;}
   const t=now();for(const [key,item] of pending)if(item.expires<=t)pending.delete(key);
   if(pending.size>=128){json(res,429,{error:'Too many pending sign-ins. Try again shortly.'});return true;}
   const state=randomBytes(32).toString('base64url'),verifier=randomBytes(48).toString('base64url');
   pending.set(hash(state),{bearer,verifier,expires:t+5*60000});
   const params=new URLSearchParams({client_id:clientId,redirect_uri:callback,scope:'read:user',state,code_challenge:hash(verifier),code_challenge_method:'S256',allow_signup:'false'});
   json(res,200,{url:'https://github.com/login/oauth/authorize?'+params});return true;
  }
  if(method==='GET'&&route==='github/callback'){
   const url=new URL(req.url,base),state=url.searchParams.get('state'),code=url.searchParams.get('code');
   if(!state||!/^[A-Za-z0-9_-]{43}$/.test(state)){redirect(res,'error');return true;}
   const key=hash(state),entry=pending.get(key);pending.delete(key);
   if(!entry||entry.expires<=now()||!code||code.length>512||url.searchParams.has('error')){redirect(res,'error');return true;}
   try{
    await resolveSession(entry.bearer);
    const response=await fetchImpl('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,code,redirect_uri:callback,code_verifier:entry.verifier}),redirect:'error',signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw new Error('GitHub exchange failed.');
    const result=await response.json();
    if(typeof result.access_token!=='string'||result.error)throw new Error('GitHub authorization rejected.');
    const verified=await retrievePublicRewards(result.access_token,{fetchImpl,now:now()});
    await applyRewards(entry.bearer,verified);
    redirect(res,'linked');
   }catch{logger.warn?.('GitHub linking was not completed.');redirect(res,'error');}
   return true;
  }
  json(res,404,{error:'Not found'});return true;
 }
 return {handle,configured};
}
