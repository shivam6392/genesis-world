import path from 'node:path';
import {CityError,catalog,authenticate,guest,profile,revoke,construct,world,interpret,applyVerifiedRewards,cityLeaderboard,updateProfile,loginVerifiedGitHub} from './model.js';
import {createDiscovery} from './discover.js';
import {CityFileStore,CityPostgresStore} from './store.js';
const MAX_BODY=8192,MAX_SESSIONS=32;
const send=(res,status,data)=>{if(res.destroyed)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
const token=req=>String(req.headers.authorization??'').match(/^Bearer ([A-Za-z0-9_-]{43})$/i)?.[1];
function json(req){return new Promise((resolve,reject)=>{
 if(String(req.headers['content-type']??'').split(';')[0].trim().toLowerCase()!=='application/json'){req.resume();return reject(new CityError(415,'Content type must be application/json.'));}
 if(Number(req.headers['content-length']??0)>MAX_BODY){req.resume();return reject(new CityError(413,'Request body exceeds 8 KiB.'));}
 let size=0,parts=[],settled=false;
 req.on('data',chunk=>{if(settled)return;size+=chunk.length;if(size>MAX_BODY){settled=true;parts=[];reject(new CityError(413,'Request body exceeds 8 KiB.'));return;}parts.push(chunk);});
 req.on('end',()=>{if(settled)return;try{resolve(JSON.parse(Buffer.concat(parts).toString('utf8')));}catch{reject(new CityError(400,'Invalid JSON.'));}});
 req.on('error',reject);
});}

export async function createCityService({databaseUrl=process.env.DATABASE_URL??'',file=process.env.CITY_FILE??path.resolve('data/city.json'),logger=console,origin=process.env.WEB_ORIGIN??''}={}){
 const store=await (databaseUrl?new CityPostgresStore(databaseUrl):new CityFileStore(file)).init();
 let queue=Promise.resolve(),stopped=false;
 const streams=new Set(),buckets=new Map(),discover=createDiscovery();
 function limit(req,category){let now=Date.now(),ip=req.socket.remoteAddress??'unknown';if(buckets.size>=1024&&!buckets.has(ip)){for(const [k,v] of buckets)if(v.until<now)buckets.delete(k);if(buckets.size>=1024)throw new CityError(429,'Rate limit exceeded.');}let b=buckets.get(ip);if(!b||b.until<now){b={until:now+60000,guest:0,write:0,read:0,discover:0};buckets.set(ip,b);}b[category]++;if(b[category]>{guest:3,write:30,read:180,discover:15}[category])throw Object.assign(new CityError(429,'Rate limit exceeded.'),{retryAfter:Math.max(1,Math.ceil((b.until-now)/1000))});}
 function publish(state){const data='event: city\ndata: '+JSON.stringify(world(state))+'\n\n';for(const res of streams){if(res.destroyed||res.writableEnded){streams.delete(res);continue;}if(!res.write(data)){streams.delete(res);res.end();}}}
 function mutate(fn){
  const task=queue.catch(()=>{}).then(async()=>{if(stopped)throw new CityError(503,'City unavailable.');
   for(let retry=0;retry<4;retry++){const state=await store.read(),version=state.version;const out=fn(state);if(out?.changed===false)return out.result;state.version++;if(await store.cas(version,state)){publish(state);return out?.result??out;}}
   throw new CityError(409,'City changed concurrently; retry with the same request ID.');
  });queue=task;return task;
 }
 const resolveSession=async bearer=>{const state=await store.read();return profile(state,authenticate(state,bearer));};
 const applyRewards=async (bearer,verified)=>mutate(s=>applyVerifiedRewards(s,authenticate(s,bearer),verified));
 const {createGitHubOAuth}=await import('./github-oauth.js');
 const loginVerified=verified=>mutate(s=>loginVerifiedGitHub(s,verified));
 const oauth=createGitHubOAuth({resolveSession,applyRewards,loginVerified,origin,logger});
 async function handle(req,res,pathname){
  if(!pathname.startsWith('/api/city/'))return false;
  try{
   const route=pathname.slice('/api/city/'.length),method=req.method;
   limit(req,method==='POST'?(route==='guest'?'guest':'write'):(route==='discover'?'discover':'read'));
   if(route.startsWith('github/'))return await oauth.handle(req,res,route,token(req));
   if(method==='GET'&&route==='catalog'){send(res,200,catalog);return true;}
   if(method==='GET'&&route==='discover'){send(res,200,await discover(new URL(req.url,'http://localhost').searchParams.get('login')));return true;}
   if(method==='GET'&&route==='leaderboard'){send(res,200,cityLeaderboard(await store.read(),new URL(req.url,'http://localhost').searchParams.get('country')??'GLOBAL'));return true;}
   if(method==='GET'&&route==='world'){send(res,200,world(await store.read()));return true;}
   if(method==='GET'&&route==='me'){const state=await store.read();send(res,200,profile(state,authenticate(state,token(req))));return true;}
   if(method==='POST'&&route==='guest'){req.resume();send(res,201,await mutate(s=>guest(s)));return true;}
   if(method==='POST'&&route==='logout'){req.resume();send(res,200,await mutate(s=>revoke(s,token(req))));return true;}
   if(method==='POST'&&route==='profile'){const body=await json(req);send(res,200,await mutate(s=>updateProfile(s,authenticate(s,token(req)),body)));return true;}
   if(method==='POST'&&route==='construction'){const body=await json(req);send(res,200,await mutate(s=>construct(s,authenticate(s,token(req)),body)));return true;}
   if(method==='POST'&&route==='interpret'){const body=await json(req);send(res,200,interpret(body?.text));return true;}
   if(method==='GET'&&route==='events'){
    if(streams.size>=MAX_SESSIONS)throw new CityError(503,'Spectator limit reached.');
    const current=world(await store.read());
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
    res.write('retry: 3000\n\nevent: city\ndata: '+JSON.stringify(current)+'\n\n');
    streams.add(res);const heartbeat=setInterval(()=>{if(!res.write(': heartbeat\n\n'))res.end();},15000);heartbeat.unref();res.on('close',()=>{streams.delete(res);clearInterval(heartbeat);});return true;
   }
   send(res,404,{error:'Not found'});
  }catch(e){if(!(e instanceof CityError))logger.error?.('City request failed.');if(!res.headersSent){if(Number.isSafeInteger(e.retryAfter))res.setHeader('Retry-After',String(e.retryAfter));send(res,e instanceof CityError?e.status:503,{error:e instanceof CityError?e.message:'City storage unavailable.'});}else res.end();}
  return true;
 }
 return {handle,loginVerified,applyRewards,applyVerifiedGitHubRewards:applyRewards,resolveSession,async close(){stopped=true;for(const res of streams)res.end();await queue.catch(()=>{});await store.close();}};
}
