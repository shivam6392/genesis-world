import {describe,it,expect} from 'vitest';
import {makePlan,positionWithinPlot,projectPoint,displayLift,trafficRoutes,visibleBuilderName,daylightAt} from './city-model';
const plot={id:'p',ownerId:'u',x:0,z:0,width:20,depth:20};
const asset={id:'w',name:'Wall',category:'build',cost:12,size:{x:4,y:3,z:1},color:'#fff'};
describe('city construction client',()=>{
it('centers windows on floors without changing position data',()=>expect(displayLift({...asset,id:'window',size:{x:2,y:1.5,z:.2}},{x:1,y:1,z:1})).toBe(.75))
it('rejects out-of-plot positions',()=>expect(positionWithinPlot(asset,{x:1,y:0,z:10},plot)).toBe(false))
it('transforms right angle footprint',()=>expect(positionWithinPlot(asset,{x:1,y:0,z:10},plot,90)).toBe(true))
it('rejects invalid transforms',()=>expect(positionWithinPlot(asset,{x:5,y:0,z:5},plot,45)).toBe(false))
it('builds declarative plan',()=>expect(makePlan('wall',{x:10,y:0,z:10},90,1,2)).toEqual({action:'place',assetId:'wall',position:{x:10,y:3,z:10},rotation:{x:0,y:90,z:0},scale:{x:2,y:2,z:2},floor:1}))
it('isometric projection has visible height',()=>expect(projectPoint(0,3,0).y).toBeLessThan(projectPoint(0,0,0).y))
})

describe('public city display',()=>{
it('keeps generic builder names private',()=>{expect(visibleBuilderName('Builder 4',false)).toBe('Private plot');expect(visibleBuilderName('Builder 1',true,true)).toBe('Your property');expect(visibleBuilderName('Shivam',true)).toBe('Shivam')})
it('uses disjoint road segments and avoids every junction',()=>{const routes=trafficRoutes(24,48);for(const r of routes){const mod=(n:number)=>(n%24+24)%24;expect(mod(r.lane)).toBeGreaterThan(20);expect(mod(r.lane)).toBeLessThan(24);expect(mod(r.start)).toBe(2);expect(mod(r.start+r.length)).toBe(18)}expect(new Set(routes.map(r=>r.axis+':'+r.lane+':'+r.start)).size).toBe(routes.length)})
it('uses browser local-hour daylight characteristics',()=>{expect(daylightAt(2).period).toBe('Night');expect(daylightAt(7).period).toBe('Sunrise');expect(daylightAt(12).light).toBe(1);expect(daylightAt(18).period).toBe('Sunset')})
})
