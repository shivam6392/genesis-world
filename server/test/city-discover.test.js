import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiscovery} from '../src/city/discover.js';
test('bounded public discovery returns actual API metrics and no virtual credit',async()=>{
 const called=[];const fetchImpl=async url=>{called.push(url);return Response.json(called.length===1?{id:7,login:'someone',name:'Someone',type:'User',public_repos:12,followers:5,location:'Ignore'}:{total_count:7,incomplete_results:false});};
 const discover=createDiscovery({fetchImpl});const result=await discover('someone');assert.equal(result.preview,true);assert.equal(result.mergedPublicPullRequests,7);assert.equal(result.illustrativeHouseTier,'tower');assert.equal(result.country,'GLOBAL');assert.equal(result.verifiedRewards,false);assert.equal(called.length,2);assert.ok(called.every(url=>url.startsWith('https://api.github.com/')));
 assert.deepEqual(await discover('SOMEONE'),result);assert.equal(called.length,2);
 await assert.rejects(()=>discover('https://evil.example'),/valid GitHub/);
});
test('public discovery handles not found, rate limits, malformed external requests',async()=>{
 for(const status of [404,403,429,500]){const d=createDiscovery({fetchImpl:()=>Promise.resolve(new Response(null,{status}))});await assert.rejects(()=>d('someone'),e=>e.status===(status===403?429:status===500?503:status));}
});

test('discovery reveals only explicitly declared country-level region',async()=>{
 let n=0;const d=createDiscovery({fetchImpl:()=>Promise.resolve(Response.json(++n===1?{id:8,login:'someone',type:'User',location:'Town, India'}:{total_count:1}))});
 const r=await d('someone');assert.equal(r.country,'IN');assert.equal(r.profileLocation,'India');assert.ok(!JSON.stringify(r).includes('Town'));
});

test('OAuth app authenticates official public requests server-side and respects provider cooldown',async()=>{
 let calls=0,now=1000;
 const d=createDiscovery({clientId:'test-client',clientSecret:'test-secret',clock:()=>now,fetchImpl:async(url,opts)=>{
  calls++;assert.equal(opts.headers.Authorization,'Basic '+Buffer.from('test-client:test-secret').toString('base64'));assert.ok(url.startsWith('https://api.github.com/'));
  return new Response(null,{status:429,headers:{'retry-after':'90'}});
 }});
 await assert.rejects(()=>d('someone'),e=>e.status===429);await assert.rejects(()=>d('other'),/cooldown/);assert.equal(calls,1);
 now+=91000;await assert.rejects(()=>d('other'),e=>e.status===429);assert.equal(calls,2);
});
