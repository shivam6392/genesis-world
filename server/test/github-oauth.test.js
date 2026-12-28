import {test} from 'node:test';import assert from 'node:assert/strict';import {createGitHubOAuth} from '../src/city/github-oauth.js';
const response=()=>({status:null,headers:{},data:'',writeHead(status,headers){this.status=status;this.headers=headers},end(data=''){this.data=data}});
test('OAuth state is one-time and PKCE enabled; invalid or replayed callback does not exchange',async()=>{
 let fetches=0,applied=0;
 const handler=createGitHubOAuth({origin:'https://example.test',clientId:'test-id',clientSecret:'test-secret',resolveSession:async t=>{assert.equal(t,'guest-token')},applyRewards:async()=>{applied++},fetchImpl:async (u,opts)=>{fetches++;let payload;
 if(u.includes('access_token')){assert.ok(opts.body.get('code_verifier'));payload={access_token:'mock-access-token'};}
 else if(u.endsWith('/user'))payload={id:101,login:'creator'};
 else payload={items:[]};
 return {ok:true,json:async()=>payload};}});
 const start=response();await handler.handle({method:'POST',resume(){}},start,'github/start','guest-token');const auth=new URL(JSON.parse(start.data).url);
 assert.equal(auth.hostname,'github.com');assert.equal(auth.searchParams.get('code_challenge_method'),'S256');assert.equal(auth.searchParams.get('scope'),'read:user');
 const state=auth.searchParams.get('state'),req={method:'GET',url:'/api/city/github/callback?state='+state+'&code=example'};
 const bad=response();await handler.handle({...req,url:req.url.replace(state,'a'.repeat(43))},bad,'github/callback');assert.equal(fetches,0);
 const good=response();await handler.handle(req,good,'github/callback');assert.equal(applied,1);assert.equal(good.headers.Location,'https://example.test/?github=linked#city');
 const replay=response();await handler.handle(req,replay,'github/callback');assert.equal(applied,1);assert.equal(fetches,3);
});
test('unconfigured OAuth reports disabled without making requests',async()=>{
 const oauth=createGitHubOAuth({origin:'',clientId:'',clientSecret:''}),res=response();
 await oauth.handle({method:'GET'},res,'github/status');assert.equal(JSON.parse(res.data).configured,false);
});
