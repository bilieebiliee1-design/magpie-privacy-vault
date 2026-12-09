"use strict";
const {test}=require("node:test"),assert=require("node:assert/strict"),{webcrypto}=require("node:crypto");
require("../page/vault-crypto.js");require("../page/profile-store.js");
const V=globalThis.VaultCrypto,S=globalThis.VaultProfileStore;
const P="fixture passphrase for context",W="a different fixture password";
const kind={label:"Synthetic ticket",kind:"contact",review:{status:"reviewed",note:"Synthetic decision."}};
const original="🪶示例", text="候选 "+original+"\n负责人："+original+"（已确认）";
const focus={text,start:text.lastIndexOf(original),end:text.lastIndexOf(original)+original.length};
const code=c=>e=>e.code===c && e.message===c;
// Produced by the unmodified v0.3 engine; unrelated to any real person's data.
const oldId="efd27618312af8fe2b4e93c286dd48d3";
const old='{"format":"magpie-privacy-vault","version":2,"kdf":"PBKDF2-SHA256","iterations":600000,"cipher":"AES-256-GCM","salt":"wdnUT72cSXdGNGbLlibHsA==","iv":"j4IDv08fEU5UO8Id","ct":"Nmx328u6XjKbjQfMmVovFuoM8wDFS7lrajMgEQwBEpYdwmD2D0o3WKxaggvH7p/rshkcCdihd8W1ScYZBnH8nZwg606ulK1aRDfHKz4bv4cB75r1ucWOu1T5YMjOiaTF+Mu7/1h0X886GgLQgbhwScOq4Yht0AJNKb4au5HMsEOIfUyxkWkJPnXd93pPSiy2H+uXlldQQS4yKw/kX4SX6DKQ1/iWVvWeBtQ1H8G6l/B0W5NrktqR6MBYdmRoefDAFDIdFIuwj6YIdysA0LBEYplrwXeMQsjiXNly9m17W7vnLgp06oh+NCr6jeJjgunk0lxHE2WmJ3eLqaNmhZlR71PyX+hAhPAHbkyhhuCCM5TxEdvW3XH9ZvCy4h1WNL1i8t1FTg/agRrtYAdUsX4yZ27J7H6oyuNgRAxESBGXGz3UdQqhhDXagw=="}';
const readHeader=o=>{const {salt,iv,ct,...f}=o;return f;};
const aad=(iv,header)=>({name:"AES-GCM",iv,additionalData:Buffer.from("Magpie Privacy Vault | snapshot | "+JSON.stringify(header)),tagLength:128});

