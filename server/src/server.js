import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {EventEmitter} from 'node:events';
import {randomUUID} from 'node:crypto';
import {LIMITS,GENOME,ValidationError,publishSpecies,tickWorld,snapshot,leaderboard,previewSpecies} from './engine.js';
import {Store,PostgresStore} from './persistence.js';
import {createCityService} from './city/index.js';
const ROOT=path.resolve(fileURLToPath(new URL('../../web/dist',import.meta.url)));
const MINUTE=60_000, MAX_BODY=8192, MAX_CLIENTS=48, MAX_BUCKETS=1024;
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.mjs':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.woff2':'font/woff2','.json':'application/json; charset=utf-8'};
function baseHeaders(res){
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','DENY');
  res.setHeader('Permissions-Policy','camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'");
}
function respond(res,status,value){
  if(res.destroyed)return;
  res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(value));
}
function readJson(req){
  return new Promise((resolve,reject)=>{
    if(String(req.headers['content-type']??'').split(';')[0].trim().toLowerCase()!=='application/json'){req.resume();reject(Object.assign(new Error('Content type must be application/json.'),{status:415}));return;}
    if(Number(req.headers['content-length']??0)>MAX_BODY){req.resume();reject(Object.assign(new Error('Request body exceeds 8 KiB.'),{status:413}));return;}
    let size=0,chunks=[],settled=false;
    req.on('data',chunk=>{if(settled)return;size+=chunk.length;if(size>MAX_BODY){settled=true;chunks=[];reject(Object.assign(new Error('Request body exceeds 8 KiB.'),{status:413}));return;}chunks.push(chunk);});
    req.on('end',()=>{if(settled)return;try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));}catch{reject(new ValidationError('Invalid JSON.'));}});
    req.on('error',reject);
  });
}
async function serveStatic(req,res,pathname,root){
  if(!['GET','HEAD'].includes(req.method))return false;
  let decoded;try{decoded=decodeURIComponent(pathname);}catch{return false;}
  if(decoded.includes('\0')||decoded.split('/').some(p=>p==='..'||p.startsWith('.')))return false;
  let rel=decoded==='/'?'index.html':decoded.slice(1);
  if(rel.includes('\\'))return false;
  let filepath=path.resolve(root,rel);
  if(!filepath.startsWith(root+path.sep))return false;
  try{let stat=await fs.stat(filepath);if(!stat.isFile())throw new Error('not a file');}
  catch{
    if(path.extname(rel))return false;
    filepath=path.join(root,'index.html');try{await fs.access(filepath);}catch{return false;}
  }
  const type=MIME[path.extname(filepath).toLowerCase()]??'application/octet-stream';
  const bytes=await fs.readFile(filepath);
  res.writeHead(200,{'Content-Type':type,'Content-Length':bytes.length,'Cache-Control':filepath.includes(path.sep+'assets'+path.sep)?'public, max-age=31536000, immutable':'no-cache'});
  res.end(req.method==='HEAD'?undefined:bytes);return true;
}
export async function createServer({file=process.env.WORLD_FILE??path.resolve('data/genesis.json'),seed=Number(process.env.WORLD_SEED??101042),intervalMs=Number(process.env.TICK_MS??1400),origin=process.env.WEB_ORIGIN??process.env.RENDER_EXTERNAL_URL??'',databaseUrl=process.env.DATABASE_URL??'',allowGuestPublish=process.env.ALLOW_GUEST_PUBLISH===undefined?process.env.NODE_ENV!=='production':process.env.ALLOW_GUEST_PUBLISH==='true',autoTick=true,staticRoot=ROOT,logger=console,maxClients=MAX_CLIENTS,cityFile=process.env.CITY_FILE??file+'.city'}={}){
  if(!Number.isFinite(intervalMs)||intervalMs<100||intervalMs>60_000)throw new Error('TICK_MS must be between 100 and 60000.');
  const store=databaseUrl?new PostgresStore(databaseUrl):new Store(file);let state=await store.load(seed);
  const city=await createCityService({databaseUrl,file:cityFile,logger,origin}).catch(async error=>{await store.close?.();throw error;});
  const stream=new EventEmitter();stream.setMaxListeners(0);
  const sessions=new Set(),buckets=new Map();let queue=Promise.resolve(),storageError=null,stopped=false;
  const rate=(req,isWrite)=>{
    const now=Date.now(),key=req.socket.remoteAddress??'unknown';
    if(buckets.size>=MAX_BUCKETS&&!buckets.has(key)){
      for(const [k,v] of buckets)if(v.reset<=now)buckets.delete(k);
      if(buckets.size>=MAX_BUCKETS)return false;
    }
    let b=buckets.get(key);
    if(!b||b.reset<=now){b={reset:now+MINUTE,read:0,write:0};buckets.set(key,b);}
    b.read++;if(isWrite)b.write++;
    return b.read<=240&&b.write<=10;
  };
  const mutate=(fn)=>{
    const operation=queue.catch(()=>{}).then(async()=>{
      if(stopped||storageError)throw Object.assign(new Error('World storage is unavailable.'),{status:503});
      if(store.refreshWriter){
        try{
          const handover=await store.refreshWriter();
          if(handover.state)state=handover.state;
          if(!handover.writable){stream.emit('world',JSON.stringify(snapshot(state)));throw Object.assign(new Error('World is temporarily read-only during writer handover.'),{status:503});}
        }catch(e){if(e.status===503)throw e;storageError=e;throw Object.assign(new Error('World storage is unavailable.'),{status:503});}
      }
      const candidate=structuredClone(state);
      const result=fn(candidate);
      try{await store.save(candidate);}catch(e){storageError=e;logger.error?.('World snapshot failed ('+(databaseUrl?'postgresql':'atomic-file')+').');throw Object.assign(new Error('World storage is unavailable.'),{status:503});}
      state=candidate;
      const image=JSON.stringify(snapshot(state));
      stream.emit('world',image);
      return result;
    });
    queue=operation;return operation;
  };
  const tick=()=>mutate(w=>{tickWorld(w);return w.tick;});
  let timer;
  const schedule=()=>{
    if(stopped||!autoTick)return;
    timer=setTimeout(async()=>{try{await tick();}catch(e){if(!stopped&&storageError)logger.warn?.('Tick paused: world state unavailable.');}if(!storageError)schedule();},intervalMs);
    timer.unref?.();
  };
  const server=http.createServer(async(req,res)=>{
    baseHeaders(res);
    const started=Date.now(),id=randomUUID();res.setHeader('X-Request-Id',id);
    try{
      const u=new URL(req.url,'http://localhost');const pathname=u.pathname;
      if(!pathname.startsWith('/api/')){
        if(await serveStatic(req,res,pathname,staticRoot))return;
        return respond(res,404,{error:'Not found'});
      }
      const requestedOrigin=req.headers.origin;
      const localOrigin=(req.socket.encrypted?'https://':'http://')+req.headers.host;
      if(requestedOrigin&&requestedOrigin!==origin&&requestedOrigin!==localOrigin)return respond(res,403,{error:'Origin not allowed'});
      if(origin&&requestedOrigin===origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
      if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, Authorization'});return res.end();}
      if(pathname.startsWith('/api/city/')){await city.handle(req,res,pathname);return;}
      const isWrite=req.method==='POST';
      if(!rate(req,isWrite)){res.setHeader('Retry-After','60');return respond(res,429,{error:'Rate limit exceeded. Retry in one minute.'});}
      if(req.method==='GET'&&pathname==='/api/health')return respond(res,storageError?503:200,{status:storageError?'degraded':'ok',tick:state.tick,worldId:state.worldId,persistence:databaseUrl?'postgresql':'atomic-file',realtime:'sse',guestPublish:allowGuestPublish});
      if(req.method==='GET'&&pathname==='/api/world'){return respond(res,200,snapshot(state));}
      if(req.method==='GET'&&pathname==='/api/species')return respond(res,200,state.species);
      if(req.method==='GET'&&pathname==='/api/leaderboard')return respond(res,200,leaderboard(state));
      if(req.method==='GET'&&pathname==='/api/schema')return respond(res,200,{genome:GENOME,limits:LIMITS,diets:['herbivore','carnivore','omnivore']});
      if(req.method==='GET'&&pathname==='/api/events'){
        if(sessions.size>=maxClients)return respond(res,503,{error:'Spectator limit reached.'});
        res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-cache, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});
        sessions.add(res);
        const close=()=>{sessions.delete(res);stream.off('world',send);clearInterval(heartbeat);};
        let blocked=false;res.on('drain',()=>{blocked=false;});
        const send=image=>{if(res.destroyed||res.writableEnded){close();return;}if(blocked){close();res.end();return;}blocked=!res.write('event: world\ndata: '+image+'\n\n');};
        const heartbeat=setInterval(()=>{if(blocked){close();res.end();return;}blocked=!res.write(': heartbeat\n\n');},15_000);heartbeat.unref?.();
        res.on('close',close);res.on('error',close);
        res.write('retry: 3000\n\n');
        send(JSON.stringify(snapshot(state)));
        if(!res.writableEnded)stream.on('world',send);
        return;
      }
      if(req.method==='POST'&&pathname==='/api/species'){
        if(!allowGuestPublish){req.resume();return respond(res,403,{error:'Global species publishing is disabled on this server. You can still run a private species preview.'});}
        const payload=await readJson(req);
        const result=await mutate(w=>publishSpecies(w,payload,'Guest'));
        return respond(res,201,result);
      }
      if(req.method==='POST'&&pathname==='/api/species/preview'){
        return respond(res,200,previewSpecies(await readJson(req),state.seed));
      }
      respond(res,404,{error:'Not found'});
    }catch(e){
      if(!(e instanceof ValidationError)&&!e.status)logger.error?.('Unexpected request failure',id);
      if(!res.headersSent)respond(res,e instanceof ValidationError?400:e.status??500,{error:e instanceof ValidationError||e.status?e.message:'Internal server error.',requestId:id});
      else res.end();
    }finally{
      if(process.env.LOG_REQUESTS==='1')logger.info?.(JSON.stringify({id,method:req.method,status:res.statusCode,elapsedMs:Date.now()-started}));
    }
  });
  server.requestTimeout=10_000;server.headersTimeout=10_000;server.keepAliveTimeout=5_000;server.maxHeadersCount=64;
  schedule();
  return {server,tick,getState:()=>structuredClone(state),async close(){
    stopped=true;clearTimeout(timer);for(const res of sessions)res.end();sessions.clear();
    await queue.catch(()=>{});await city.close();await store.close?.();
    if(server.listening){server.closeIdleConnections?.();await new Promise((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}
  }};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const port=Number(process.env.PORT??3001);
  let app;try{app=await createServer();}catch{console.error('GENESIS startup failed: check storage availability, configuration, and single-writer ownership.');process.exit(1);}
  app.server.listen(port,process.env.HOST??'0.0.0.0',()=>console.log('GENESIS server listening on '+port));
  const stop=async()=>{await app.close();process.exit(0);};
  process.once('SIGTERM',stop);process.once('SIGINT',stop);
}
