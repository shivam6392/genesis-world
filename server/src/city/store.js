import fs from 'node:fs/promises';
import path from 'node:path';
import {newCity,assertCity} from './model.js';
export class CityFileStore{
 constructor(file){this.file=path.resolve(file);}
 async init(){try{await this.read();}catch(e){if(e.code!=='ENOENT')throw e;await this.write(newCity());}return this;}
 async read(){return assertCity(JSON.parse(await fs.readFile(this.file,'utf8')));}
 async write(state){await fs.mkdir(path.dirname(this.file),{recursive:true,mode:0o700});const tmp=this.file+'.tmp';const fd=await fs.open(tmp,'w',0o600);try{await fd.writeFile(JSON.stringify(state));await fd.sync();}finally{await fd.close();}await fs.rename(tmp,this.file);try{const directory=await fs.open(path.dirname(this.file),'r');try{await directory.sync();}finally{await directory.close();}}catch(e){if(!['EINVAL','ENOTSUP','EPERM'].includes(e.code))throw e;}}
 async cas(version,state){const previous=await this.read();if(previous.version!==version)return false;await this.write(state);return true;}
 async close(){}
}
export class CityPostgresStore{
 constructor(databaseUrl){this.databaseUrl=databaseUrl;}
 async init(){const {Pool}=await import('pg');this.pool=new Pool({connectionString:this.databaseUrl,max:2,connectionTimeoutMillis:8000,query_timeout:10000});this.pool.on('error',()=>{});try{await this.pool.query(await fs.readFile(new URL('../../migrations/002_city.sql',import.meta.url),'utf8'));await this.pool.query('INSERT INTO genesis_city_state(city_id,version,snapshot) VALUES($1,0,$2::jsonb) ON CONFLICT(city_id) DO NOTHING',['genesis-city',JSON.stringify(newCity())]);await this.read();return this;}catch{await this.close();throw Error('City storage startup failed.');}}
 async read(){const r=await this.pool.query('SELECT snapshot FROM genesis_city_state WHERE city_id=$1',['genesis-city']);return assertCity(r.rows[0]?.snapshot);}
 async cas(version,state){const r=await this.pool.query('UPDATE genesis_city_state SET version=$1,snapshot=$2::jsonb,updated_at=now() WHERE city_id=$3 AND version=$4',[state.version,JSON.stringify(state),'genesis-city',version]);return r.rowCount===1;}
 async close(){await this.pool?.end();}
}
