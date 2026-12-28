import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{handleApi,readWorld} from '../worker.js';
import {createWorld,tickWorld} from '../../server/src/engine.js';
class D1 {
 constructor(){this.row=null;this.conflict=false;this.writes=0;}
 prepare(sql){
  return {bind:(...args)=>({
   first:async()=>structuredClone(this.row),
   run:async()=>{
    if(sql.startsWith('INSERT OR IGNORE')){
     if(!this.row){this.row={snapshot:args[1],revision:0,advanced_at:args[2]};return {meta:{changes:1}};}
     return {meta:{changes:0}};
    }
    if(sql.startsWith('UPDATE')){
     if(this.conflict){this.conflict=false;const rival=JSON.parse(this.row.snapshot);tickWorld(rival,1);this.row={snapshot:JSON.stringify(rival),revision:this.row.revision+1,advanced_at:this.row.advanced_at+1400};return {meta:{changes:0}};}
     if(args[3]!==this.row.revision)return {meta:{changes:0}};
     this.row={snapshot:args[0],revision:this.row.revision+1,advanced_at:args[1]};this.writes++;
     return {meta:{changes:1}};
    }
    throw Error('unexpected statement');
   }
  })};
 }
}
const env=()=>({DB:new D1(),WEB_ORIGIN:'https://genesis.example'});
const req=(route,method='GET',body,headers={})=>new Request('https://genesis.example'+route,{method,headers:method==='POST'?{'Content-Type':'application/json',...headers}:headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});
const species={name:'Forest Traveler',color:'#34ab88',diet:'omnivore',genome:{size:1,speed:1,metabolism:1,fertility:1,resilience:1},description:'A new organism'};
test('D1 lazy ticks bounded and replay deterministic after a new Worker handler invocation',async()=>{
 const e=env();await readWorld(e,1000);
 const first=await readWorld(e,29_000);assert.equal(first.state.tick,8);assert.equal(first.backlogTicks,12);assert.equal(e.DB.writes,1);
 const second=await readWorld({DB:e.DB},29_000);assert.equal(second.state.tick,16);assert.equal(second.backlogTicks,4);
 const third=await readWorld(e,29_000);assert.equal(third.state.tick,20);assert.equal(third.backlogTicks,0);
 const expected=createWorld();tickWorld(expected,20);assert.deepEqual(third.state,expected);
});
test('D1 CAS conflict returns committed winner without a second write',async()=>{
 const e=env();await readWorld(e,1000);e.DB.conflict=true;
 const result=await readWorld(e,29_000);assert.equal(result.state.tick,1);assert.equal(result.advancedTicks,0);assert.equal(e.DB.writes,0);assert.equal(result.backlogTicks,19);
});
test('API reports mode, returns all read routes, SSE snapshot, private preview and read-only publish',async()=>{
 const e=env();const start=1000;
 let r=await handleApi(req('/api/health'),e,start);assert.equal(r.status,200);let data=await r.json();assert.equal(data.mode,'edge-d1-lazy');assert.equal(data.guestPublish,false);
 r=await handleApi(req('/api/world'),e,3000);data=await r.json();assert.equal(data.tick,1);assert.ok(data.terrain.cells.length);
 for(const route of ['/api/species','/api/leaderboard','/api/schema'])assert.equal((await handleApi(req(route),e,3000)).status,200);
 r=await handleApi(req('/api/events'),e,3000);assert.match(r.headers.get('content-type'),/text\/event-stream/);assert.equal(JSON.parse((await r.text()).split('data: ')[1].trim()).tick,1);
 const before=structuredClone(e.DB.row);r=await handleApi(req('/api/species/preview','POST',species),e,3000);assert.equal(r.status,200);assert.equal((await r.json()).tick,8);
 assert.deepEqual(e.DB.row,before);
 r=await handleApi(req('/api/species','POST',species),e,3000);assert.equal(r.status,403);
 assert.deepEqual(e.DB.row,before);
 assert.equal((await worker.fetch(req('/api/schema'),e,{})).status,200);
});
test('HTTP body cap enforced on streamed payloads, invalid payload and origin rejected',async()=>{
 const e=env();
 let r=await handleApi(req('/api/world','GET',undefined,{Origin:'https://unrelated.example'}),e,1000);assert.equal(r.status,403);
 r=await handleApi(req('/api/species/preview','POST',{...species,description:'a'.repeat(9000)}),e,1000);assert.equal(r.status,413);
 r=await handleApi(req('/api/species/preview','POST',{...species,code:'not permitted'}),e,1000);assert.equal(r.status,400);
 r=await handleApi(req('/api/world'),{},1000);assert.equal(r.status,503);
 await readWorld(e,1000);e.DB.row.snapshot='bad';r=await handleApi(req('/api/world'),e,1000);assert.equal(r.status,503);
});
