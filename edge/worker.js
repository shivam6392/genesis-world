import {createWorld,assertWorld,tickWorld,snapshot,leaderboard,GENOME,LIMITS,ValidationError,validateSpecies,publishSpecies} from '../server/src/engine.js';
const MAX_TICKS=8, TICK_MS=1400, MAX_BODY=8192, MAX_STATE_BYTES=1_500_000;
const WORLD_ID='genesis-prime';
const headers=()=>{
 const h=new Headers({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','X-Frame-Options':'DENY','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; object-src 'none'"});
 return h;
};
const httpError=(status,message)=>Object.assign(new Error(message),{status});
function output(status,value,h){return new Response(JSON.stringify(value),{status,headers:h});}
function config(env){
 const seed=Number(env.WORLD_SEED??101042);
 const tickMs=Number(env.TICK_MS??TICK_MS);
 if(!Number.isSafeInteger(seed)||seed<0||seed>4294967295||!Number.isSafeInteger(tickMs)||tickMs<100||tickMs>60000)throw httpError(503,'Invalid world configuration.');
 const db=env.DB??env.GENESIS_DB;
 if(!db)throw httpError(503,'World storage is not configured.');
 return {seed,tickMs,db};
}
function encodeState(state){
 const encoded=JSON.stringify(state);
 if(new TextEncoder().encode(encoded).byteLength>MAX_STATE_BYTES)throw httpError(503,'World reached its storage limit.');
 return encoded;
}
async function loadRow(db){
 return db.prepare('SELECT snapshot, revision, advanced_at FROM genesis_world_state WHERE world_id = ?').bind(WORLD_ID).first();
}
function parseRow(row){
 if(!row||typeof row.snapshot!=='string'||!Number.isSafeInteger(row.revision)||row.revision<0||!Number.isSafeInteger(row.advanced_at)||row.advanced_at<0)throw httpError(503,'World state unavailable.');
 if(new TextEncoder().encode(row.snapshot).byteLength>MAX_STATE_BYTES)throw httpError(503,'World storage limit exceeded.');
 return assertWorld(JSON.parse(row.snapshot));
}
export async function readWorld(env,now=Date.now(),advance=true){
 const {seed,tickMs,db}=config(env);
 let row=await loadRow(db);
 if(!row){
  await db.prepare('INSERT OR IGNORE INTO genesis_world_state (world_id, snapshot, revision, advanced_at) VALUES (?, ?, 0, ?)').bind(WORLD_ID,encodeState(createWorld(seed)),now).run();
  row=await loadRow(db);
 }
 let state=parseRow(row);
 const pending=Math.max(0,Math.floor((now-row.advanced_at)/tickMs));
 const steps=advance?Math.min(MAX_TICKS,pending):0;
 if(!steps)return {state,backlogTicks:pending,advancedTicks:0};
 tickWorld(state,steps);
 const advancedAt=row.advanced_at+steps*tickMs;
 const updated=await db.prepare('UPDATE genesis_world_state SET snapshot = ?, revision = revision + 1, advanced_at = ? WHERE world_id = ? AND revision = ?').bind(encodeState(state),advancedAt,WORLD_ID,row.revision).run();
 if(updated.meta?.changes===1)return {state,backlogTicks:pending-steps,advancedTicks:steps};
 // Another request won the compare-and-swap. Never recompute additional ticks
 // in this request: read the committed winner and allow future demand to progress.
 row=await loadRow(db);state=parseRow(row);
 return {state,backlogTicks:Math.max(0,Math.floor((now-row.advanced_at)/tickMs)),advancedTicks:0};
}
async function readBody(request){
 if((request.headers.get('content-type')??'').split(';')[0].trim().toLowerCase()!=='application/json')throw httpError(415,'Content type must be application/json.');
 if(Number(request.headers.get('content-length')??0)>MAX_BODY)throw httpError(413,'Request body exceeds 8 KiB.');
 if(!request.body)throw httpError(400,'Invalid JSON.');
 const reader=request.body.getReader();const chunks=[];let size=0;
 try{
  while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>MAX_BODY){await reader.cancel();throw httpError(413,'Request body exceeds 8 KiB.');}chunks.push(value);}
 }finally{reader.releaseLock();}
 const body=new Uint8Array(size);let offset=0;for(const c of chunks){body.set(c,offset);offset+=c.byteLength;}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body));}catch{throw httpError(400,'Invalid JSON.');}
}
// Bounded edge-specific preview: same deterministic engine, fewer ticks to
// reduce shared Worker CPU use, without modifying the global snapshot.
function preview(payload,seed){
 const trial=createWorld(seed);const species=publishSpecies(trial,validateSpecies(payload),'Local preview');tickWorld(trial,MAX_TICKS);
 return {species:trial.species.find(s=>s.id===species.id),tick:trial.tick,population:trial.creatures.length,events:trial.events.slice(0,5),note:'Eight-tick deterministic private preview on the edge; not a forecast or global publication.'};
}
export async function handleApi(request,env,now=Date.now()){
 const h=headers(),url=new URL(request.url),route=url.pathname;
 const origin=request.headers.get('Origin');
 if(origin&&origin!==url.origin&&origin!==env.WEB_ORIGIN)return output(403,{error:'Origin not allowed.'},h);
 if(origin===env.WEB_ORIGIN){h.set('Access-Control-Allow-Origin',origin);h.set('Vary','Origin');}
 try{
  if(request.method==='OPTIONS'){
   h.set('Access-Control-Allow-Methods','GET, POST, OPTIONS');h.set('Access-Control-Allow-Headers','Content-Type');
   return new Response(null,{status:204,headers:h});
  }
  if(route==='/api/species'&&request.method==='POST')return output(403,{error:'Global species publishing is disabled pending authenticated moderation. You can still run a private species preview.'},h);
  if(route==='/api/schema'&&request.method==='GET')return output(200,{genome:GENOME,limits:LIMITS,diets:['herbivore','carnivore','omnivore']},h);
  if(route==='/api/species/preview'&&request.method==='POST'){
   const body=await readBody(request);
   const {seed}=config(env);
   return output(200,preview(body,seed),h);
  }
  if(request.method!=='GET'||!['/api/health','/api/world','/api/species','/api/leaderboard','/api/events'].includes(route))return output(404,{error:'Not found'},h);
  const {state,backlogTicks,advancedTicks}=await readWorld(env,now,route!=='/api/health');
  const timing={mode:'edge-d1-lazy',backlogTicks,advancedTicks,maxTicksPerRequest:MAX_TICKS};
  if(route==='/api/health')return output(200,{status:'ok',tick:state.tick,worldId:state.worldId,persistence:'d1',realtime:'sse-reconnect',guestPublish:false,...timing},h);
  if(route==='/api/world')return output(200,{...snapshot(state),simulation:timing},h);
  if(route==='/api/species')return output(200,state.species,h);
  if(route==='/api/leaderboard')return output(200,leaderboard(state),h);
  h.set('Content-Type','text/event-stream; charset=utf-8');h.set('Cache-Control','no-cache, no-transform');
  return new Response('retry: 4000\n\nevent: world\ndata: '+JSON.stringify({...snapshot(state),simulation:timing})+'\n\n',{headers:h});
 }catch(error){
  if(error instanceof ValidationError)return output(400,{error:error.message},h);
  if(error.status&&error.status<500)return output(error.status,{error:error.message},h);
  // Don't log storage exceptions, connections, payloads, or environment values.
  return output(503,{status:'degraded',error:'World service unavailable. Retry later.'},h);
 }
}
export default {fetch(request,env){return handleApi(request,env);}};
