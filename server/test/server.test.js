import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {once} from 'node:events';
import {createServer} from '../src/server.js';
const payload={name:'Lunar Forager',diet:'omnivore',color:'#86cdef',genome:{speed:1.4,size:1,metabolism:1,fertility:1.2,resilience:1},description:'A resilient herd.'};
const post=(base,route,body,headers={})=>fetch(base+route,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});
async function setup(dir,extra={}){
 const app=await createServer({file:path.join(dir,'world.json'),autoTick:false,databaseUrl:'',origin:'https://world.example',...extra});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
 return {app,base:'http://127.0.0.1:'+app.server.address().port};
}
test('HTTP contracts, validation, SSE snapshot, and restart durability',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'genesis-api-'));let app;
 try{
  let base;({app,base}=await setup(dir));
  const health=await fetch(base+'/api/health');assert.equal(health.status,200);assert.equal((await health.json()).persistence,'atomic-file');
  const initial=await (await fetch(base+'/api/world')).json();assert.equal(initial.tick,0);assert.equal(initial.species.length,4);
  const preview=await post(base,'/api/species/preview',payload);assert.equal(preview.status,200);
  assert.equal((await (await fetch(base+'/api/world')).json()).species.length,4);
  assert.equal((await post(base,'/api/species',{...payload,code:'x'})).status,400);
  assert.equal((await post(base,'/api/species',payload,{origin:'https://other.example'})).status,403);
  const pub=await post(base,'/api/species',payload,{origin:'https://world.example'});assert.equal(pub.status,201);assert.equal(pub.headers.get('access-control-allow-origin'),'https://world.example');const published=await pub.json();
  assert.equal((await post(base,'/api/species',payload)).status,400);
  assert.equal((await post(base,'/api/species',{...payload,description:'x'.repeat(9000)})).status,413);
  await app.tick();const view=await (await fetch(base+'/api/world')).json();assert.equal(view.tick,1);assert.ok(view.species.some(s=>s.id===published.id));
  assert.ok(Array.isArray(await (await fetch(base+'/api/leaderboard')).json()));
  assert.ok(Array.isArray(await (await fetch(base+'/api/species')).json()));
  const abort=new AbortController();const response=await fetch(base+'/api/events',{signal:abort.signal});assert.equal(response.status,200);
  const reader=response.body.getReader(),decoder=new TextDecoder();let data='';
  while(!data.includes('\n\ndata:')&&!data.includes('event: world\ndata:')){const {value,done}=await reader.read();if(done)break;data+=decoder.decode(value);}
  while(!data.split('data: ')[1]?.includes('\n\n')){const {value,done}=await reader.read();if(done)break;data+=decoder.decode(value);}
  assert.equal(JSON.parse(data.split('data: ')[1].split('\n\n')[0]).tick,1);abort.abort();await reader.cancel().catch(()=>{});
  await app.close();({app,base}=await setup(dir));assert.deepEqual(await (await fetch(base+'/api/world')).json(),view);
 }finally{await app?.close();await fs.rm(dir,{recursive:true,force:true});}
});
test('server ticks independently of browser and rejects excess write volume',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'genesis-auto-'));let app;
 try{let base;({app,base}=await setup(dir,{autoTick:true,intervalMs:100}));
 await new Promise(r=>setTimeout(r,400));assert.ok(app.getState().tick>=1);
 for(let i=0;i<10;i++)assert.equal((await post(base,'/api/species',{})).status,400);
 assert.equal((await post(base,'/api/species',payload)).status,429);
 }finally{await app?.close();await fs.rm(dir,{recursive:true,force:true});}
});

test('production gate rejects public guest publication but allows previews',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'genesis-readonly-'));let app;
 try{
  let base;({app,base}=await setup(dir,{allowGuestPublish:false}));
  const status=await (await fetch(base+'/api/health')).json();assert.equal(status.guestPublish,false);
  const before=await (await fetch(base+'/api/world')).json();
  const denied=await post(base,'/api/species',payload);assert.equal(denied.status,403);assert.match((await denied.json()).error,/private species preview/);
  assert.equal((await post(base,'/api/species/preview',payload)).status,200);
  assert.deepEqual(await (await fetch(base+'/api/world')).json(),before);
 }finally{await app?.close();await fs.rm(dir,{recursive:true,force:true});}
});
