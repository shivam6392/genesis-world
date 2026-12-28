import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import {once} from 'node:events';
import {newCity,guest,authenticate,construct,profile,interpret,revoke} from '../src/city/model.js';
import {createCityService} from '../src/city/index.js';
const form=(propertyId,requestId,assetId='chair',position={x:5,y:0,z:5})=>({action:'place',propertyId,requestId,assetId,position,rotation:{x:0,y:0,z:0},scale:{x:1,y:1,z:1},floor:0});
test('guest ownership, hashed session, expiry and revocation',()=>{
 const s=newCity(),g=guest(s,1000);assert.equal(g.wallet.balance,500);assert.notEqual(s.sessions[0].hash,g.token);assert.equal(authenticate(s,g.token,1001),g.user.id);
 assert.throws(()=>authenticate(s,g.token,1000+8*3600000),/expired/);
 const live=guest(s);revoke(s,live.token);assert.throws(()=>authenticate(s,live.token),/revoked/);
});
test('server authoritative wallet, ownership, idempotency, collisions and boundaries',()=>{
 const s=newCity(),g=guest(s),other=guest(s),p=g.property.id;
 const command=form(p,'first');const result=construct(s,g.user.id,command).result;assert.equal(result.wallet.balance,485);
 assert.deepEqual(construct(s,g.user.id,command).result,result);assert.equal(s.placements.length,1);
 assert.throws(()=>construct(s,g.user.id,form(p,'first','bed')),/different/);
 assert.throws(()=>construct(s,other.user.id,form(p,'second')),/own/);
 assert.throws(()=>construct(s,g.user.id,form(p,'collision')),/collides/);
 assert.throws(()=>construct(s,g.user.id,form(p,'boundary','bed',{x:0,y:0,z:0})),/outside/);
 assert.equal(profile(s,g.user.id).wallet.balance,485);
 const move={...command,action:'move',placementId:result.placement.id,requestId:'move',position:{x:8,y:0,z:8}};delete move.assetId;
 const moved=construct(s,g.user.id,move).result;assert.equal(moved.placement.position.x,8);assert.equal(moved.wallet.balance,485);
 assert.throws(()=>construct(s,g.user.id,{...move,requestId:'scale',scale:{x:2,y:1,z:2}}),/scale/);
 const removed=construct(s,g.user.id,{action:'remove',requestId:'remove',propertyId:p,placementId:moved.placement.id}).result;
 assert.equal(removed.placement,null);assert.equal(removed.wallet.balance,488);
 assert.deepEqual(construct(s,g.user.id,{action:'remove',requestId:'remove',propertyId:p,placementId:moved.placement.id}).result,removed);
});
test('interpreter returns preview without authority and validates text',()=>{const a=interpret('place a sofa at 6, 7');assert.equal(a.actions[0].assetId,'sofa');assert.equal(a.requiresConfirmation,true);assert.equal(interpret('run arbitrary code').actions.length,0);assert.throws(()=>interpret('x'.repeat(241)));});
test('HTTP lifecycle and persistent restart',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'genesis-city-')),file=path.join(dir,'city.json');let app,server;
 async function start(){app=await createCityService({file,databaseUrl:''});server=http.createServer((req,res)=>app.handle(req,res,new URL(req.url,'http://localhost').pathname));server.listen(0,'127.0.0.1');await once(server,'listening');return 'http://127.0.0.1:'+server.address().port+'/api/city/';}
 async function stop(){await app.close();server.closeIdleConnections();await new Promise(r=>server.close(r));}
 const post=(url,data,token)=>fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
 try{let base=await start();const g=await (await post(base+'guest',{})).json();assert.ok(g.token);assert.equal((await fetch(base+'me')).status,401);
 const result=await post(base+'construction',form(g.property.id,'http'),g.token);assert.equal(result.status,200);assert.equal((await result.json()).wallet.balance,485);
 const snapshot=await (await fetch(base+'world')).json();assert.equal(snapshot.assets.length,1);
 assert.equal((await post(base+'construction',{...form(g.property.id,'large'),extra:'x'.repeat(9000)},g.token)).status,413);
 const ctrl=new AbortController(),stream=await fetch(base+'events',{signal:ctrl.signal});assert.match(stream.headers.get('content-type'),/text\/event-stream/);const reader=stream.body.getReader();const chunk=await reader.read();assert.match(new TextDecoder().decode(chunk.value),/event: city/);ctrl.abort();await reader.cancel().catch(()=>{});
 const q=form(g.property.id,'race','lamp',{x:10,y:0,z:10});const [r1,r2]=await Promise.all([post(base+'construction',q,g.token),post(base+'construction',q,g.token)]);assert.deepEqual(await r1.json(),await r2.json());const after=await (await fetch(base+'world')).json();assert.equal(after.assets.length,2);
 await stop();base=await start();assert.deepEqual(await (await fetch(base+'world')).json(),after);
 const me=await (await fetch(base+'me',{headers:{Authorization:'Bearer '+g.token}})).json();assert.equal(me.wallet.balance,470);assert.equal(me.placements.length,2);
 assert.equal((await post(base+'logout',{},g.token)).status,200);assert.equal((await fetch(base+'me',{headers:{Authorization:'Bearer '+g.token}})).status,401);
 }finally{if(server?.listening)await stop();await fs.rm(dir,{recursive:true,force:true});}
});

test('verified server-side GitHub reward hook binds identity and deduplicates awards',async()=>{
 const {applyVerifiedRewards}=await import('../src/city/model.js');
 const state=newCity(),first=guest(state),second=guest(state),now=Date.now();
 const verified={identity:{id:42,login:'builder'},policyVersion:1,awards:[{eventId:'github:merged-pr:99',githubUserId:42,repositoryId:100,url:'https://github.com/example/test/pull/2',occurredAt:new Date(now).toISOString(),xp:100,credits:50,reason:'Third-party merged PR'}]};
 assert.equal(applyVerifiedRewards(state,first.user.id,verified,now).wallet.balance,550);
 assert.equal(applyVerifiedRewards(state,first.user.id,verified,now).wallet.balance,550);
 assert.throws(()=>applyVerifiedRewards(state,second.user.id,verified,now),/already linked/);
});
