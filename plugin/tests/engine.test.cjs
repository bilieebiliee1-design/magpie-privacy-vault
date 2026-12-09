const assert=require('node:assert/strict');const {performance}=require('node:perf_hooks');require(process.env.VAULT_ENGINE || require.resolve('../page/vault-crypto.js'));
const V=globalThis.VaultCrypto,A='fixture alpha beta gamma', B='another fixture passphrase', wrong='incorrect fixture password';
const e=(code)=>(err)=>err.code===code;
(async()=>{
let t=performance.now();
await assert.rejects(V.create('short'),e('PASSPHRASE'));
await assert.rejects(V.create('___________\ud800'),e('PASSPHRASE'));
const s=await V.create(A);
const id=s.add({label:'fictional private label',kind:'fiction',tags:['private tag'],value:'秘密\n💾 value @example.invalid'});
assert.equal(s.list()[0].id,id);assert.ok(!Object.hasOwn(s.list()[0],'value')); s.list()[0].tags[0]='edited externally';assert.equal(s.list()[0].tags[0],'private tag');
assert.equal(await s.reveal(id,A),'秘密\n💾 value @example.invalid');await assert.rejects(s.reveal(id,wrong),e('AUTH_FAILED'));
const old=await s.export(),second=await s.export();assert.notEqual(old,second);
for(const field of ['fiction','@example.invalid','private tag',id]) assert.ok(!old.includes(field));
const o=JSON.parse(old);assert.equal(o.iterations,600000);for(const f of ['iv','ct','salt']) {const n={...o};n[f]=(n[f][0]==='A'?'B':'A')+n[f].slice(1);await assert.rejects(V.open(JSON.stringify(n),A),e('AUTH_FAILED'));}
for(const [f,v] of [['iterations',1],['iterations',9999999],['format','wrong'],['extra',1],['ct','AA=='],['iv','w'.repeat(18)]]) {await assert.rejects(V.open(JSON.stringify({...o,[f]:v}),A),e('ARCHIVE_FORMAT'));}
await assert.rejects(V.open('x'.repeat(V.limits.envelopeChars+1),A),e('ARCHIVE_LIMIT'));
await assert.rejects(V.open(old,wrong),e('AUTH_FAILED'));
const restored=await V.open(old,A); assert.deepEqual(restored.list(),s.list());restored.lock();
assert.throws(()=>s.purge(id),e('RECORD_STATE'));s.trash(id);await assert.rejects(s.reveal(id,A),e('RECORD_STATE'));s.restore(id);
const pending=s.reveal(id,A);s.update(id,{value:'different fictional value'});await assert.rejects(pending,e('CHANGED'));
await assert.rejects(s.changePassphrase(wrong,B),e('AUTH_FAILED'));await s.changePassphrase(A,B);
await assert.rejects(s.reveal(id,A),e('AUTH_FAILED'));assert.equal(await s.reveal(id,B),'different fictional value');
const newer=await s.export();await assert.rejects(V.open(newer,A),e('AUTH_FAILED')); const recovered=await V.open(newer,B); assert.equal((await recovered.reveal(id,B)),'different fictional value');recovered.lock();
const legacy=await V.open(old,A);legacy.lock();s.trash(id);s.purge(id);assert.equal(s.list().length,0);
const many=await V.create(A);let it;
for(let i=0;i<2000;i++) it=many.add({label:'record '+i,kind:'fixture',value:'x'});assert.throws(()=>many.add({label:'overflow',kind:'fixture',value:'x'}),e('ARCHIVE_LIMIT'));assert.equal(many.list().length,2000);
const inFlight=many.reveal(it,A);many.lock();await assert.rejects(inFlight,e('LOCKED'));assert.throws(()=>many.list(),e('LOCKED'));await assert.rejects(many.export(),e('LOCKED'));
const bad=await V.create(A);for(const row of [{label:'',value:'x'},{label:'L',value:'x'.repeat(16385)},{label:'L',value:'💾'.repeat(4097)},{label:'L',value:'x',tags:['d','d']},{label:'L',value:'x',extra:1}]) assert.throws(()=>bad.add({kind:'fixture',...row}),e('INVALID_INPUT'));
const f=bad.add({label:'L',kind:'fixture',value:'💾'.repeat(4096)});assert.equal((await bad.reveal(f,A)).length,8192);
console.log('PASS: engine CLI round trip, rejection paths, bounded format, 2000 records, Unicode bytes, rotation & old snapshots, lock/edit races',Math.round(performance.now()-t)+'ms');
})().catch(err=>{console.error(err);process.exitCode=1;});
