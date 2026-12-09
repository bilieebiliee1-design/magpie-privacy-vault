'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
require('../page/vault-crypto.js');
const V = globalThis.VaultCrypto, p='synthetic session phrase', q='second synthetic passphrase';
const err = code => e => e.code === code;

test('scratch roundtrip across a locked snapshot; never stored in its records',async () => {
  const s=await V.create(p);
  const draft='\uFEFF草稿 ✏️\n\0draft-only-fixture';
  const copy=await s.sealScratch(draft), different=await s.sealScratch(draft);
  assert.notEqual(copy,different);
  assert.ok(!copy.includes('draft-only-fixture'));
  assert.equal(await s.openScratch(copy),draft);
  const snapshot=await s.export();
  assert.ok(!snapshot.includes(copy));
  await assert.rejects(V.open(copy,p),err('ARCHIVE_FORMAT'));
  await assert.rejects(s.openScratch(snapshot),err('ARCHIVE_FORMAT'));
  s.lock(); await assert.rejects(s.openScratch(copy),err('LOCKED'));
  const reopened=await V.open(snapshot,p); assert.deepEqual(reopened.list(),[]);
  assert.equal(await reopened.openScratch(copy),draft);
  assert.equal(await reopened.openScratch(await reopened.sealScratch('')),'');
  const other=await V.create(p);
  await assert.rejects(other.openScratch(copy),err('AUTH_FAILED')); // same pass, different salt
  await reopened.changePassphrase(p,q);
  await assert.rejects(reopened.openScratch(copy),err('AUTH_FAILED'));
  other.lock();reopened.lock();
});

test('scratch strict framing, authenticated context, tampering and byte limits',async()=>{
  const s=await V.create(p), max=V.limits.scratchBytes;
  const v='𐀀'.repeat(max/4), enc=await s.sealScratch(v);
  assert.equal(await s.openScratch(enc),v);
  await assert.rejects(s.sealScratch(v+'x'),err('ARCHIVE_LIMIT'));
  await assert.rejects(s.sealScratch('a'.repeat(max+1)),err('ARCHIVE_LIMIT'));
  await assert.rejects(s.sealScratch('\ud800'),err('INVALID_INPUT'));
  await assert.rejects(s.openScratch('x'.repeat(enc.length+1)),err('ARCHIVE_LIMIT'));
  const [type,version,iv,ct]=(await s.sealScratch('test')).split(':');
  for(const bad of [type+':2:'+iv+':'+ct,type+':'+version+':'+iv.slice(1)+':'+ct,type+':'+version+':'+iv+'::'+ct,type+':'+version+':'+iv+':'+ct+'\n'])
    await assert.rejects(s.openScratch(bad),err('ARCHIVE_FORMAT'));
  const flipped=Buffer.from(ct,'base64');flipped[1]^=1;
  await assert.rejects(s.openScratch([type,version,iv,flipped.toString('base64')].join(':')),err('AUTH_FAILED'));
  const snap=JSON.parse(await s.export());
  // Authenticated archive and draft formats are non-interchangeable even
  // after rewriting their public framing to look correct.
  await assert.rejects(s.openScratch([type,version,snap.iv,snap.ct].join(':')),err('AUTH_FAILED'));
  await assert.rejects(V.open(JSON.stringify({...snap,iv,ct}),p),err('AUTH_FAILED'));
  const pending=s.openScratch(enc);s.lock();
  await assert.rejects(pending,err('LOCKED'));
  const again=await V.create(p), inFlight=again.sealScratch(v);again.lock();
  await assert.rejects(inFlight,err('LOCKED'));
});
