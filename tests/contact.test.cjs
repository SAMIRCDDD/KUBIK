const {test} = require('node:test');
const assert = require('node:assert/strict');
const {createHandler, validate, upstreamPayload} = require('../api/contact.js');

const valid = {name:'Test local',email:'test@example.com',phone:'',venue:'Établissement de test',city:'Paris',type:'Autre lieu',venueLabel:'Restaurant festif',product:'POWERKUB',message:'',website:''};
function request(body = valid, headers = {}, method = 'POST') {
  return {method,headers:{origin:'https://kubikgroup.fr','content-type':'application/json','x-vercel-forwarded-for':'192.0.2.1',...headers},body};
}
function response() {
  return {headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
}
test('validates required fields, length, schema, e-mail, optional international phone and honeypot',() => {
  assert.ok(validate(valid));
  assert.ok(validate({...valid,phone:'+33 (0)7 59 55 68 67'}));
  for (const change of [{name:'   '},{email:'invalid'},{email:'a@b.c\r\nBcc:x@y.fr'},{phone:'abc'},{phone:'123'},{venue:'x'.repeat(151)},{product:'UNKNOWN'},{website:'bot'},{name:[]},{city:'Paris\u0000'},{extra:'unexpected'},{type:'Bar',venueLabel:'Restaurant'}]) assert.equal(validate({...valid,...change}),null,JSON.stringify(change));
});
test('preserves Google schema and prevents spreadsheet formula injection',() => {
  const payload = upstreamPayload({...valid,name:'=HYPERLINK("bad")',phone:'+33759556867',message:'Bonjour'});
  assert.deepEqual(Object.keys(payload).sort(),['city','email','message','name','type','venue']);
  assert.equal(payload.name[0],"'");
  assert.match(payload.message,/POWERKUB/);assert.match(payload.message,/Restaurant festif/);assert.match(payload.message,/\+33759556867/);
});
test('only forwards a valid request; never exposes the server secret',async() => {
  let captured;
  const handler = createHandler({secret:'unit-test-secret',fetchImpl:async(url,options)=>{captured={url,options};return {ok:true,json:async()=>({ok:true})};}});
  const res=response();await handler(request(),res);
  assert.equal(res.code,200);assert.equal(res.body.ok,true);assert.equal(res.headers['Cache-Control'],'no-store');
  assert.equal(captured.options.body.get('authToken'),'unit-test-secret');assert.doesNotMatch(JSON.stringify(res),/unit-test-secret/);
  assert.equal(captured.options.body.has('phone'),false);
});
test('rejects invalid input, origin, methods, oversized payload, or content type without upstream writes',async()=>{
  const handler=createHandler({fetchImpl:async()=>{assert.fail('Unexpected upstream write');}});
  for(const [req,code] of [[request(valid,{},'GET'),405],[request(valid,{origin:'https://other.example'}),403],[request(valid,{'content-type':'text/plain'}),415],[request(valid,{'content-length':'17000'}),413],[request({...valid,name:' '}),400],[request({...valid,website:'bot'}),400]]) {const res=response();await handler(req,res);assert.equal(res.code,code);}
});
test('limits repeated requests, expires buckets and isolates clients',async()=>{
  let time=1000;let writes=0;
  const handler=createHandler({now:()=>time,fetchImpl:async()=>{writes++;return {ok:true,json:async()=>({ok:true})};}});
  for(let i=0;i<5;i++){const res=response();await handler(request(),res);assert.equal(res.code,200);}
  const blocked=response();await handler(request(),blocked);assert.equal(blocked.code,429);assert.equal(writes,5);
  const other=response();await handler(request(valid,{'x-vercel-forwarded-for':'192.0.2.2'}),other);assert.equal(other.code,200);
  time+=600001;const expired=response();await handler(request(),expired);assert.equal(expired.code,200);
});
test('requires a positive Google acknowledgement and never retries ambiguous writes',async()=>{
  for(const outcome of [()=>({ok:false}),()=>({ok:true,json:async()=>({ok:false})}),()=>({ok:true,json:async()=>{throw new Error('html instead of JSON');}}),()=>{throw new Error('timeout');}]) {
    let attempts=0;const handler=createHandler({fetchImpl:async()=>{attempts++;return outcome();}});
    const res=response();await handler(request(),res);assert.equal(res.code,502);assert.equal(res.body.ok,false);assert.equal(attempts,1);
  }
});
test('handles malformed body parser errors safely',async()=>{
  const req=request();Object.defineProperty(req,'body',{get(){throw new SyntaxError('invalid JSON');}});
  const handler=createHandler({fetchImpl:async()=>assert.fail('Unexpected upstream write')});const res=response();await handler(req,res);assert.equal(res.code,400);
});
