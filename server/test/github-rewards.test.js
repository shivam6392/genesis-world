import {test} from 'node:test';import assert from 'node:assert/strict';
import {scoreMergedPulls,retrievePublicRewards} from '../src/city/github-rewards.js';
const now=Date.parse('2026-12-28T12:00:00Z');
const pr=(id,extra={})=>({id,number:id,user:{id:101},merged_by:{id:202},merged:true,merged_at:'2026-12-27T15:00:00Z',draft:false,changed_files:2,base:{repo:{id:77,name:'project',owner:{id:202,login:'maintainer'},private:false,fork:false,archived:false}},...extra});
test('reward external merged changes once with caps, exclude self-merge, own and private repos',()=>{
 const p=pr(1);const result=scoreMergedPulls([p,p,pr(2),pr(3),pr(4),pr(5,{merged_by:{id:101}}),pr(6,{merged:false}),pr(7,{base:{repo:{...p.base.repo,private:true}}}),pr(8,{base:{repo:{...p.base.repo,id:99,owner:{id:101,login:'self'}}}})],101,{now});
 assert.equal(result.awards.length,3);assert.equal(result.credits,150);assert.equal(result.xp,300);
 assert.ok(result.awards.every(x=>x.url.startsWith('https://github.com/maintainer/project/pull/')));
});
test('server reads verified identity before querying GitHub and never follows malicious external URLs',async()=>{
 const requested=[];const fetchImpl=async(url)=>{requested.push(url);let body;
 if(url.endsWith('/user'))body={id:101,login:'creator'};
 else if(url.includes('/search/issues?'))body={items:[{repository_url:'https://example.org/repo',number:1},{repository_url:'https://api.github.com/repos/maintainer/project',number:2}]};
 else body=pr(2);
 return {ok:true,json:async()=>body};};
 const r=await retrievePublicRewards('mock-token-value',{fetchImpl,now});
 assert.equal(r.identity.id,101);assert.equal(r.awards.length,1);assert.equal(requested.length,3);assert.ok(requested.every(u=>u.startsWith('https://api.github.com/')));
});