test("v0.3 value-only row is never presented as context; selected second occurrence persists privately",async()=>{
  const s=await V.open(old,P);
  assert.equal(s.list()[0].hasContext,false);assert.equal(await s.reveal(oldId,P),"fixture@example.invalid");
  await assert.rejects(s.revealContext(oldId,P),code("NO_CONTEXT"));
  assert.equal(JSON.parse(await s.export()).version,2);
  const input={...focus},i=s.add({...kind,value:original,context:input});
  input.start=0;input.text="";
  const row=s.list().find(r=>r.id===i);
  assert.equal(row.hasContext,true);assert.equal(row.hasOriginal,true);
  assert.deepEqual(Object.keys(row).sort(),["id","label","kind","tags","createdAt","updatedAt","deletedAt","hasOriginal","hasContext","review"].sort());
  assert.equal(JSON.stringify(row).includes(original),false);
  await assert.rejects(s.revealContext(i,W),code("AUTH_FAILED"));
  const got=await s.revealContext(i,P);assert.deepEqual(got,focus);got.text="mutated copy";got.end=0;
  assert.deepEqual(await s.revealContext(i,P),focus);
  const a=await s.export(),b=JSON.parse(await s.export()),o=JSON.parse(a);
  assert.equal(o.version,3);assert.equal(o.feature,"selected-context");assert.notEqual(o.iv,b.iv);assert.notEqual(o.ct,b.ct);
  for(const str of [i,oldId,original,"候选","已确认","示例",kind.label,kind.review.note]) assert.ok(!a.includes(str));
  s.lock();
  const reopened=await V.open(a,P);assert.deepEqual(await reopened.revealContext(i,P),focus);
  assert.equal(reopened.list().find(r=>r.id===oldId).hasContext,false);reopened.lock();
});
test("exact UTF-16 range, Unicode integrity, genuine surrounding text and byte budget are validated atomically",async()=>{
  const s=await V.create(P),i=s.add({...kind,value:original});
  const ill=[
    null,{},[],{...focus,uri:"forbidden"},{...focus,text:undefined},
    {...focus,start:-1},{...focus,start:0.5},{...focus,end:Infinity},{...focus,end:focus.start},
    {...focus,end:focus.text.length+1},{...focus,start:focus.start+1},{...focus,end:focus.start+1},
    {...focus,text:focus.text+"\ud800"},{...focus,text:focus.text+"\udc01"},
    {...focus,text:original,start:0,end:original.length},
    {text:" \t"+original+"\r\n",start:2,end:2+original.length},{...focus,start:0,end:2}
  ];
  for(const x of ill.filter(x=>x!==null)) {
    assert.throws(()=>s.update(i,{label:"must not stick",context:x}),code("INVALID_CONTEXT"));
    assert.equal(s.list()[0].label,kind.label);assert.equal(s.list()[0].hasContext,false);
  }
  assert.throws(()=>s.add({...kind,context:focus}),code("INVALID_CONTEXT"));
  assert.throws(()=>s.add({label:"plain",kind:"note",value:original,context:focus}),code("INVALID_CONTEXT"));
  const n=s.add({label:"plain",kind:"note",value:original});
  assert.throws(()=>s.update(n,{context:focus}),code("INVALID_CONTEXT"));
  // Exactly 8192 UTF-8 bytes. Range at start has context only on the right.
  const edge="X"+"🪶".repeat(2047)+"abc";assert.equal(Buffer.byteLength(edge),V.limits.contextBytes);
  s.update(i,{value:"X",context:{text:edge,start:0,end:1}});
  assert.throws(()=>s.update(i,{context:{text:edge+"z",start:0,end:1}}),code("INVALID_CONTEXT"));
  assert.deepEqual(await s.revealContext(i,P),{text:edge,start:0,end:1});
  const left="source：X",at=left.length-1;s.update(i,{context:{text:left,start:at,end:at+1}});
  assert.throws(()=>s.update(i,{value:"Y",label:"not applied"}),code("INVALID_CONTEXT"));
  assert.equal(s.list()[0].label,kind.label);assert.equal(await s.reveal(i,P),"X");
  s.update(i,{value:"Y",context:null});assert.equal(await s.reveal(i,P),"Y");assert.equal(s.list()[0].hasContext,false);
  assert.equal(JSON.parse(await s.export()).version,2);s.lock();
});
test("trash, restore, forget, lock and purge do not allow stale context reveals or erase old backups",async()=>{
  const s=await V.create(P),i=s.add({...kind,value:original,context:focus});
  const pending=s.revealContext(i,P);s.trash(i);await assert.rejects(pending,code("CHANGED"));
  assert.throws(()=>s.update(i,{context:null}),code("RECORD_STATE"));
  await assert.rejects(s.revealContext(i,P),code("RECORD_STATE"));
  const archived=await s.export();assert.equal(JSON.parse(archived).version,3);
  const recovered=await V.open(archived,P);assert.ok(recovered.list()[0].deletedAt);recovered.restore(i);
  assert.deepEqual(await recovered.revealContext(i,P),focus);
  const pendingForget=recovered.revealContext(i,P);recovered.forgetOriginal(i);await assert.rejects(pendingForget,code("CHANGED"));
  const [row]=recovered.list();assert.equal(row.hasOriginal,false);assert.equal(row.hasContext,false);assert.deepEqual(row.review,kind.review);
  const replacement=await recovered.export();assert.equal(JSON.parse(replacement).version,2);
  recovered.lock();const current=await V.open(replacement,P);
  await assert.rejects(current.reveal(i,P),code("NO_ORIGINAL"));await assert.rejects(current.revealContext(i,P),code("NO_CONTEXT"));current.lock();
  s.purge(i);assert.equal(JSON.parse(await s.export()).version,1);s.lock();
  const backup=await V.open(archived,P);backup.restore(i);assert.deepEqual(await backup.revealContext(i,P),focus);
  const pendingLock=backup.revealContext(i,P);backup.lock();await assert.rejects(pendingLock,code("LOCKED"));
});
test("v3 header and selection are authenticated; even well-authenticated but incompatible or inconsistent data fails closed",async()=>{
  const s=await V.create(P);s.add({...kind,value:original,context:focus});const o=JSON.parse(await s.export());s.lock();
  const header=readHeader(o),base=await webcrypto.subtle.importKey("raw",Buffer.from(P),"PBKDF2",false,["deriveKey"]);
  const k=await webcrypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt:Buffer.from(o.salt,"base64"),iterations:600000},base,{name:"AES-GCM",length:256},false,["decrypt","encrypt"]);
  const payload=JSON.parse(Buffer.from(await webcrypto.subtle.decrypt(aad(Buffer.from(o.iv,"base64"),header),k,Buffer.from(o.ct,"base64"))).toString());
  const [row]=payload.records;assert.deepEqual(row.context,focus);
  const {feature,...oldHeader}=header,h2={...oldHeader,version:2};
  const bare={...o};delete bare.feature;await assert.rejects(V.open(JSON.stringify(bare),P),code("ARCHIVE_FORMAT"));
  await assert.rejects(V.open(JSON.stringify({...bare,version:2}),P),code("AUTH_FAILED"));
  await assert.rejects(V.open(JSON.stringify({...o,feature:"other"}),P),code("ARCHIVE_FORMAT"));
  const v2as3={...JSON.parse(old),version:3,feature:"selected-context"};await assert.rejects(V.open(JSON.stringify(v2as3),P),code("AUTH_FAILED"));
  const {context,...noContext}=row,{review,...notCase}=row;
  for(const [h,v,r] of [[header,3,noContext],[header,3,notCase],[header,3,{...row,context:null}],
    [header,3,{...row,context:{...focus,end:0}}],[header,3,{...row,value:"mismatch"}],
    [h2,2,row],[header,2,row]]) {
    const iv=webcrypto.getRandomValues(new Uint8Array(12));
    const ct=await webcrypto.subtle.encrypt(aad(iv,h),k,Buffer.from(JSON.stringify({schema:v,records:[r]})));
    await assert.rejects(V.open(JSON.stringify({...h,salt:o.salt,iv:Buffer.from(iv).toString("base64"),ct:Buffer.from(ct).toString("base64")}),P),code("ARCHIVE_FORMAT"));
  }
});
test("same profile slot upgrades to v3; stale bases or unrecognized feature headers never overwrite it",async()=>{
  const s=await V.open(old,P);s.add({...kind,value:original,context:focus});const next=await s.export();s.lock();
  let opts={[S.key]:old,unrelated:7},writes=0;
  const store=S.create({locks:null,getOptions:async()=>({...opts}),setOptions:async v=>{writes++;return opts={...v};}});
  await store.save({expected:old,envelope:next});assert.deepEqual(opts,{[S.key]:next,unrelated:7});assert.equal(await store.read(),next);
  await assert.rejects(store.check({expected:old,envelope:old}),code("PROFILE_STALE"));
  opts[S.key]=next.replace('"selected-context"','"unrecognized"');
  await assert.rejects(store.read(),code("PROFILE_FORMAT"));await assert.rejects(store.check({expected:null,envelope:old}),code("PROFILE_FORMAT"));
  assert.equal(writes,1);
});
test("long-lived contextual archives honor snapshot and profile limits, permit trash at capacity, and survive passphrase rotation",async()=>{
  const s=await V.create(P),unit="🪶".repeat(2047),ctx={text:"X"+unit,start:0,end:1};
  const row={...kind,value:"X",context:ctx};
  let id,count=0;
  assert.throws(()=>{for(;count<V.limits.records;count++) id=s.add(row);},code("ARCHIVE_LIMIT"));
  assert.ok(count>0 && count<V.limits.records);assert.equal(s.list().length,count);
  s.trash(id);const backup=await s.export();assert.equal(JSON.parse(backup).version,3);assert.ok(backup.length<=V.limits.envelopeChars);s.lock();
  let calls=0;const store=S.create({locks:null,getOptions:async()=>{calls++;return {};},setOptions:async()=>{calls++;return {};}});
  await assert.rejects(store.check({expected:null,envelope:backup}),code("PROFILE_LIMIT"));assert.equal(calls,0);
  const r=await V.open(backup,P);r.restore(id);assert.deepEqual(await r.revealContext(id,P),ctx);
  const next="another synthetic rotated phrase";await r.changePassphrase(P,next);
  await assert.rejects(r.revealContext(id,P),code("AUTH_FAILED"));
  const newer=await r.export();r.lock();const restored=await V.open(newer,next);
  assert.equal(restored.list().length,count);assert.deepEqual(await restored.revealContext(id,next),ctx);restored.lock();
});
