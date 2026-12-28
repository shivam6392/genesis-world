import {describe,it,expect} from 'vitest';
import {makePlan,positionWithinPlot,projectPoint,displayLift} from './city-model';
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
