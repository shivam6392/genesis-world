import {performance} from 'node:perf_hooks';
import {createWorld,tickWorld,snapshot,assertWorld} from '../src/engine.js';
const world=createWorld(101042);tickWorld(world,30);
const samples=[];let maxPopulation=0;
for(let i=0;i<500;i++){const start=performance.now();tickWorld(world);samples.push(performance.now()-start);maxPopulation=Math.max(maxPopulation,world.creatures.length);}
assertWorld(world);samples.sort((a,b)=>a-b);const sum=samples.reduce((a,b)=>a+b,0);
console.log(JSON.stringify({node:process.version,platform:process.platform,seed:world.seed,samples:samples.length,meanMs:sum/samples.length,p95Ms:samples[Math.floor(samples.length*.95)],maxMs:samples.at(-1),maxPopulation,finalPopulation:world.creatures.length,snapshotBytes:Buffer.byteLength(JSON.stringify(snapshot(world))),scope:'In-memory seeded simulation only; excludes persistence, networking and concurrent load.'},null,2));
