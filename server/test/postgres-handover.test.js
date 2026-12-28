import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PostgresStore} from '../src/persistence.js';
import {createWorld,tickWorld} from '../src/engine.js';

test('rolling deployment standby cannot write and reacquires latest state before becoming a writer',async()=>{
 const store=new PostgresStore('unused');const state=createWorld(101042);tickWorld(state);
 let available=false,reads=0,writes=0;
 store.client={async query(sql){
  if(sql.includes('pg_try_advisory_lock'))return {rows:[{locked:available}]};
  if(sql.startsWith('SELECT snapshot')){reads++;return {rows:[{snapshot:structuredClone(state)}]};}
  if(sql.includes('INSERT INTO')){writes++;return {rows:[]};}
  throw new Error('unexpected query');
 }};
 await assert.rejects(store.save(state),/writer lock/);
 const standby=await store.refreshWriter();assert.equal(standby.writable,false);assert.equal(standby.state.tick,1);
 tickWorld(state);available=true;
 const acquired=await store.refreshWriter();assert.equal(acquired.writable,true);assert.equal(acquired.state.tick,2);
 await store.save(acquired.state);assert.equal(writes,1);assert.equal(reads,2);
 assert.deepEqual(await store.refreshWriter(),{writable:true});
});
