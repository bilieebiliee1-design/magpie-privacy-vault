import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {webcrypto} from 'node:crypto';
import vm from 'node:vm';
const source=await readFile(new URL('../page/vault-crypto.js',import.meta.url),'utf8');
const ctx={crypto:webcrypto,TextEncoder,TextDecoder,atob,btoa};
vm.runInNewContext(source,ctx);
const vault=ctx.VaultCrypto;
const P='qa passphrase alpha 278', Q='qa phrase beta 98451', WRONG='invalid phrase fixture';
const entry={label:'Synthetic label',kind:'note',tags:['private-tag'],value:'fixture@invalid.example'};
test('archive v1 authenticates, randomizes nonce, encrypts all entries and locks',async()=>{
 const s=await vault.create(P);const id=s.add(entry);
 assert.equal(s.list().length,1);assert.ok(!Object.hasOwn(s.list()[0],'value'));
 const a=await s.export(),b=await s.export();
 for(const p of [entry.value,entry.label,...entry.tags,P])assert.ok(!a.includes(p));
 const ae=JSON.parse(a);assert.equal(ae.format,'magpie-privacy-vault');
 assert.notEqual(ae.iv,JSON.parse(b).iv);assert.notEqual(ae.ct,JSON.parse(b).ct);
 assert.equal(await s.reveal(id,P),entry.value);
 await assert.rejects(s.reveal(id,WRONG));s.lock();assert.throws(()=>s.list());await assert.rejects(s.export());
 await assert.rejects(vault.open(a,WRONG));
 const bad={...ae,ct:(ae.ct[0]==='A'?'B':'A')+ae.ct.slice(1)};await assert.rejects(vault.open(JSON.stringify(bad),P));
 const reopened=await vault.open(a,P);assert.equal(await reopened.reveal(id,P),entry.value);reopened.lock();
});
test('explicit lifecycle, edit, delete, rotation, old backup and value bounds',async()=>{
 const s=await vault.create(P);
 assert.throws(()=>s.add({...entry,value:'ü'.repeat(8300)}));
 assert.throws(()=>s.add({...entry,tags:['again','again']}));
 const id=s.add(entry),backup=await s.export();const copied=s.list()[0];copied.tags.push('isolated-copy');assert.equal(s.list()[0].tags.length,1);
 s.update(id,{label:'replacement'});assert.equal(await s.reveal(id,P),entry.value);
 await assert.rejects(s.changePassphrase(WRONG,Q));await s.changePassphrase(P,Q);await assert.rejects(s.reveal(id,P));assert.equal(await s.reveal(id,Q),entry.value);
 const after=await s.export();await assert.rejects(vault.open(after,P));(await vault.open(after,Q)).lock();
 const original=await vault.open(backup,P);assert.equal(original.list()[0].label,entry.label);original.lock();
 s.trash(id);assert.ok(s.list()[0].deletedAt);await assert.rejects(s.reveal(id,Q));s.restore(id);assert.equal(s.list()[0].deletedAt,null);
 assert.throws(()=>s.purge(id));s.trash(id);s.purge(id);assert.equal(s.list().length,0);s.lock();
});
test('reject unrecognized version, KDF settings, unexpected key and malformed archive',async()=>{
 const s=await vault.create(P),j=JSON.parse(await s.export());s.lock();
 for(const change of [{version:2},{iterations:1},{cipher:'none'},{iv:'bad'},{unknown:true}])
  await assert.rejects(vault.open(JSON.stringify({...j,...change}),P));
 await assert.rejects(vault.open('not an archive',P));await assert.rejects(vault.create('short'));
});
