import test from 'node:test';
import assert from 'node:assert/strict';
import {allocatePlot} from '../src/city/allocator.js';
test('future allocation is deterministic, avoids roads and existing plots, and varies dimensions and positions',()=>{
 const existing=[{id:'legacy',x:0,z:0,width:20,depth:20},{id:'legacy-two',x:24,z:0,width:20,depth:20}];
 const original=structuredClone(existing),all=[...existing],future=[];
 for(let i=2;i<64;i++){
  const plot=allocatePlot(all);assert.ok(plot);assert.deepEqual(allocatePlot(all),plot);
  assert.ok(plot.x%24+plot.width<=20);assert.ok(plot.z%24+plot.depth<=20);
  assert.ok(plot.width>=14&&plot.depth>=14);
  assert.ok(all.every(p=>plot.x>=p.x+p.width||plot.x+plot.width<=p.x||plot.z>=p.z+p.depth||plot.z+plot.depth<=p.z));
  future.push(plot);all.push(plot);
 }
 assert.deepEqual(existing,original);assert.equal(allocatePlot(all),null);
 assert.ok(new Set(future.map(p=>p.width+'x'+p.depth)).size>10);
 assert.ok(future.some(p=>p.x%24||p.z%24));
});

test('construction respects actual irregular dimensions and rotated footprint',async()=>{
 const {newCity,guest,construct}=await import('../src/city/model.js');
 const s=newCity(),g=guest(s);
 const plot=s.plots[0],variant=allocatePlot([{x:0,z:0,width:20,depth:20}]);
 Object.assign(plot,variant);
 const base={action:'place',propertyId:plot.id,assetId:'wall',requestId:'rotated',rotation:{x:0,y:90,z:0},scale:{x:1,y:1,z:1},floor:1};
 assert.throws(()=>construct(s,g.user.id,{...base,position:{x:plot.width-.05,y:3,z:plot.depth-2}}),/outside/);
 assert.throws(()=>construct(s,g.user.id,{...base,position:{x:plot.width-.2,y:3,z:plot.depth-1}}),/outside/);
 const placement=construct(s,g.user.id,{...base,position:{x:plot.width-.2,y:3,z:plot.depth-2}}).result.placement;
 assert.equal(placement.position.x,plot.width-.2);assert.equal(placement.floor,1);
});
