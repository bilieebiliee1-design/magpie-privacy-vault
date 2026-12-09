"use strict";
const {test}=require("node:test"), assert=require("node:assert/strict");
require("../page/profile-store.js");
const {key,capacityBytes,create}=globalThis.VaultProfileStore;
const bytes=(n,b)=>Buffer.alloc(n,b).toString("base64");
const fixed={format:"magpie-privacy-vault",version:1,kdf:"PBKDF2-SHA256",iterations:600000,cipher:"AES-256-GCM"};
const sample=(seed,n=64)=>JSON.stringify({...fixed,salt:bytes(16,seed),iv:bytes(12,seed),ct:bytes(n,seed)});
const a=sample(1),b=sample(2),c=sample(3),code=x=>e=>e?.code===x && e.message===x;
function mock(initial={},extra={}) {
  let options=structuredClone(initial), writes=0,gets=0;
  const store=create({getOptions:async()=>{gets++;return structuredClone(options);},
    setOptions:async o=>{writes++;options=structuredClone(o);return structuredClone(options);},locks:null,...extra});
  return {store,get options(){return options;},get writes(){return writes;},get gets(){return gets;},
    change(o){options=structuredClone(o);}};
}
test("read and save v1, preserving current neighboring options",async()=>{
  const m=mock({unrelated:{user:true}});assert.equal(await m.store.read(),null);
  const spec={expected:null,envelope:a};await m.store.check(spec);
  m.change({unrelated:{user:true,newer:true}});
  const saved=await m.store.save(spec);assert.equal(saved.envelope,a);assert.equal(saved.coordination,"single-window");
  assert.equal(await m.store.read(),a);assert.deepEqual(m.options,{unrelated:{user:true,newer:true},[key]:a});assert.equal(m.writes,1);
});
test("a changed base between preflight and write never replaces the winner",async()=>{
  const m=mock({[key]:a}),spec={expected:a,envelope:b};await m.store.check(spec);
  m.change({[key]:c});await assert.rejects(m.store.save(spec),code("PROFILE_STALE"));assert.equal(m.writes,0);
  assert.equal(await m.store.read(),c);
});
test("combined options budget is measured in UTF-8 bytes (inclusive)",async()=>{
  const overhead=Buffer.byteLength(JSON.stringify({other:"",[key]:a}));
  const room=capacityBytes-overhead, text="中".repeat(Math.floor(room/3))+"x".repeat(room%3);
  const m=mock({other:text});await m.store.check({expected:null,envelope:a});
  m.change({other:text+"!"});await assert.rejects(m.store.save({expected:null,envelope:a}),code("PROFILE_LIMIT"));assert.equal(m.writes,0);
  await assert.rejects(m.store.save({expected:null,envelope:sample(5,capacityBytes)}),code("PROFILE_LIMIT"));assert.equal(m.writes,0);
});
test("malformed, extra plaintext and unsupported formats fail closed without writes",async()=>{
  for(const malformed of ["plaintext",JSON.stringify({records:[]}),JSON.stringify({...JSON.parse(a),comment:"private"}),a.replace('"ct":','"ct":"hidden text","ct":'),a.replace('"version":1','"version":9')]){
    const m=mock();await assert.rejects(m.store.save({expected:null,envelope:malformed}),code("PROFILE_FORMAT"));assert.equal(m.writes,0);
  }
  const existing=mock({[key]:null});await assert.rejects(existing.store.read(),code("PROFILE_FORMAT"));
  await assert.rejects(existing.store.save({expected:null,envelope:a}),code("PROFILE_FORMAT"));assert.equal(existing.writes,0);
});
test("opaque-origin Web Locks denial falls back before dispatch, never after dispatch",async()=>{
  let requests=0;
  const m=mock({}, {locks:{request:async()=>{requests++;throw Object.assign(new Error("opaque"),{name:"SecurityError"});}}});
  const result=await m.store.save({expected:null,envelope:a});assert.equal(requests,1);assert.equal(result.coordination,"single-window");assert.equal(m.writes,1);
  const lock={request:async(_k,opts,fn)=>{assert.deepEqual(opts,{mode:"exclusive",ifAvailable:true});return fn({name:"ok"});}};
  const locked=mock({}, {locks:lock});assert.equal((await locked.store.save({expected:null,envelope:a})).coordination,"web-lock");
  const busy=mock({}, {locks:{request:async(k,o,fn)=>fn(null)}});
  await assert.rejects(busy.store.save({expected:null,envelope:a}),code("PROFILE_BUSY"));assert.equal(busy.writes,0);
  let called=0;const uncertain=mock({}, {locks:lock,setOptions:async()=>{called++;throw Object.assign(new Error("test-only secret detail"),{name:"SecurityError"});}});
  await assert.rejects(uncertain.store.save({expected:null,envelope:a}),code("PROFILE_UNCONFIRMED"));assert.equal(called,1);
});
test("missing echo, failed reads and timeouts do not claim success or retry a write",async()=>{
  const mismatch=mock({}, {setOptions:async()=>({[key]:c})});await assert.rejects(mismatch.store.save({expected:null,envelope:a}),code("PROFILE_UNCONFIRMED"));
  const bad=mock({}, {getOptions:async()=>{throw Error("synthetic private message");}});await assert.rejects(bad.store.read(),code("PROFILE_UNAVAILABLE"));
  const hang=mock({}, {timeoutMs:20,getOptions:()=>new Promise(()=>{})});await assert.rejects(hang.store.read(),code("PROFILE_UNAVAILABLE"));
  let sets=0;const ambiguous=mock({}, {timeoutMs:20,setOptions:()=>{sets++;return new Promise(()=>{});}});
  await assert.rejects(ambiguous.store.save({expected:null,envelope:a}),code("PROFILE_UNCONFIRMED"));assert.equal(sets,1);
});
test("simultaneous writes in a single instance run serially and detect stale input",async()=>{
  const m=mock(), spec={expected:null,envelope:a};
  const first=m.store.save(spec),second=m.store.save({expected:null,envelope:c});
  spec.envelope=b;
  await first;await assert.rejects(second,code("PROFILE_STALE"));assert.equal(m.options[key],a);assert.equal(m.writes,1);
});
test("the real crypto engine exports an envelope the persistence layer accepts",async()=>{
  require("../page/vault-crypto.js");
  const pass="synthetic test passphrase";const vault=await globalThis.VaultCrypto.create(pass);
  vault.add({label:"Synthetic name",kind:"note",value:"fixture@example.invalid",tags:["test"]});
  const actual=await vault.export();vault.lock();const m=mock();
  await m.store.save({expected:null,envelope:actual});
  const reopened=await globalThis.VaultCrypto.open(await m.store.read(),pass);
  assert.equal(reopened.list()[0].label,"Synthetic name");reopened.lock();
  for(const text of ["fixture@example.invalid","Synthetic name",pass]) assert.ok(!JSON.stringify(m.options).includes(text));
});
