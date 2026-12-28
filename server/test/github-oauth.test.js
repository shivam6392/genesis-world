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
 const state=auth.searchParams.get('state'),req={method:'GET',headers:{cookie:start.headers['Set-Cookie'].split(';')[0]},url:'/api/city/github/callback?state='+state+'&code=example'};
 const bad=response();await handler.handle({...req,url:req.url.replace(state,'a'.repeat(43))},bad,'github/callback');assert.equal(fetches,0);
 const good=response();await handler.handle(req,good,'github/callback');assert.equal(applied,1);assert.equal(good.headers.Location,'https://example.test/?github=linked#city');
 const replay=response();await handler.handle(req,replay,'github/callback');assert.equal(applied,1);assert.equal(fetches,3);
});
test('unconfigured OAuth reports disabled without making requests',async()=>{
 const oauth=createGitHubOAuth({origin:'',clientId:'',clientSecret:''}),res=response();
 await oauth.handle({method:'GET'},res,'github/status');assert.equal(JSON.parse(res.data).configured,false);
});

test('persistent GitHub login binds browser flow and exchanges an HttpOnly one-time ticket',async()=>{
 const oauth=createGitHubOAuth({origin:'https://example.test',clientId:'id',clientSecret:'secret',loginVerified:async verified=>({token:'session-token',user:{id:verified.identity.id}}),fetchImpl:async u=>({ok:true,json:async()=>u.includes('access_token')?{access_token:'mock-access-token'}:u.endsWith('/user')?{id:101,login:'creator'}:{items:[]}})});
 const start=response();await oauth.handle({method:'POST',resume(){}},start,'github/start');const auth=new URL(JSON.parse(start.data).url),req={method:'GET',url:'/api/city/github/callback?state='+auth.searchParams.get('state')+'&code=example'};
 const bad=response();await oauth.handle(req,bad,'github/callback');assert.match(bad.headers.Location,/github=error/);
 const good=response();await oauth.handle({...req,headers:{cookie:start.headers['Set-Cookie'].split(';')[0]}},good,'github/callback');assert.match(good.headers.Location,/github=login/);assert.ok(!good.headers.Location.includes('session-token'));
 const ticket=good.headers['Set-Cookie'][1];assert.match(ticket,/HttpOnly/);assert.match(ticket,/Secure/);
 const finish={method:'POST',resume(){},headers:{cookie:ticket.split(';')[0]}},r=response();await oauth.handle(finish,r,'github/finish');assert.equal(JSON.parse(r.data).token,'session-token');
 const replay=response();await oauth.handle(finish,replay,'github/finish');assert.equal(replay.status,401);
});
