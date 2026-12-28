import fs from 'node:fs/promises';
import path from 'node:path';
import { assertWorld,createWorld } from './engine.js';
/** Atomic durable snapshots with restrictive permissions. Only a single writer is supported. */
export class Store {
  constructor(file){this.file=path.resolve(file);this.saving=Promise.resolve();}
  async load(seed){
    try{return assertWorld(JSON.parse(await fs.readFile(this.file,'utf8')));}
    catch(e){
      if(e.code!=='ENOENT')throw new Error('World recovery failed: '+e.message,{cause:e});
      const state=createWorld(seed);await this.save(state);return state;
    }
  }
  save(state){
    // Serialize now so later mutation cannot corrupt a queued write.
    const serialized=JSON.stringify(state);
    this.saving=this.saving.catch(()=>{}).then(async()=>{
      await fs.mkdir(path.dirname(this.file),{recursive:true,mode:0o700});
      const tmp=this.file+'.tmp';
      const fd=await fs.open(tmp,'w',0o600);
      try{await fd.writeFile(serialized,'utf8');await fd.sync();}finally{await fd.close();}
      await fs.rename(tmp,this.file);
      try {const dir=await fs.open(path.dirname(this.file),'r');try{await dir.sync();}finally{await dir.close();}}catch(e){if(!['EINVAL','EPERM','ENOTSUP','EISDIR'].includes(e.code))throw e;}
    });
    return this.saving;
  }
}

/** Optional PostgreSQL durability. Dedicated connection and session advisory
 * lock serialize all writers; transaction-safe upsert of the complete snapshot.
 * A connection failure deliberately stops this simulation instead of replaying
 * from an ambiguous in-memory state. A process restart reacquires the lock.
 */
export class PostgresStore {
  constructor(connectionString){this.connectionString=connectionString;this.client=null;this.failed=false;this.writer=false;}
  async load(seed){
    const {Client}=await import('pg');
    this.client=new Client({connectionString:this.connectionString,connectionTimeoutMillis:8000,query_timeout:10000});
    this.client.on('error',()=>{this.failed=true;});
    try{
      await this.client.connect();
      const lock=await this.client.query('SELECT pg_try_advisory_lock(71157, 101042) AS locked');
      this.writer=Boolean(lock.rows[0]?.locked);
      if(this.writer)await this.client.query(await fs.readFile(new URL('../migrations/001_world.sql',import.meta.url),'utf8'));
      const result=await this.client.query('SELECT snapshot FROM genesis_world_state WHERE world_id = $1',['genesis-prime']);
      if(result.rows.length)return assertWorld(result.rows[0].snapshot);
      if(!this.writer)throw new Error('World not initialized by current writer.');
      const state=createWorld(seed);await this.save(state);return state;
    }catch(e){await this.close().catch(()=>{});throw new Error('PostgreSQL world startup failed (database unavailable, invalid state, or writer lock unavailable).',{cause:e});}
  }
  // Rolling deploy: a replacement process may serve persisted read-only state
  // until the previous process releases its session lock. Reload on handover.
  async refreshWriter(){
    if(this.failed||!this.client)throw new Error('PostgreSQL connection unavailable.');
    if(this.writer)return {writable:true};
    const lock=await this.client.query('SELECT pg_try_advisory_lock(71157, 101042) AS locked');
    this.writer=Boolean(lock.rows[0]?.locked);
    const result=await this.client.query('SELECT snapshot FROM genesis_world_state WHERE world_id = $1',['genesis-prime']);
    if(!result.rows.length)throw new Error('World snapshot unavailable.');
    return {writable:this.writer,state:assertWorld(result.rows[0].snapshot)};
  }
  async save(state){
    if(!this.writer)throw new Error('PostgreSQL writer lock not held.');
    if(this.failed||!this.client)throw new Error('PostgreSQL connection unavailable.');
    await this.client.query(`INSERT INTO genesis_world_state(world_id,version,tick,snapshot)
      VALUES($1,$2,$3,$4::jsonb) ON CONFLICT(world_id) DO UPDATE
      SET version=EXCLUDED.version,tick=EXCLUDED.tick,snapshot=EXCLUDED.snapshot,updated_at=now()`,
      [state.worldId,state.version,state.tick,JSON.stringify(state)]);
  }
  async close(){if(this.client){const c=this.client;this.client=null;await c.end();}}
}
