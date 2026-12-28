import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorld,tickWorld,assertWorld,snapshot,publishSpecies,previewSpecies,validateSpecies,GENOME,LIMITS,leaderboard} from '../src/engine.js';
import {Store} from '../src/persistence.js';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const payload={name:'Azure Grazers',diet:'herbivore',color:'#4d91ef',genome:{speed:1.2,size:1,metabolism:1,fertility:1.2,resilience:1},description:'A resilient herd.'};
test('seeded systems replay deterministically, including a publication and serialized recovery',()=>{
 const a=createWorld(42),b=createWorld(42);
 publishSpecies(a,payload);publishSpecies(b,payload);
 tickWorld(a,96);tickWorld(b,48);const restored=assertWorld(JSON.parse(JSON.stringify(b)));tickWorld(restored,48);
 assert.deepEqual(a,restored);assert.notDeepEqual(createWorld(43).terrain,createWorld(42).terrain);
});
test('evolution, bounded population and metrics hold through 300 ticks',()=>{
 const s=createWorld(42);tickWorld(s,300);assertWorld(s);
 const view=snapshot(s);assert.equal(view.population,s.creatures.length);assert.ok(view.population<=LIMITS.creatures);
 assert.ok(s.species.some(z=>z.generation>0));assert.ok(view.history.length<=LIMITS.history);assert.ok(view.events.length<=LIMITS.events);
 assert.ok(view.creatures.every(c=>c.energy>0));assert.equal(leaderboard(s).length,view.species.length);
});
test('species validation rejects unknown fields, invalid diets, nonfinite and out of range traits',()=>{
 for(const invalid of [{...payload,code:'anything'},{...payload,diet:'invalid'},{...payload,genome:{...payload.genome,speed:Infinity}},{...payload,genome:{...payload.genome,size:99}},{...payload,color:'red'},{...payload,name:'<script>'}])assert.throws(()=>validateSpecies(invalid));
 assert.equal(validateSpecies(payload).name,payload.name);
 const state=createWorld();publishSpecies(state,payload);assert.throws(()=>publishSpecies(state,payload));
});
test('private preview does not mutate the live world',()=>{
 const s=createWorld(),before=structuredClone(s);
 const a=previewSpecies(payload),b=previewSpecies(payload);
 assert.deepEqual(a,b);assert.equal(a.tick,36);assert.deepEqual(s,before);
});
test('durable file recovery and corrupt snapshot refusal',async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'genesis-test-'));
 try{const file=path.join(dir,'world.json'),store=new Store(file),state=await store.load(42);tickWorld(state,10);await store.save(state);
 assert.deepEqual(await new Store(file).load(123),state);
 await fs.writeFile(file,'broken');await assert.rejects(()=>new Store(file).load(42),/recovery failed/);
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
